/**
 * Quote request logic (Netlify Function quote-request). Kept separate from the HTTP wrapper so it
 * can be unit tested with a mocked fetch.
 *
 *  validate -> honeypot -> (note only) create Note Leads row -> create Quote Requests row
 *  -> forward to Make.com when configured
 *
 * The visitor only sees success when the Airtable save succeeded.
 */
import { z } from "zod";
import { createRecords, type AirtableConfig } from "../../../shared/airtable";
import { DEFAULT_LEADS_BASE_ID, LEADS_T, NL, QR } from "../../../shared/leads-schema";
import {
  CATEGORY_FORMS,
  NOTE_FIELDS,
  NOTE_INTENT,
  formSlugForPath,
  parseMoney,
  parseNumber,
  type FieldDef,
} from "../../../shared/quote-fields";
import { forwardToMake } from "./records";

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) => text(max).optional().or(z.literal(""));

export const quoteSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(254),
  phone: z.string().trim().min(7, "Please enter a valid phone number").max(30),
  category: optionalText(60), // category slug: private-air | yachts | ...
  requestType: optionalText(40), // Buy | Rent | Sell / List | My note | A property or terms
  /** Page-specific fields, keyed by the names in shared/quote-fields.ts */
  extras: z.record(z.string().max(40), z.string().max(300)).optional(),
  offer: optionalText(120),
  package: optionalText(120),
  city: optionalText(100),
  dates: optionalText(120),
  partySize: z.coerce.number().int().min(1).max(500).optional().or(z.literal("").transform(() => undefined)),
  route: optionalText(200),
  notes: optionalText(2000),
  smsOptIn: z.boolean().optional(),
  emailOptIn: z.boolean().optional(),
  // Attribution
  pagePath: optionalText(300),
  sourcePageUrl: optionalText(500),
  referrer: optionalText(500),
  utmSource: optionalText(100),
  utmMedium: optionalText(100),
  utmCampaign: optionalText(100),
  // Bot trap: real visitors never see or fill this
  website: optionalText(200),
});

export type QuoteInput = z.infer<typeof quoteSchema>;

export type QuoteResult =
  | { status: 200; body: { ok: true } }
  | { status: 400; body: { ok: false; error: string; fields?: Record<string, string> } }
  | { status: 502; body: { ok: false; error: string; code: string } };

export const leadsConfigFromEnv = (env: Record<string, string | undefined> = process.env): AirtableConfig | null => {
  const pat = env.AIRTABLE_PAT?.trim();
  return pat ? { pat, baseId: env.AIRTABLE_LEADS_BASE_ID?.trim() || DEFAULT_LEADS_BASE_ID } : null;
};

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Label/value lines for Details, and anything that could not be stored in a typed field. */
const describe = (defs: FieldDef[], extras: Record<string, string>) =>
  defs
    .map((d) => {
      const raw = (extras[d.name] || "").trim();
      if (!raw) return "";
      const shown = d.options?.find((o) => o.value === raw)?.label ?? raw;
      return `${d.label}: ${shown}`;
    })
    .filter(Boolean);

/** Note Leads row. Values that are not clean numbers or dates are left out here and kept in Details. */
const noteLeadFields = (q: QuoteInput, extras: Record<string, string>): Record<string, unknown> => {
  const address = (extras.propertyAddress || "").trim();
  const out: Record<string, unknown> = {
    [NL.lead]: address ? `${q.name} - ${address}` : q.name,
    [NL.phone]: q.phone,
    [NL.email]: q.email,
    [NL.stage]: "Quote Requested",
    [NL.source]: "Website",
    [NL.noteType]: "Seller Financed",
  };
  if (address) out[NL.propertyAddress] = address;
  for (const d of NOTE_FIELDS) {
    const raw = (extras[d.name] || "").trim();
    const id = NL[d.name as keyof typeof NL];
    if (!raw || !id || d.name === "propertyAddress") continue;
    if (d.type === "money") {
      const n = parseMoney(raw);
      if (n !== null) out[id] = n;
    } else if (d.type === "number") {
      const n = parseNumber(raw);
      if (n === null) continue;
      // Airtable percent fields store a fraction: 8 (%) -> 0.08
      out[id] = d.name === "interestRate" ? n / 100 : Math.round(n);
    } else if (d.type === "date") {
      if (isDate(raw)) out[id] = raw;
    } else if (d.type === "select") {
      if (d.options?.some((o) => o.value === raw)) out[id] = raw;
    }
  }
  return out;
};

export const handleQuote = async (
  raw: unknown,
  opts: { cfg?: AirtableConfig | null; now?: () => Date } = {},
): Promise<QuoteResult> => {
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0] ?? "form")] = issue.message;
    return { status: 400, body: { ok: false, error: "Please check the highlighted fields.", fields } };
  }
  const q = parsed.data;

  // Honeypot: pretend success so bots learn nothing, write nothing.
  if (q.website) return { status: 200, body: { ok: true } };

  const now = (opts.now ?? (() => new Date()))();
  const cfg = opts.cfg === undefined ? leadsConfigFromEnv() : opts.cfg;
  const extras = q.extras ?? {};

  // Category comes from the form, else from the page the visitor was on. General contact has none.
  const slug = (q.category && q.category in CATEGORY_FORMS ? q.category : undefined) ?? formSlugForPath(q.pagePath || "");
  const form = slug ? CATEGORY_FORMS[slug] : undefined;
  const isNote = slug === "properties" && q.requestType === NOTE_INTENT;
  const category = isNote ? "Note" : form?.category;
  // Only real Airtable choices are sent; "My note" / "A property or terms" have no Request Type option.
  const requestType = ["Buy", "Rent", "Sell / List"].includes(q.requestType || "") ? q.requestType : undefined;

  const budget = parseMoney(extras.budget);
  const location = (extras.location || "").trim() || (q.city || "").trim();

  const attribution = [
    q.sourcePageUrl ? `Page: ${q.sourcePageUrl}` : q.pagePath ? `Page: ${q.pagePath}` : "",
    q.utmSource || q.utmMedium || q.utmCampaign
      ? `Campaign: ${[q.utmSource, q.utmMedium, q.utmCampaign].filter(Boolean).join(" / ")}`
      : "",
  ];

  const details = [
    q.notes,
    q.requestType && !requestType ? `Asking about: ${q.requestType}` : "",
    // the budget is stored in its own field unless it could not be read as an amount
    ...describe(
      (form?.fields ?? []).filter((d) => d.name !== "location" && !(d.name === "budget" && budget !== null)),
      extras,
    ),
    ...(isNote ? describe(NOTE_FIELDS, extras) : []),
    q.dates ? `Dates: ${q.dates}` : "",
    q.partySize ? `Party size: ${q.partySize}` : "",
    q.route ? `Route or departure point: ${q.route}` : "",
    q.offer ? `Offer: ${q.offer}${q.package ? ` / ${q.package}` : ""}` : "",
    q.smsOptIn ? "OK to text: yes" : "",
    q.emailOptIn ? "OK to email offers: yes" : "",
    ...attribution,
  ]
    .filter(Boolean)
    .join("\n");

  let saved = false;
  // Why a save failed, safe to return: the HTTP status from Airtable, never any message text.
  let failure = "not_configured";
  let recordId: string | undefined;
  let noteId: string | undefined;

  if (cfg) {
    try {
      if (isNote) {
        const [note] = await createRecords(cfg, LEADS_T.noteLeads, [{ fields: noteLeadFields(q, extras) }]);
        noteId = note.id;
      }
      const [rec] = await createRecords(cfg, LEADS_T.quoteRequests, [
        {
          fields: {
            [QR.name]: q.name,
            [QR.phone]: q.phone,
            [QR.email]: q.email,
            [QR.stage]: "New",
            [QR.submitted]: now.toISOString(),
            ...(category ? { [QR.category]: category } : {}),
            ...(requestType ? { [QR.requestType]: requestType } : {}),
            ...(details ? { [QR.details]: details } : {}),
            ...(budget !== null ? { [QR.budget]: budget } : {}),
            ...(location ? { [QR.location]: location } : {}),
            ...(noteId ? { [QR.noteLead]: [noteId] } : {}),
          },
        },
      ]);
      recordId = rec.id;
      saved = true;
    } catch (e) {
      failure = `airtable_${(e as Error).message.match(/-> (\d{3})/)?.[1] ?? "unreachable"}`;
      console.error("[quote-request] Airtable write failed:", (e as Error).message);
    }
  } else {
    console.error("[quote-request] AIRTABLE_PAT is not set");
  }

  // Keeps any existing Make.com scenario informed; skipped when MAKE_WEBHOOK_URL is not set.
  await forwardToMake({
    name: q.name,
    email: q.email,
    phone: q.phone,
    city: location,
    preferredDates: q.dates || "Not specified",
    notes: details,
    category: category || "General",
    offer: q.offer || "General Inquiry",
    offerCity: location,
    pageUrl: q.pagePath || "",
    source: q.referrer || "Direct",
    timestamp: now.toISOString(),
    mode: "Quote",
    saved,
    airtable: { quoteRequestId: recordId || null, noteLeadId: noteId || null },
  });

  if (!saved) {
    return { status: 502, body: { ok: false, error: "We could not save your request. Please try again or call us.", code: failure } };
  }
  return { status: 200, body: { ok: true } };
};

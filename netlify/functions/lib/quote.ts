/**
 * Quote request logic (Netlify Function quote-request). Kept separate from the HTTP wrapper so it
 * can be unit tested with a mocked fetch.
 *
 *  validate -> honeypot -> upsert Customer -> create Leads & Bookings row in Concierge Connect
 *  (Mode = Quote, Status = New Request) -> forward to Make.com when configured
 *
 * The category-specific answers are written into "Request Details". The base's own automation emails
 * each new row. The visitor only sees success when the Airtable save succeeded.
 */
import { z } from "zod";
import { configFromEnv, type AirtableConfig } from "../../../shared/airtable";
import { F } from "../../../shared/airtable-schema";
import {
  CATEGORY_FORMS,
  NOTE_FIELDS,
  NOTE_INTENT,
  formSlugForPath,
  type FieldDef,
} from "../../../shared/quote-fields";
import { PARTNER_FORMS } from "../../../shared/partner-forms";
import { resolveContext } from "./data";
import { createLead, forwardToMake, safeUrl, upsertCustomer } from "./records";

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) => text(max).optional().or(z.literal(""));

export const quoteSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(254),
  phone: z.string().trim().min(7, "Please enter a valid phone number").max(30),
  category: optionalText(60), // category slug: private-air | yachts | ... | partners
  requestType: optionalText(40), // Buy | Rent | Sell | My note | A property or terms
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
  | { status: 200; body: { ok: true; reference?: number } }
  | { status: 400; body: { ok: false; error: string; fields?: Record<string, string> } }
  | { status: 502; body: { ok: false; error: string; code: string } };

/** Label/value lines, showing the label of a chosen option rather than its stored value. */
const describe = (defs: FieldDef[], extras: Record<string, string>) =>
  defs
    .map((d) => {
      const raw = (extras[d.name] || "").trim();
      if (!raw) return "";
      return `${d.label}: ${d.options?.find((o) => o.value === raw)?.label ?? raw}`;
    })
    .filter(Boolean);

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
  const cfg = opts.cfg === undefined ? configFromEnv() : opts.cfg;
  const extras = q.extras ?? {};

  // Category comes from the form, else from the page the visitor was on. General contact has none.
  const slug = (q.category && q.category in CATEGORY_FORMS ? q.category : undefined) ?? formSlugForPath(q.pagePath || "");
  const form = slug ? CATEGORY_FORMS[slug] : undefined;
  const isNote = slug === "properties" && q.requestType === NOTE_INTENT;
  // The Partners page: sell, sell a note, rent out or refer.
  const partner = q.category === "partners" ? PARTNER_FORMS.find((p) => p.intent === q.requestType) : undefined;
  const category = partner ? partner.category : isNote ? "Note" : form?.category;
  const asked = partner ? partner.fields : [...(form?.fields ?? []), ...(isNote ? NOTE_FIELDS : [])];
  const ctx = resolveContext({
    category: slug,
    offer: q.offer || undefined,
    package: q.package || undefined,
    city: q.city || undefined,
    pagePath: q.pagePath || undefined,
  });
  const city = (extras.location || "").trim() || (q.city || "").trim() || ctx.location?.city || "";

  // The alert email is built from this row, so it carries what was asked and how to reply.
  const details = [
    category ? `Category: ${category}` : "",
    q.requestType ? `I want to: ${q.requestType}` : "",
    ...describe(asked.filter((d) => d.name !== "location"), extras),
    city && !ctx.location ? `Location: ${city}` : "",
    q.offer ? `Offer or listing: ${q.offer}${q.package ? ` / ${q.package}` : ""}` : "",
    q.notes ? `Details: ${q.notes}` : "",
    `Phone: ${q.phone}`,
    `Email: ${q.email}`,
    q.smsOptIn ? "OK to text: yes" : "",
    q.emailOptIn ? "OK to email offers: yes" : "",
    q.pagePath ? `Page: ${q.pagePath}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  let saved = false;
  // Why a save failed, safe to return: the HTTP status from Airtable, never any message text.
  let failure = "not_configured";
  let customerId: string | undefined;
  let leadId: string | undefined;
  let reference: number | undefined;

  if (cfg) {
    try {
      customerId = await upsertCustomer(cfg, {
        name: q.name,
        email: q.email,
        phone: q.phone,
        smsOptIn: q.smsOptIn,
        emailOptIn: q.emailOptIn,
        leadSource: partner ? "Partner form" : "Quote form",
      });
      const lead = await createLead(cfg, {
        [F.leads.mode]: "Quote",
        [F.leads.status]: "New Request",
        [F.leads.customer]: [customerId],
        [F.leads.requestDetails]: details,
        ...(ctx.asset ? { [F.leads.assetType]: [ctx.asset.id] } : {}),
        ...(ctx.location ? { [F.leads.location]: [ctx.location.id] } : {}),
        ...(ctx.pkg ? { [F.leads.package]: [ctx.pkg.id] } : {}),
        ...(ctx.pkg?.currency ? { [F.leads.currency]: ctx.pkg.currency } : {}),
        ...(q.route ? { [F.leads.route]: q.route } : {}),
        ...(q.dates ? { [F.leads.dates]: q.dates } : {}),
        ...(q.partySize ? { [F.leads.partySize]: q.partySize } : {}),
        ...(safeUrl(q.sourcePageUrl) ? { [F.leads.sourcePageUrl]: safeUrl(q.sourcePageUrl) } : {}),
        ...(q.utmSource ? { [F.leads.utmSource]: q.utmSource } : {}),
        ...(q.utmMedium ? { [F.leads.utmMedium]: q.utmMedium } : {}),
        ...(q.utmCampaign ? { [F.leads.utmCampaign]: q.utmCampaign } : {}),
      });
      leadId = lead.id;
      const n = lead.fields?.[F.leads.bookingNumber];
      if (typeof n === "number") reference = n;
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
    city,
    preferredDates: q.dates || "Not specified",
    notes: details,
    category: category || "General",
    offer: ctx.pkg?.name || q.offer || "General Inquiry",
    offerCity: city,
    pageUrl: q.pagePath || "",
    source: q.referrer || "Direct",
    timestamp: now.toISOString(),
    mode: "Quote",
    saved,
    airtable: { leadRecordId: leadId || null, customerRecordId: customerId || null },
  });

  if (!saved) {
    return { status: 502, body: { ok: false, error: "We could not save your request. Please try again or call us.", code: failure } };
  }
  return { status: 200, body: { ok: true, ...(reference ? { reference } : {}) } };
};

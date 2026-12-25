import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LEADS_T, NL, QR } from "../../../shared/leads-schema";
import { formSlugForPath, parseMoney } from "../../../shared/quote-fields";
import { handleQuote, leadsConfigFromEnv } from "./quote";

const cfg = { pat: "patTEST", baseId: "appTEST" };
const MAKE = "https://hook.example.test/abc";
const NOW = () => new Date("2026-12-24T12:00:00Z");

interface Call {
  url: string;
  body?: any;
}

const stubFetch = (opts: { fail?: "quote" | "note" } = {}) => {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const body = init.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, body });
      if (url === MAKE) return new Response("ok");
      if (url.endsWith(`/${LEADS_T.noteLeads}`)) {
        return opts.fail === "note" ? new Response("no", { status: 500 }) : Response.json({ records: [{ id: "recNote1", fields: {} }] });
      }
      if (url.endsWith(`/${LEADS_T.quoteRequests}`)) {
        return opts.fail === "quote" ? new Response("no", { status: 403 }) : Response.json({ records: [{ id: "recQR1", fields: {} }] });
      }
      return new Response("unexpected", { status: 500 });
    }),
  );
  return calls;
};

const quoteRow = (calls: Call[]) => calls.find((c) => c.url.endsWith(`/${LEADS_T.quoteRequests}`))!.body.records[0].fields;
const noteRow = (calls: Call[]) => calls.find((c) => c.url.endsWith(`/${LEADS_T.noteLeads}`))?.body.records[0].fields;

const base = { name: "Ada Lovelace", email: "ada@example.com", phone: "+1 310 555 0100", website: "" };

beforeEach(() => {
  vi.stubEnv("MAKE_WEBHOOK_URL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("helpers", () => {
  it("reads money the way people type it, and nothing else", () => {
    expect(parseMoney("$250,000")).toBe(250000);
    expect(parseMoney("1.2M")).toBe(1200000);
    expect(parseMoney("500k")).toBe(500000);
    expect(parseMoney("around 2 million")).toBeNull();
    expect(parseMoney("")).toBeNull();
  });
  it("finds the category for a category page or a page beneath it", () => {
    expect(formSlugForPath("/yachts/")).toBe("yachts");
    expect(formSlugForPath("/properties/luxury-homes-private-terms-bellevue/")).toBe("properties");
    expect(formSlugForPath("/contact/")).toBeUndefined();
  });
  it("targets the leads base with the same token, overridable by env", () => {
    expect(leadsConfigFromEnv({ AIRTABLE_PAT: "p" })).toEqual({ pat: "p", baseId: "appTgzEPOQ0YROjJk" });
    expect(leadsConfigFromEnv({ AIRTABLE_PAT: "p", AIRTABLE_LEADS_BASE_ID: "appX" })?.baseId).toBe("appX");
    expect(leadsConfigFromEnv({})).toBeNull();
  });
});

describe("quote-request", () => {
  it("rejects invalid input and writes nothing", async () => {
    const calls = stubFetch();
    const r = await handleQuote({ ...base, email: "nope" }, { cfg });
    expect(r.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("swallows honeypot submissions", async () => {
    const calls = stubFetch();
    expect(await handleQuote({ ...base, website: "x" }, { cfg })).toEqual({ status: 200, body: { ok: true } });
    expect(calls).toHaveLength(0);
  });

  it("saves a yacht rental with its category, type, budget and extras, never creating options", async () => {
    const calls = stubFetch();
    const r = await handleQuote(
      {
        ...base,
        category: "yachts",
        requestType: "Rent",
        notes: "Birthday",
        dates: "2027-01-10 to 2027-01-12",
        extras: { yearMakeModel: "2019 Azimut 60", length: "60 ft", budget: "$12,000" },
        pagePath: "/yachts/",
      },
      { cfg, now: NOW },
    );
    expect(r.status).toBe(200);
    const row = quoteRow(calls);
    expect(row[QR.category]).toBe("Yacht");
    expect(row[QR.requestType]).toBe("Rent");
    expect(row[QR.stage]).toBe("New");
    expect(row[QR.budget]).toBe(12000);
    expect(row[QR.submitted]).toBe("2026-12-24T12:00:00.000Z");
    expect(row[QR.details]).toContain("Birthday");
    expect(row[QR.details]).toContain("Year, make and model: 2019 Azimut 60");
    expect(row[QR.details]).toContain("Length: 60 ft");
    expect(row[QR.details]).toContain("Dates: 2027-01-10 to 2027-01-12");
    expect(row[QR.details]).not.toContain("Budget");
    expect(calls[0].body.typecast).toBe(false);
    expect(noteRow(calls)).toBeUndefined();
  });

  it("keeps a budget it cannot read in Details instead of dropping it", async () => {
    const calls = stubFetch();
    await handleQuote({ ...base, category: "private-air", requestType: "Buy", extras: { budget: "about 2 million" } }, { cfg });
    const row = quoteRow(calls);
    expect(row[QR.category]).toBe("Aircraft");
    expect(row[QR.budget]).toBeUndefined();
    expect(row[QR.details]).toContain("Budget or asking price: about 2 million");
  });

  it("uses Location for islands and businesses", async () => {
    const calls = stubFetch();
    await handleQuote({ ...base, category: "private-islands", requestType: "Buy", extras: { location: "Exumas", acreage: "40" } }, { cfg });
    const row = quoteRow(calls);
    expect(row[QR.category]).toBe("Land / Private Island");
    expect(row[QR.location]).toBe("Exumas");
    expect(row[QR.details]).toContain("Acreage: 40");
  });

  it("creates a Note Lead first and links it from the Quote Request", async () => {
    const calls = stubFetch();
    const r = await handleQuote(
      {
        ...base,
        category: "properties",
        requestType: "My note",
        extras: {
          propertyAddress: "12 Oak St, Reno NV",
          salePrice: "$300,000",
          downPayment: "30k",
          noteDate: "2022-03-01",
          noteAmount: "270000",
          currentBalance: "251,000",
          interestRate: "8%",
          monthlyPayment: "1981",
          termMonths: "360",
          paymentsMade: "33",
          balloonAmount: "",
          balloonDate: "",
          paymentStatus: "Performing",
        },
      },
      { cfg },
    );
    expect(r.status).toBe(200);
    const note = noteRow(calls)!;
    expect(note[NL.lead]).toBe("Ada Lovelace - 12 Oak St, Reno NV");
    expect(note[NL.salePrice]).toBe(300000);
    expect(note[NL.downPayment]).toBe(30000);
    expect(note[NL.interestRate]).toBeCloseTo(0.08);
    expect(note[NL.termMonths]).toBe(360);
    expect(note[NL.noteDate]).toBe("2022-03-01");
    expect(note[NL.paymentStatus]).toBe("Performing");
    expect(note[NL.balloonAmount]).toBeUndefined();
    expect(note[NL.stage]).toBe("Quote Requested");
    expect(note[NL.source]).toBe("Website");

    const row = quoteRow(calls);
    expect(row[QR.category]).toBe("Note");
    expect(row[QR.requestType]).toBeUndefined();
    expect(row[QR.noteLead]).toEqual(["recNote1"]);
    expect(row[QR.details]).toContain("Current balance: 251,000");
  });

  it("leaves Request Type blank for a property-or-terms question and says what was asked", async () => {
    const calls = stubFetch();
    await handleQuote({ ...base, category: "properties", requestType: "A property or terms" }, { cfg });
    const row = quoteRow(calls);
    expect(row[QR.category]).toBe("Property");
    expect(row[QR.requestType]).toBeUndefined();
    expect(row[QR.details]).toContain("Asking about: A property or terms");
    expect(noteRow(calls)).toBeUndefined();
  });

  it("leaves Category blank for a general contact message", async () => {
    const calls = stubFetch();
    await handleQuote({ ...base, notes: "Hello", pagePath: "/contact/" }, { cfg });
    const row = quoteRow(calls);
    expect(row[QR.category]).toBeUndefined();
    expect(row[QR.details]).toContain("Hello");
  });

  it("reports failure when the save fails, even if Make would accept it", async () => {
    vi.stubEnv("MAKE_WEBHOOK_URL", MAKE);
    stubFetch({ fail: "quote" });
    const r = await handleQuote(base, { cfg });
    expect(r.status).toBe(502);
    expect((r as any).body.code).toBe("airtable_403");
  });

  it("reports failure when the note save fails, and writes no Quote Request", async () => {
    const calls = stubFetch({ fail: "note" });
    const r = await handleQuote({ ...base, category: "properties", requestType: "My note", extras: { propertyAddress: "x" } }, { cfg });
    expect(r.status).toBe(502);
    expect(calls.some((c) => c.url.endsWith(`/${LEADS_T.quoteRequests}`))).toBe(false);
  });

  it("reports failure when the token is missing", async () => {
    stubFetch();
    expect(((await handleQuote(base, { cfg: null })) as any).body.code).toBe("not_configured");
  });
});

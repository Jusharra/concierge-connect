import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { F, T } from "../../../shared/airtable-schema";
import { formSlugForPath } from "../../../shared/quote-fields";
import { handleQuote } from "./quote";

const cfg = { pat: "patTEST", baseId: "appTEST" };
const MAKE = "https://hook.example.test/abc";

interface Call {
  method: string;
  url: string;
  body?: any;
}

const stubFetch = (opts: { fail?: boolean; existingCustomer?: boolean } = {}) => {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = init.method || "GET";
      const body = init.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ method, url, body });
      if (url === MAKE) return new Response("ok");
      if (opts.fail) return new Response("no", { status: 403 });
      if (url.includes(`/${T.customers}?`)) return Response.json({ records: opts.existingCustomer ? [{ id: "recOld", fields: {} }] : [] });
      if (url.endsWith(`/${T.customers}`)) return Response.json({ records: [{ id: "recCust", fields: {} }] });
      if (url.endsWith(`/${T.leads}`)) return Response.json({ records: [{ id: "recLead1", fields: { [F.leads.bookingNumber]: 7 } }] });
      return new Response("unexpected", { status: 500 });
    }),
  );
  return calls;
};

const lead = (calls: Call[]) => calls.find((c) => c.method === "POST" && c.url.endsWith(`/${T.leads}`))!.body.records[0].fields;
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

describe("category lookup", () => {
  it("finds the category for a category page or a page beneath it", () => {
    expect(formSlugForPath("/yachts/")).toBe("yachts");
    expect(formSlugForPath("/properties/luxury-homes-private-terms-bellevue/")).toBe("properties");
    expect(formSlugForPath("/contact/")).toBeUndefined();
  });
});

describe("quote-request", () => {
  it("rejects invalid input and writes nothing", async () => {
    const calls = stubFetch();
    expect((await handleQuote({ ...base, email: "nope" }, { cfg })).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("swallows honeypot submissions", async () => {
    const calls = stubFetch();
    expect(await handleQuote({ ...base, website: "x" }, { cfg })).toEqual({ status: 200, body: { ok: true } });
    expect(calls).toHaveLength(0);
  });

  it("saves a yacht rental as a Quote lead with the answers in Request Details", async () => {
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
      { cfg },
    );
    expect(r).toEqual({ status: 200, body: { ok: true, reference: 7 } });
    const row = lead(calls);
    expect(row[F.leads.mode]).toBe("Quote");
    expect(row[F.leads.status]).toBe("New Request");
    expect(row[F.leads.customer]).toEqual(["recCust"]);
    expect(row[F.leads.assetType]).toEqual(["rectUBKwlyTequsYM"]); // Yacht Charter record
    expect(row[F.leads.dates]).toBe("2027-01-10 to 2027-01-12");
    for (const line of ["Category: Yacht", "I want to: Rent", "Year, make and model: 2019 Azimut 60", "Length: 60 ft", "Budget or asking price: $12,000", "Details: Birthday", "Phone: +1 310 555 0100", "Email: ada@example.com"]) {
      expect(row[F.leads.requestDetails]).toContain(line);
    }
  });

  it("records a note request with every note field, using readable labels", async () => {
    const calls = stubFetch();
    await handleQuote(
      {
        ...base,
        category: "properties",
        requestType: "My note",
        extras: { propertyAddress: "12 Oak St", salePrice: "$300,000", interestRate: "8", paymentStatus: "Performing" },
      },
      { cfg },
    );
    const details = lead(calls)[F.leads.requestDetails];
    for (const line of ["Category: Note", "Property address: 12 Oak St", "Sale price: $300,000", "Interest rate (%): 8", "Payment status: Paying on time"]) {
      expect(details).toContain(line);
    }
  });

  it("handles a category with no Asset Type row (private islands) and a general contact message", async () => {
    let calls = stubFetch();
    await handleQuote({ ...base, category: "private-islands", requestType: "Buy", extras: { location: "Exumas", acreage: "40" } }, { cfg });
    expect(lead(calls)[F.leads.assetType]).toBeUndefined();
    expect(lead(calls)[F.leads.requestDetails]).toContain("Location: Exumas");
    expect(lead(calls)[F.leads.requestDetails]).toContain("Acreage: 40");

    calls = stubFetch();
    await handleQuote({ ...base, notes: "Hello", pagePath: "/contact/" }, { cfg });
    expect(lead(calls)[F.leads.requestDetails]).not.toContain("Category:");
    expect(lead(calls)[F.leads.requestDetails]).toContain("Details: Hello");
  });

  it("reuses an existing Customer instead of duplicating", async () => {
    const calls = stubFetch({ existingCustomer: true });
    await handleQuote(base, { cfg });
    expect(calls.some((c) => c.method === "POST" && c.url.endsWith(`/${T.customers}`))).toBe(false);
    expect(lead(calls)[F.leads.customer]).toEqual(["recOld"]);
  });

  it("reports failure when the save fails, even if Make accepts it", async () => {
    vi.stubEnv("MAKE_WEBHOOK_URL", MAKE);
    stubFetch({ fail: true });
    const r = await handleQuote(base, { cfg });
    expect(r.status).toBe(502);
    expect((r as any).body.code).toBe("airtable_403");
  });

  it("reports failure when the token is missing", async () => {
    stubFetch();
    expect(((await handleQuote(base, { cfg: null })) as any).body.code).toBe("not_configured");
  });
});

describe("Partners page and Coming Soon requests", () => {
  it("saves a seller's answers, labelled, as a new request", async () => {
    const calls = stubFetch();
    const r = await handleQuote(
      { ...base, category: "partners", requestType: "Sell an asset", pagePath: "/partners/", extras: { assetType: "Exotic car", description: "2019 coupe", location: "Miami", askingPrice: "$200,000" } },
      { cfg },
    );
    expect(r.status).toBe(200);
    const details = lead(calls)[F.leads.requestDetails];
    expect(details).toContain("Category: Seller\nI want to: Sell an asset\nWhat type: Exotic car\nWhat are you selling?: 2019 coupe\nYour price: $200,000\nLocation: Miami");
  });

  it("keeps the note questions for a note sent from the Partners page", async () => {
    const calls = stubFetch();
    await handleQuote({ ...base, category: "partners", requestType: "Sell your note", pagePath: "/partners/", extras: { propertyAddress: "12 Elm St" } }, { cfg });
    expect(lead(calls)[F.leads.requestDetails]).toContain("Category: Note\nI want to: Sell your note\nProperty address: 12 Elm St");
  });

  it("saves who to tell about a Coming Soon listing", async () => {
    const calls = stubFetch();
    await handleQuote({ ...base, category: "yachts", requestType: "Tell me when it's available", offer: "Coming Soon: Sailing Yacht", pagePath: "/yachts/coming-soon-sailing-yacht/" }, { cfg });
    const details = lead(calls)[F.leads.requestDetails];
    expect(details).toContain("I want to: Tell me when it's available");
    expect(details).toContain("Offer or listing: Coming Soon: Sailing Yacht");
  });
});

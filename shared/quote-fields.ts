/**
 * What each category's "Get a quote" form asks for. Used by the form (browser) and by the
 * quote-request function (server), so the two can never disagree.
 */

export type RequestType = "Buy" | "Rent" | "Sell";

export type QuoteCategory =
  | "Aircraft"
  | "Yacht"
  | "Exotic Car"
  | "Property"
  | "Land / Private Island"
  | "Business"
  | "Note";

export interface Choice {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: "text" | "money" | "number" | "date" | "select";
  placeholder?: string;
  options?: Choice[];
  required?: boolean;
  wide?: boolean;
}

export interface CategoryForm {
  category: QuoteCategory;
  intents: Choice[];
  fields: FieldDef[];
  /** Rent only: show the start and end date pickers. */
  rentDates?: boolean;
}

const BUY_SELL: Choice[] = [
  { value: "Buy", label: "Buy" },
  { value: "Sell", label: "Sell" },
];
const BUY_RENT_SELL: Choice[] = [
  { value: "Buy", label: "Buy" },
  { value: "Rent", label: "Rent" },
  { value: "Sell", label: "Sell" },
];

const yearMakeModel: FieldDef = { name: "yearMakeModel", label: "Year, make and model", type: "text", wide: true };
const budget: FieldDef = { name: "budget", label: "Budget or asking price", type: "money", placeholder: "$250,000" };
const location: FieldDef = { name: "location", label: "Location", type: "text" };

export const NOTE_INTENT = "My note";
/** Asked from a Coming Soon listing: name and contact details only. */
export const NOTIFY_INTENT = "Tell me when it's available";
export const PROPERTY_INTENT = "A property or terms";

export const NOTE_FIELDS: FieldDef[] = [
  { name: "propertyAddress", label: "Property address", type: "text", required: true, wide: true },
  { name: "salePrice", label: "Sale price", type: "money" },
  { name: "downPayment", label: "Down payment", type: "money" },
  { name: "noteDate", label: "Date of note", type: "date" },
  { name: "noteAmount", label: "Original note amount", type: "money" },
  { name: "currentBalance", label: "Current balance", type: "money" },
  { name: "interestRate", label: "Interest rate (%)", type: "number", placeholder: "8" },
  { name: "monthlyPayment", label: "Monthly payment", type: "money" },
  { name: "termMonths", label: "Term in months", type: "number" },
  { name: "paymentsMade", label: "Payments made", type: "number" },
  { name: "balloonAmount", label: "Balloon amount", type: "money" },
  { name: "balloonDate", label: "Balloon date", type: "date" },
  {
    name: "paymentStatus",
    label: "Payment status",
    type: "select",
    options: [
      { value: "Performing", label: "Paying on time" },
      { value: "Late", label: "Late" },
      { value: "Non-Performing", label: "Not paying" },
    ],
  },
];

/** Keyed by the category slug in the URL. */
export const CATEGORY_FORMS: Record<string, CategoryForm> = {
  "private-air": {
    category: "Aircraft",
    intents: BUY_SELL,
    fields: [yearMakeModel, { name: "flightHours", label: "Total flight hours", type: "number" }, budget],
  },
  yachts: {
    category: "Yacht",
    intents: BUY_RENT_SELL,
    fields: [yearMakeModel, { name: "length", label: "Length", type: "text", placeholder: "62 ft" }, budget],
    rentDates: true,
  },
  "exotic-cars": {
    category: "Exotic Car",
    intents: BUY_RENT_SELL,
    fields: [yearMakeModel, { name: "mileage", label: "Mileage", type: "number" }, budget],
    rentDates: true,
  },
  properties: {
    category: "Property",
    intents: [
      { value: NOTE_INTENT, label: "My note" },
      { value: PROPERTY_INTENT, label: "A property or terms" },
    ],
    fields: [],
  },
  "private-islands": {
    category: "Land / Private Island",
    intents: BUY_SELL,
    fields: [location, { name: "acreage", label: "Acreage", type: "number" }, budget],
  },
  "business-acquisitions": {
    category: "Business",
    intents: BUY_SELL,
    fields: [{ name: "industry", label: "Industry", type: "text" }, location, budget],
  },
};

/** The category slug for a page path, when it is a category page or a page beneath one. */
export const formSlugForPath = (path: string): string | undefined => {
  const first = path.split("?")[0].split("/").filter(Boolean)[0];
  return first && first in CATEGORY_FORMS ? first : undefined;
};

/**
 * "$250,000" -> 250000, "1.2M" -> 1200000, "500k" -> 500000.
 * Returns null when it is not a plain amount, so the caller can keep the typed text instead.
 */
export const parseMoney = (input: string | undefined | null): number | null => {
  const t = (input || "").replace(/[$,\s]/g, "").toLowerCase();
  const m = t.match(/^(\d+(?:\.\d+)?)([kmb])?$/);
  if (!m) return null;
  const mult = m[2] === "k" ? 1_000 : m[2] === "m" ? 1_000_000 : m[2] === "b" ? 1_000_000_000 : 1;
  return Math.round(Number(m[1]) * mult * 100) / 100;
};

export const parseNumber = (input: string | undefined | null): number | null => {
  const t = (input || "").replace(/[,%\s]/g, "");
  return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : null;
};

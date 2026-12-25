/**
 * The four choices at the top of the Partners page. Used by the form (browser) and by the
 * quote-request function (server), like shared/quote-fields.ts.
 */
import { NOTE_FIELDS, type FieldDef } from "./quote-fields";

export interface PartnerForm {
  /** Address anchor: /partners/#sell */
  id: "sell" | "note" | "rent" | "refer";
  title: string;
  button: string;
  /** Saved as "I want to" on the lead. */
  intent: string;
  /** Saved as "Category" on the lead. */
  category: string;
  fields: FieldDef[];
  /** Shows the no-upfront-cost line. */
  forOwners?: boolean;
}

const assetType: FieldDef = {
  name: "assetType",
  label: "What type",
  type: "select",
  required: true,
  options: ["Aircraft", "Yacht or boat", "Exotic car", "Property", "Island or land", "Business", "Other"].map((v) => ({ value: v, label: v })),
};
const location: FieldDef = { name: "location", label: "Location", type: "text" };

export const PARTNER_FORMS: PartnerForm[] = [
  {
    id: "sell",
    title: "Sell an asset",
    button: "Get a quote",
    intent: "Sell an asset",
    category: "Seller",
    forOwners: true,
    fields: [
      assetType,
      location,
      { name: "description", label: "What are you selling?", type: "text", required: true, wide: true },
      { name: "askingPrice", label: "Your price", type: "money", placeholder: "$250,000" },
    ],
  },
  {
    id: "note",
    title: "Sell your note",
    button: "Get a quote for your note",
    intent: "Sell your note",
    category: "Note",
    fields: NOTE_FIELDS,
  },
  {
    id: "rent",
    title: "Rent out your asset",
    button: "List your rental",
    intent: "Rent out an asset",
    category: "Rental owner",
    forOwners: true,
    fields: [
      assetType,
      location,
      { name: "description", label: "What would you like to rent out?", type: "text", required: true, wide: true },
      { name: "rate", label: "Your rate", type: "text", placeholder: "$4,500 per day" },
    ],
  },
  {
    id: "refer",
    title: "Refer a client",
    button: "Become a referral partner",
    intent: "Refer a client",
    category: "Referral partner",
    fields: [
      { name: "company", label: "Your company", type: "text" },
      location,
      { name: "clientNeed", label: "What are your clients looking for?", type: "text", required: true, wide: true },
    ],
  },
];

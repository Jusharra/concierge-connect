/**
 * The Airtable base that receives website quote requests (table and field IDs).
 * Server-side use only. The token is the AIRTABLE_PAT environment variable and must have access to
 * this base. Fields are written by ID; no field or select option is ever created from code.
 */
export const DEFAULT_LEADS_BASE_ID = "appTgzEPOQ0YROjJk";

export const LEADS_T = {
  quoteRequests: "tblF1GpGg9e8kOdoz",
  noteLeads: "tbl2C7oJUmSgGmoXY",
} as const;

export const QR = {
  name: "fldDsWue9HranXPgM",
  category: "fldsnAOgS91jePfnS",
  requestType: "fldnTAQwn7R00txVm",
  stage: "fldynIrASMgPyylLX",
  phone: "fldSEyswyEOfD74Wf",
  email: "fldQywDR5hgH4PnHG",
  details: "fldALreh3YNDJ6h2v",
  budget: "fldiPSzYyRccP5mQY",
  location: "fldFK8I23LWokbcgl",
  submitted: "fldX6ma8u9gA2McoS",
  noteLead: "fldvTAXz3Z3RbZHOV",
} as const;

export const NL = {
  lead: "fldYhfQ34XGmAS5KN",
  phone: "fldCfjoL1TQDuWdUu",
  email: "fld4ydyDKuGdPKfDN",
  stage: "fld5ZSz67PRBIKvwu",
  source: "fldA4NztBjfDLNl3k",
  noteType: "fldy3ndTuPoeM3dgP",
  propertyAddress: "fldSWkXDewk7vQkHD",
  salePrice: "fld5BkuKEZueLFDWK",
  downPayment: "fldwzmxhc5DNUBgXs",
  noteDate: "fldI18h97fCs9yZ0v",
  noteAmount: "fldh5vBhLqx4AAuUJ",
  currentBalance: "fldFse8A6Wr4IaTDD",
  interestRate: "fldbCJqFk5Mfdbemz",
  monthlyPayment: "fldvgafStI2vWImCt",
  termMonths: "flddo2IecbXNIZwA7",
  paymentsMade: "fldPcAO4fHmwn1NGp",
  balloonAmount: "fldJEKPeVqqBtgcrX",
  balloonDate: "fldK9eOaI0vkXWg7r",
  paymentStatus: "fldYcybinEuft0dNs",
} as const;

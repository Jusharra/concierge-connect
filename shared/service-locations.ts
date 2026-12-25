/**
 * The locations each service page shows. A listing appears under a location when that location's
 * name is ticked in the Listings "Market" field, so a new name here needs the same choice in Airtable.
 */
import type { ListingData } from "./data-types";

export interface ServiceLocation {
  /** Shown on the page, saved with a quote, and identical to the "Market" choice. */
  name: string;
  /** City used to group this on the /locations/ page (states have none of their own). */
  hub: string;
  note?: string;
  /** properties only */
  kind?: "state" | "city";
}

const at = (name: string, hub = name, note?: string): ServiceLocation => ({ name, hub, note });

const STATES = [
  "Arkansas", "Florida", "Georgia", "Idaho", "Kansas", "Louisiana", "Mississippi",
  "Missouri", "Montana", "Ohio", "Oklahoma", "South Carolina", "Utah", "West Virginia",
];
const FEATURED_CITIES = ["Baton Rouge", "Oklahoma City", "Columbus", "Dayton", "Brandon, MS", "Jonesboro", "Rogers, AR"];

/** Market choices that also count toward a state on the Properties page. */
const STATE_OF: Record<string, string> = {
  "Baton Rouge": "Louisiana",
  "Oklahoma City": "Oklahoma",
  Columbus: "Ohio",
  Dayton: "Ohio",
  "Brandon, MS": "Mississippi",
  Jonesboro: "Arkansas",
  "Rogers, AR": "Arkansas",
  "Daytona Beach, FL": "Florida",
  "Ocala, FL": "Florida",
};

/** Properties ticked with one of these also show on the Aircraft page, as airpark homes. */
export const AIRPARK_MARKETS = ["Chandler, AZ", "Queen Creek, AZ", "Daytona Beach, FL", "Ocala, FL"];

export const SERVICE_LOCATIONS: Record<string, ServiceLocation[]> = {
  "private-air": [
    at("Dallas-Fort Worth", "Dallas"),
    at("Houston"),
    at("Austin"),
    at("Scottsdale, AZ", "Scottsdale"),
    at("Chandler, AZ", "Chandler", "Stellar airpark"),
    at("Queen Creek, AZ", "Queen Creek", "Pegasus airpark"),
    at("Daytona Beach, FL", "Daytona Beach", "Spruce Creek airpark"),
    at("Ocala, FL", "Ocala", "Jumbolair airpark"),
    at("Los Angeles"),
    at("Seattle area", "Seattle"),
  ],
  yachts: [
    at("Fort Lauderdale"),
    at("Miami"),
    at("Tampa Bay", "Tampa"),
    at("Houston / Galveston Bay", "Houston"),
    at("New York"),
    at("Newport, RI", "Newport, RI"),
    at("Annapolis"),
    at("San Diego"),
    at("Seattle"),
    at("Lake Havasu City, AZ", "Lake Havasu City", "Lake powerboats"),
  ],
  "exotic-cars": [
    at("Scottsdale, AZ", "Scottsdale"),
    at("Miami"),
    at("Orlando"),
    at("Orange County (Irvine)", "Orange County"),
    at("Chicago"),
    at("Houston"),
    at("Los Angeles"),
    at("Dallas"),
    at("Atlanta"),
    at("Tampa"),
    at("Long Island"),
  ],
  "business-acquisitions": [
    "Los Angeles", "Miami", "Tampa", "Houston", "Dallas", "Phoenix", "New York",
    "Philadelphia", "Pittsburgh", "Cleveland", "Bridgeport-Stamford",
  ].map((c) => at(c)),
  "private-islands": [
    at("Florida Keys"),
    at("Florida Gulf Coast"),
    at("Maine coast"),
    at("Thousand Islands, NY", "Thousand Islands"),
  ],
  properties: [
    ...STATES.map((s): ServiceLocation => ({ name: s, hub: s, kind: "state" })),
    ...FEATURED_CITIES.map((c): ServiceLocation => ({ name: c, hub: c.split(",")[0], kind: "city" })),
  ],
};

export const MAX_LISTINGS = 6;

/** Real listings first (newest first), then placeholders in their own order. */
const newestFirst = (a: ListingData, b: ListingData) =>
  Number(!!a.sample) - Number(!!b.sample) || (b.createdAt ?? "").localeCompare(a.createdAt ?? "");

/** Everything a service page may show, before the six-card limit. */
export const listingsForPage = (categorySlug: string, all: ListingData[]): ListingData[] =>
  all
    .filter(
      (l) =>
        l.categorySlug === categorySlug ||
        (categorySlug === "private-air" && l.categorySlug === "properties" && (l.markets ?? []).some((m) => AIRPARK_MARKETS.includes(m))),
    )
    .sort(newestFirst);

export const inLocation = (listing: ListingData, location: ServiceLocation): boolean =>
  (listing.markets ?? []).some((m) => m === location.name || (location.kind === "state" && STATE_OF[m] === location.name));

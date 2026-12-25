/**
 * Lets a button elsewhere on the page preselect the quote form: what the visitor wants to do and,
 * when they clicked a listing, which one it was.
 */
import { PROPERTY_INTENT } from "../../shared/quote-fields";
import type { ListingData } from "../../shared/data-types";

export const QUOTE_INTENT_EVENT = "quote-intent";

export interface QuoteIntent {
  /** Left out to keep whatever is already chosen. */
  intent?: string;
  /** Filled into the form's location. */
  location?: string;
  /** Recorded with the request, e.g. "Rent: 60 ft Motor Yacht". */
  about?: string;
}

export type ListingAction = "Buy" | "Rent" | "Sell";

export const chooseQuoteIntent = (detail: QuoteIntent) => window.dispatchEvent(new CustomEvent(QUOTE_INTENT_EVENT, { detail }));

export const quoteFromListing = (listing: ListingData, action: ListingAction) =>
  chooseQuoteIntent({
    // the properties form asks "My note" or "A property or terms" rather than buy / sell
    intent: listing.categorySlug === "properties" ? PROPERTY_INTENT : action,
    // the server takes up to 120 characters here
    about: (action === "Sell" ? `Wants to sell (clicked from ${listing.name})` : `${action}: ${listing.name}`).slice(0, 120),
  });

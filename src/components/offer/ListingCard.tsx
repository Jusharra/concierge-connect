import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { quoteFromListing, type ListingAction } from "@/lib/quote-intent";
import type { ListingData } from "../../../shared/data-types";
import { NOTIFY_INTENT } from "../../../shared/quote-fields";

interface ListingCardProps {
  listing: ListingData;
  image?: string;
  /** The category page showing the card, when it differs from the listing's own (airpark homes). */
  pageCategory?: string;
}

const buttonClasses = "shrink-0 whitespace-nowrap rounded-full border border-gold px-4 py-2 text-sm text-gold hover:bg-gold/10";

const PriceRow = ({ label, price, onQuote, to }: { label: string; price: string; onQuote: () => void; to?: string }) => (
  <div className="flex items-center justify-between gap-3 border-t border-border/50 py-3">
    <div>
      <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-foreground">{price}</p>
    </div>
    {to ? (
      <Link to={to} className={buttonClasses}>
        Get a quote
      </Link>
    ) : (
      <a href="#quote-form" onClick={onQuote} className={buttonClasses}>
        Get a quote
      </a>
    )}
  </div>
);

/** One item for sale (and, where offered, for rent), with its own price for each. */
const ListingCard = ({ listing, image, pageCategory }: ListingCardProps) => {
  // The form on this page is for another category, so quote from the listing's own page instead.
  const foreign = !!pageCategory && pageCategory !== listing.categorySlug;
  const path = `/${listing.categorySlug}/${listing.slug}/`;
  const quote = (action: ListingAction) => () => quoteFromListing(listing, action);

  return (
    <article className="luxury-card flex flex-col overflow-hidden">
      {image && (
        <Link to={path} className="relative block aspect-[4/3] overflow-hidden">
          <img src={image} alt={`${listing.name}, ${listing.region}`} loading="lazy" className="h-full w-full object-cover" />
          {listing.sample && (
            <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-gold">Coming Soon</span>
          )}
        </Link>
      )}
      <div className="flex flex-1 flex-col p-5">
        {!image && listing.sample && <p className="mb-2 text-xs font-medium uppercase tracking-widest text-gold">Coming Soon</p>}
        <p className="mb-2 flex items-center gap-2 text-sm text-gold">
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {listing.region}
        </p>
        <h3 className="heading-card mb-4">
          <Link to={path} className="text-foreground hover:text-gold">{listing.name}</Link>
        </h3>
        {listing.offerText && <p className="mb-3 text-xs text-primary">{listing.offerText}</p>}
        {listing.sample ? (
          <div className="mt-auto border-t border-border/50 pt-4">
            {/* prices appear only once they are filled in on the listing */}
            {listing.priceLabel && <p className="mb-2 text-sm font-medium text-foreground">{listing.priceLabel}</p>}
            {listing.rentLabel && <p className="mb-2 text-sm font-medium text-foreground">Rent: {listing.rentLabel}</p>}
            <Link to={`${path}#request-form`} className={`${buttonClasses} block text-center`}>
              {NOTIFY_INTENT}
            </Link>
          </div>
        ) : (
        <div className="mt-auto">
          {/* rent-only when there is a rent price but no sale price */}
          {(listing.priceLabel || !listing.rentLabel) && (
            <PriceRow label="Buy" price={listing.priceLabel || "Price on request"} onQuote={quote("Buy")} to={foreign ? `${path}#request-form` : undefined} />
          )}
          {listing.rentLabel && <PriceRow label="Rent" price={listing.rentLabel} onQuote={quote("Rent")} />}
          {!foreign && (
          <p className="border-t border-border/50 pt-3 text-sm text-muted-foreground">
            Have one to sell?{" "}
            <Link to="/partners/#sell" className="text-gold underline">
              List it with us
            </Link>
          </p>
          )}
        </div>
        )}
      </div>
    </article>
  );
};

export default ListingCard;

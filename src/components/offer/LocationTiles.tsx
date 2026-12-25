import { ArrowRight, MapPin } from "lucide-react";
import type { ServiceLocation } from "../../../shared/service-locations";

interface LocationTilesProps {
  locations: ServiceLocation[];
  /** True when there are listings to show for this location; otherwise the tile opens the quote form. */
  hasListings: (location: ServiceLocation) => boolean;
  onSelect: (location: ServiceLocation) => void;
  selected?: string;
}

/** Text tiles (no photos) with a "View Offers" link that never leads to an empty page. */
const LocationTiles = ({ locations, hasListings, onSelect, selected }: LocationTilesProps) => (
  <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
    {locations.map((location) => (
      <li key={location.name}>
        <a
          href={hasListings(location) ? "#listings" : "#quote-form"}
          onClick={() => onSelect(location)}
          aria-current={selected === location.name ? "true" : undefined}
          className={`luxury-card group flex h-full flex-col p-4 sm:p-5 transition-colors hover:border-gold/60 ${selected === location.name ? "border-gold" : ""}`}
        >
          <MapPin className="mb-3 h-4 w-4 text-gold" aria-hidden="true" />
          <span className="font-serif text-base sm:text-lg text-foreground">{location.name}</span>
          {location.note && <span className="mt-1 text-xs text-muted-foreground">{location.note}</span>}
          <span className="mt-auto flex items-center gap-2 pt-4 text-sm text-gold">
            View Offers <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </a>
      </li>
    ))}
  </ul>
);

export default LocationTiles;

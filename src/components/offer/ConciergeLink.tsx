import { Phone } from "lucide-react";
import { PHONE_HREF, PHONE_NUMBER } from "@/lib/constants";
import { OFFER } from "../../../shared/offer";

/** The phone link that sits beside a page's main button. */
const ConciergeLink = ({ className = "luxury-btn-outline" }: { className?: string }) => (
  <a href={PHONE_HREF} className={className}>
    <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
    <span className="text-left leading-tight">
      <span className="block">{OFFER.conciergeLabel}</span>
      <span className="block text-xs opacity-80">{PHONE_NUMBER}</span>
    </span>
  </a>
);

export default ConciergeLink;

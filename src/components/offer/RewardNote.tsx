import { Gem } from "lucide-react";
import { OFFER } from "../../../shared/offer";

/** The return-customer offer, as a slim band between sections. */
const RewardNote = () => (
  <aside className="border-y border-gold/25 bg-charcoal">
    <div className="container-luxury flex flex-col items-center gap-2 py-6 text-center">
      <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-gold">
        <Gem className="h-4 w-4" aria-hidden="true" />
        {OFFER.headline}
      </p>
      <p className="font-serif text-lg text-foreground sm:text-xl">{OFFER.text}</p>
    </div>
  </aside>
);

export default RewardNote;

import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, Gem, MapPin } from "lucide-react";
import Layout from "@/components/layout/Layout";
import PageHead from "@/components/seo/PageHead";
import Breadcrumbs from "@/components/offer/Breadcrumbs";
import LeadForm from "@/components/ui/LeadForm";
import RewardNote from "@/components/offer/RewardNote";
import ConciergeLink from "@/components/offer/ConciergeLink";
import { CATEGORIES } from "@/lib/constants";
import { categoryHeroImages } from "@/lib/offerImages";
import { breadcrumbLd } from "@/lib/seo-templates";
import { listingDescription, listingLd, listingPath, listingTitle } from "@/lib/listing-seo";
import { quoteFromListing } from "@/lib/quote-intent";
import type { ListingData } from "../../shared/data-types";
import { parseHighlights } from "../../shared/listing-specs";
import { OFFER } from "../../shared/offer";
import { NOTIFY_INTENT } from "../../shared/quote-fields";

/**
 * Detail page for one real listing (e.g. a private island). Everything comes from the Airtable
 * "Listings" row via data/listings.json. The price is always "Starting at"; the optional
 * irresistible-offer line shows only when its checkbox is ticked in Airtable.
 */
const ListingPage = ({ listing }: { listing: ListingData }) => {
  const category = CATEGORIES.find((c) => c.id === listing.categorySlug);
  const categoryName = category?.name ?? "Listings";
  const path = listingPath(listing);
  const rentOnly = !listing.priceLabel && !!listing.rentLabel;
  const image = listing.photoUrl || categoryHeroImages[listing.categorySlug];
  const crumbs = [
    { name: "Home", path: "/" },
    { name: categoryName, path: `/${listing.categorySlug}/` },
    { name: listing.name, path },
  ];
  const [intro, ...rest] = listing.description;
  const soon = !!listing.sample;
  const { specs, extras, rules, condition } = parseHighlights(listing.highlights, {
    salePrice: !!listing.priceLabel,
    rentalRate: !!listing.rentLabel,
  });

  // Cards link straight to the form; the router does not scroll to it by itself.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 100);
  }, [hash, path]);

  return (
    <Layout>
      <PageHead
        title={listingTitle(listing, categoryName)}
        description={listingDescription(listing)}
        path={path}
        image={image}
        noindex={listing.sample}
        jsonLd={listing.sample ? [] : [listingLd(listing, categoryName), breadcrumbLd(crumbs)]}
      />

      <section className="relative min-h-[60vh] flex items-center">
        <div className="absolute inset-0 z-0">
          <img
            src={image}
            alt={listing.region ? `${listing.name}, ${listing.region}` : listing.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/40" />
        </div>
        <div className="container relative z-10 pt-32 pb-16">
          <div className="max-w-3xl">
            <Breadcrumbs items={crumbs} />
            {listing.region && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-full text-primary text-sm mb-6">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                {listing.region}
              </div>
            )}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-4">{listing.name}</h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-6 max-w-2xl">{listing.summary}</p>
            {listing.priceLabel && (
              <div className="mb-3">
                <p className="text-2xl font-display font-semibold text-primary">
                  {listing.rentLabel ? "Buy: " : ""}
                  {listing.priceLabel}
                </p>
                {condition && <p className="text-sm text-muted-foreground">Condition: {condition}</p>}
              </div>
            )}
            {listing.rentLabel && (
              <div className="mb-3">
                <p className="text-xl font-display font-semibold text-primary">Rent: {listing.rentLabel}</p>
                {rules.map((rule) => (
                  <p key={rule} className="text-sm text-muted-foreground">{rule}</p>
                ))}
              </div>
            )}
            <div className="mb-8" />
            <div className="flex flex-col sm:flex-row gap-4">
              {soon ? (
                <a href="#request-form" className="luxury-btn-primary">{NOTIFY_INTENT}</a>
              ) : (
                <>
                  {!rentOnly && (
                    <a href="#request-form" onClick={() => quoteFromListing(listing, "Buy")} className="luxury-btn-primary">
                      Get a Quote to Buy
                    </a>
                  )}
                  {listing.rentLabel && (
                    <a href="#request-form" onClick={() => quoteFromListing(listing, "Rent")} className={rentOnly ? "luxury-btn-primary" : "luxury-btn-outline"}>
                      Get a Quote to Rent
                    </a>
                  )}
                </>
              )}
              <ConciergeLink />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{OFFER.underButton}</p>
          </div>
        </div>
      </section>

      <RewardNote />

      <section className="py-16 md:py-24 bg-background">
        <div className="container">
          <div className="grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 space-y-12">
              {listing.offerText && (
                <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 p-5">
                  <Gem className="w-5 h-5 mt-0.5 text-primary flex-shrink-0" aria-hidden="true" />
                  <p className="text-foreground">{listing.offerText}</p>
                </div>
              )}

              {intro && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-display font-semibold text-foreground">About this listing</h2>
                  <p className="text-lg text-foreground leading-relaxed">{intro}</p>
                  {rest.map((p) => (
                    <p key={p} className="text-muted-foreground leading-relaxed">
                      {p}
                    </p>
                  ))}
                </div>
              )}

              {specs.length + extras.length > 0 && (
                <div>
                  <h2 className="text-2xl font-display font-semibold text-foreground mb-6">What&apos;s Included</h2>
                  {specs.length > 0 && (
                    <dl className="grid sm:grid-cols-2 gap-x-8">
                      {specs.map((spec) => (
                        <div key={`${spec.label}:${spec.value}`} className="flex justify-between gap-4 border-b border-border/40 py-3">
                          <dt className="text-muted-foreground">{spec.label}</dt>
                          <dd className="text-right text-foreground">{spec.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {extras.length > 0 && (
                    <ul className="mt-4 grid sm:grid-cols-2 gap-3">
                      {extras.map((item) => (
                        <li key={item} className="flex items-start gap-3">
                          <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="text-muted-foreground">{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <Link to={`/${listing.categorySlug}/`} className="inline-flex items-center gap-2 text-primary hover:text-primary/80">
                View all {categoryName}
              </Link>
            </div>

            <div className="lg:col-span-1">
              <div id="request-form" className="scroll-mt-24 lg:sticky lg:top-24">
                <LeadForm category={categoryName} offer={listing.name} variant="hero" notify={soon} />
              </div>
            </div>
          </div>

          {!soon && (
          <p className="mt-12 pt-8 border-t border-border/50 text-xs text-muted-foreground leading-relaxed max-w-3xl">
            Prices are starting-at figures. Details and availability are confirmed before any commitment is made.
          </p>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default ListingPage;

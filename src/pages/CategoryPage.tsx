import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import NotFound from "./NotFound";
import { categoryIsIndexable, publishedListings } from "@/lib/catalog";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Layout from "@/components/layout/Layout";
import SectionHeading from "@/components/ui/SectionHeading";
import OfferCard from "@/components/ui/OfferCard";
import CityCard from "@/components/ui/CityCard";
import LeadForm from "@/components/ui/LeadForm";
import ListingCard from "@/components/offer/ListingCard";
import LocationTiles from "@/components/offer/LocationTiles";
import RewardNote from "@/components/offer/RewardNote";
import ConciergeLink from "@/components/offer/ConciergeLink";
import { chooseQuoteIntent } from "@/lib/quote-intent";
import { SITE_NAME, PHONE_NUMBER, PHONE_HREF, CATEGORIES } from "@/lib/constants";
import { getOfferImage } from "@/lib/offerImages";

// Import category images
import privateAirImage from "@/assets/category-private-air.jpg";
import yachtsImage from "@/assets/category-yachts.jpg";
import exoticCarsImage from "@/assets/category-exotic-cars.jpg";
import propertiesImage from "@/assets/category-properties.jpg";
import businessImage from "@/assets/category-business.jpg";
import PageHead from "@/components/seo/PageHead";
import { NOTE_INTENT, PROPERTY_INTENT } from "../../shared/quote-fields";
import { OFFER } from "../../shared/offer";
import { MAX_LISTINGS, SERVICE_LOCATIONS, inLocation, listingsForPage, type ServiceLocation } from "../../shared/service-locations";

const categoryImages: Record<string, string> = {
  "private-air": privateAirImage,
  "yachts": yachtsImage,
  "exotic-cars": exoticCarsImage,
  "properties": propertiesImage,
  "business-acquisitions": businessImage,
  // Placeholder until a dedicated Private Islands photo exists
  "private-islands": propertiesImage,
};

// Intro beside the quote form, for the pages whose offer changed. Others keep their own wording.
const quoteIntro: Record<string, string> = {
  "private-air": "Tell us what you are looking for, and we will come back to you with next steps.",
  yachts: "Buy or rent: tell us the vessel or trip you have in mind and we will come back to you with options.",
  "exotic-cars": "Buy or rent: tell us the car or dates you have in mind and we will come back to you with options.",
  properties: "Receiving payments on a property you sold? Send us your note details. To ask about a property, choose that option instead.",
};

const chooseIntent = (intent: string) => () => chooseQuoteIntent({ intent });

/** The one main button on each page. "intent" preselects the form's "I want to". */
const mainButton: Record<string, { label: string; intent?: string }> = {
  "private-air": { label: "See planes for sale" },
  yachts: { label: "Check your date", intent: "Rent" },
  "exotic-cars": { label: "Reserve your car", intent: "Rent" },
  "private-islands": { label: "Request island details" },
  properties: { label: "Get a quote for your note", intent: NOTE_INTENT },
  "business-acquisitions": { label: "Request deal details" },
};

const locationIntro: Record<string, string> = {
  "private-air": "Planes for sale and airpark (fly-in) homes. Choose a location.",
  yachts: "Yachts and boats for sale and for rent. Choose a location.",
  "exotic-cars": "Exotic cars for sale and for rent. Choose a location.",
  "business-acquisitions": "Businesses whose owners are ready to hand them over. Choose a location.",
  "private-islands": "Choose an area to see the islands listed there.",
  properties: "Choose a state or a featured city.",
};

const CategoryPage = () => {
  const { categoryId } = useParams<{ categoryId: string }>();
  
  const category = CATEGORIES.find(c => c.id === categoryId);
  const [searchParams] = useSearchParams();
  const [picked, setPicked] = useState("");

  const locations = SERVICE_LOCATIONS[category?.id ?? ""] ?? [];
  const pageListings = category ? listingsForPage(category.id, publishedListings()) : [];
  const hasListings = (l: ServiceLocation) => pageListings.some((x) => inLocation(x, l));

  /** Show that location's listings, or open the quote form with it filled in. */
  const selectLocation = (l: ServiceLocation) => {
    if (hasListings(l)) return setPicked(l.name);
    setPicked("");
    chooseQuoteIntent({ location: l.name, intent: category?.id === "properties" ? PROPERTY_INTENT : undefined });
  };

  // Links from /locations/ arrive as ?location=Name. Read after mount so the pre-rendered page stays the same.
  const wanted = searchParams.get("location");
  useEffect(() => {
    setPicked("");
    const match = locations.find((l) => l.name === wanted);
    if (!match) return;
    selectLocation(match);
    const target = hasListings(match) ? "listings" : "quote-form";
    const timer = window.setTimeout(() => document.getElementById(target)?.scrollIntoView(), 150);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, wanted]);
  
  if (!category) {
    return <NotFound />;
  }

  const heroImage = categoryImages[category.id];
  const pickedLocation = locations.find((l) => l.name === picked);
  const listings = (pickedLocation ? pageListings.filter((l) => inLocation(l, pickedLocation)) : pageListings).slice(0, MAX_LISTINGS);
  const main = mainButton[category.id];
  // "See planes for sale" goes to the planes; every other main button goes to the form.
  const mainHref = category.id === "private-air" && pageListings.length > 0 ? "#listings" : "#quote-form";
  // Pages with their own address: industry cards, and any published city pages.
  const cityOffers = category.offers.filter((o) => !o.isListing);

  return (
    <>
      <PageHead
        title={category.listingBased ? `${category.name} | ${SITE_NAME}` : `${category.name} | ${SITE_NAME} - Luxury ${category.name} Access`}
        description={category.listingBased ? category.description : `${category.description} Request private access through our verified partner network.`}
        path={category.href}
        image={heroImage}
        noindex={!categoryIsIndexable(category)}
      />

      <Layout>
        {/* Hero Section */}
        <section className="relative min-h-[60vh] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={heroImage}
              alt={`${category.name} luxury services`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/80 to-obsidian/40" />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian/30" />
          </div>

          <div className="relative container-luxury py-20">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-2xl"
            >
              <Link 
                to="/" 
                className="inline-flex items-center gap-2 text-sm text-gold hover-gold mb-6"
              >
                Home
                <span className="text-muted-foreground">/</span>
                <span className="text-foreground">{category.name}</span>
              </Link>

              <h1 className="heading-display text-foreground mb-4">{category.name}</h1>
              <p className="text-gold text-lg font-medium mb-4">{category.tagline}</p>
              <p className="body-large mb-8">{category.description}</p>

              {category.id === "private-air" && (
                <p className="text-muted-foreground mb-8">
                  Want to live by the runway? Ask about airpark (fly-in) communities.{" "}
                  <Link to="/properties/" className="text-gold hover-gold underline">
                    See properties
                  </Link>
                </p>
              )}

              {category.id === "properties" && (
                <p className="text-muted-foreground mb-8">
                  Receiving payments on a property you sold and would rather have a lump sum? Send us the details.
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 [&>a]:whitespace-nowrap">
                {main && (
                  <a href={mainHref} className="luxury-btn-primary" onClick={main.intent ? chooseIntent(main.intent) : undefined}>
                    {main.label}
                    <ArrowRight className="w-5 h-5" />
                  </a>
                )}
                <ConciergeLink />
              </div>
              <p className="mt-4 text-sm text-muted-foreground">{OFFER.underButton}</p>
            </motion.div>
          </div>
        </section>

        <RewardNote />

        <section id="locations" className="section-padding bg-background scroll-mt-20">
          <div className="container-luxury">
            <SectionHeading
              label="Locations"
              title={category.id === "properties" ? "States We Serve" : "Where We Work"}
              description={locationIntro[category.id]}
            />
            <LocationTiles
              locations={locations.filter((l) => l.kind !== "city")}
              hasListings={hasListings}
              onSelect={selectLocation}
              selected={picked}
            />
            {category.id === "properties" && (
              <>
                <h3 className="heading-card text-foreground text-center mt-14 mb-8">Featured Cities</h3>
                <LocationTiles
                  locations={locations.filter((l) => l.kind === "city")}
                  hasListings={hasListings}
                  onSelect={selectLocation}
                  selected={picked}
                />
              </>
            )}
          </div>
        </section>

        {(listings.length > 0 || category.listingBased) && (
          <section id="listings" className="section-padding bg-gradient-dark scroll-mt-20">
            <div className="container-luxury">
              <SectionHeading
                label="Listings"
                title={`${category.name} ${listings.length > 0 && listings.every((l) => l.sample) ? "Coming Soon" : "Available Now"}${picked ? ` in ${picked}` : ""}`}
                description={listings.length > 0 && listings.every((l) => l.sample)
                  ? "These are on their way. Ask us to tell you when one is available."
                  : "Each one is priced to buy, and to rent where offered. Prices are starting-at figures; ask for a quote on any of them."}
              />
              {picked && (
                <p className="-mt-6 mb-10 text-center">
                  <button type="button" onClick={() => setPicked("")} className="text-sm text-gold underline">
                    Show all locations
                  </button>
                </p>
              )}
              {listings.length === 0 ? (
                <p className="text-center text-muted-foreground">
                  No listings are available at the moment. Tell us what you are looking for below and we will come back to you.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {/* real listings show only their own photo; placeholders borrow one */}
                  {listings.map((l) => (
                    <ListingCard key={`${l.categorySlug}/${l.slug}`} listing={l} image={l.photoUrl || (l.sample ? getOfferImage(l.slug) : undefined)} pageCategory={category.id} />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* City and market pages */}
        {cityOffers.length > 0 && (
        <section id="offers" className="section-padding bg-gradient-dark">
          <div className="container-luxury">
            <SectionHeading
              label={category.id === "business-acquisitions" ? "Verticals" : "Available Access"}
              title={category.id === "business-acquisitions" ? "Business Transition Opportunities" : `${category.name} by City`}
              description={category.id === "business-acquisitions"
                ? "Seller-financed transitions in established, owner-operated businesses. Select a vertical to learn more."
                : "Select a location to learn more about our curated access in each market."}
            />

            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {cityOffers.map((offer, index) => (
                category.id === "business-acquisitions" ? (
                  <CityCard
                    key={offer.slug}
                    title={offer.title}
                    city={offer.city}
                    subtitle={offer.seo?.h1?.split(" in ")[0] || offer.seo?.h1?.split(" — ")[0]}
                    href={`${category.href}/${offer.slug}/`}
                    image={getOfferImage(offer.slug) || heroImage}
                    index={index}
                    variant="business"
                  />
                ) : (
                  <OfferCard
                    key={offer.slug}
                    title={offer.title}
                    city={offer.city}
                    href={`${category.href}/${offer.slug}/`}
                    image={getOfferImage(offer.slug) || heroImage}
                    index={index}
                  />
                )
              ))}
            </div>
          </div>
        </section>
        )}

        {category.id === "properties" && (
          <section className="section-padding bg-background">
            <div className="container-luxury max-w-3xl text-center">
              <h2 className="heading-section text-foreground mb-4">Thinking of selling on terms?</h2>
              <p className="body-large mb-8">
                You can sell your property and have the buyer pay you over time, instead of all at once. Ask us how it works.
              </p>
              <Link to="/partners/#sell" className="luxury-btn-outline">
                Ask about selling on terms
              </Link>
            </div>
          </section>
        )}

        {/* Quote Form Section */}
        <section id="quote-form" className="section-padding bg-charcoal scroll-mt-20">
          <div className="container-luxury">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <span className="inline-block text-sm font-medium tracking-widest uppercase text-gold mb-4">
                  Get Started
                </span>
                <h2 className="heading-section text-foreground mb-4">
                  {category.listingBased ? `Ask About ${category.name}` : quoteIntro[category.id] ? "Get a quote" : `Request ${category.name} Access`}
                </h2>
                <p className="body-large mb-6">
                  {category.listingBased
                    ? "Tell us which island you are interested in, or what you are looking for, and we will come back with details."
                    : quoteIntro[category.id] ?? `Submit your requirements and our concierge team will connect you with verified partners who can fulfill your ${category.name.toLowerCase()} needs.`}
                </p>
                
                <div className={`space-y-4 mb-8 ${category.listingBased ? "hidden" : ""}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-gold" />
                    <span className="text-foreground">Verified partner network</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-gold" />
                    <span className="text-foreground">Response within 24 hours</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-gold" />
                    <span className="text-foreground">Complete discretion guaranteed</span>
                  </div>
                </div>

                <div className="p-6 luxury-card">
                  <p className="text-sm text-muted-foreground mb-2">Prefer to speak directly?</p>
                  <a href={PHONE_HREF} className="text-2xl font-serif text-gold hover-gold">
                    {PHONE_NUMBER}
                  </a>
                </div>
              </motion.div>

              <LeadForm category={category.name} variant="hero" />
            </div>
          </div>
        </section>
      </Layout>
    </>
  );
};

export default CategoryPage;

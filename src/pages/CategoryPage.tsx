import { useParams, Link } from "react-router-dom";
import NotFound from "./NotFound";
import { categoryIsIndexable, findListing } from "@/lib/catalog";
import { motion } from "framer-motion";
import { ArrowRight, Phone } from "lucide-react";
import Layout from "@/components/layout/Layout";
import SectionHeading from "@/components/ui/SectionHeading";
import OfferCard from "@/components/ui/OfferCard";
import CityCard from "@/components/ui/CityCard";
import LeadForm from "@/components/ui/LeadForm";
import ListingCard from "@/components/offer/ListingCard";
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
  "private-air": "Tell us what you fly or what you are looking for, and we will come back to you with next steps.",
  yachts: "Buy, rent or sell: tell us the vessel or trip you have in mind and we will come back to you with options.",
  "exotic-cars": "Buy, rent or sell: tell us the car or dates you have in mind and we will come back to you with options.",
  properties: "Receiving payments on a property you sold? Send us your note details. To ask about a property or selling on terms, choose that option instead.",
};

const chooseIntent = (intent: string) => () => chooseQuoteIntent({ intent });

const CategoryPage = () => {
  const { categoryId } = useParams<{ categoryId: string }>();
  
  const category = CATEGORIES.find(c => c.id === categoryId);
  
  if (!category) {
    return <NotFound />;
  }

  const heroImage = categoryImages[category.id];
  const listings = category.offers.filter((o) => o.isListing).map((o) => findListing(category.id, o.slug)!).filter(Boolean);
  const cityOffers = category.offers.filter((o) => !o.isListing);
  // With listings to show, an empty "by city" list is left out.
  const showCityOffers = !category.listingBased && !(cityOffers.length === 0 && (listings.length > 0 || category.id === "private-air"));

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
                {category.id === "private-air" && (
                  <a href="#quote-form" className="luxury-btn-primary">
                    Get a quote
                    <ArrowRight className="w-5 h-5" />
                  </a>
                )}
                {category.id === "properties" && (
                  <a href="#quote-form" className="luxury-btn-primary" onClick={chooseIntent(NOTE_INTENT)}>
                    Get a quote for your note
                    <ArrowRight className="w-5 h-5" />
                  </a>
                )}
                {(listings.length > 0 || category.id !== "private-air") && (
                  <a href={listings.length > 0 ? "#listings" : "#offers"} className={category.id === "properties" ? "luxury-btn-outline" : "luxury-btn-primary"}>
                    {listings.length > 0 ? "View Listings" : "View Offers"}
                    <ArrowRight className="w-5 h-5" />
                  </a>
                )}
                <a href={PHONE_HREF} className="luxury-btn-outline">
                  <Phone className="w-5 h-5" />
                  {PHONE_NUMBER}
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {(listings.length > 0 || category.listingBased) && (
          <section id="listings" className="section-padding bg-gradient-dark scroll-mt-20">
            <div className="container-luxury">
              <SectionHeading
                label="Listings"
                title={listings.every((l) => l.sample) && listings.length > 0 ? `${category.name} Coming Soon` : `${category.name} Available Now`}
                description="Each one is priced to buy, and to rent where offered. Prices are starting-at figures; ask for a quote on any of them."
              />
              {listings.length === 0 ? (
                <p className="text-center text-muted-foreground">
                  No listings are available at the moment. Tell us what you are looking for below and we will come back to you.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {listings.map((l) => (
                    <ListingCard key={l.slug} listing={l} image={l.photoUrl || getOfferImage(l.slug) || heroImage} />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* City and market pages */}
        {showCityOffers && (
        <section id="offers" className="section-padding bg-gradient-dark">
          <div className="container-luxury">
            <SectionHeading
              label={category.id === "properties" ? "Markets" : category.id === "business-acquisitions" ? "Verticals" : "Available Access"}
              title={category.id === "properties" 
                ? "Explore Property Markets" 
                : category.id === "business-acquisitions"
                  ? "Business Transition Opportunities"
                  : `${category.name} by City`}
              description={category.id === "properties"
                ? "Private access to luxury homes through structured terms. Select a market to explore opportunities."
                : category.id === "business-acquisitions"
                  ? "Seller-financed transitions in established, owner-operated businesses. Select a vertical to learn more."
                  : "Select a location to learn more about our curated access in each market."}
            />

            <div className={`grid gap-6 ${
              category.id === "properties" || category.id === "business-acquisitions"
                ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            }`}>
              {cityOffers.map((offer, index) => (
                category.id === "properties" || category.id === "business-acquisitions" ? (
                  <CityCard
                    key={offer.slug}
                    title={offer.title}
                    city={offer.city}
                    subtitle={offer.seo?.h1?.split(" in ")[0] || offer.seo?.h1?.split(" — ")[0]}
                    href={`${category.href}/${offer.slug}/`}
                    image={getOfferImage(offer.slug) || heroImage}
                    index={index}
                    variant={category.id === "business-acquisitions" ? "business" : "property"}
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
              <a href="#quote-form" className="luxury-btn-outline" onClick={chooseIntent(PROPERTY_INTENT)}>
                Ask about selling on terms
              </a>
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

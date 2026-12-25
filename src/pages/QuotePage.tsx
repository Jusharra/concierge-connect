import Layout from "@/components/layout/Layout";
import PageHead from "@/components/seo/PageHead";
import QuoteForm from "@/components/forms/QuoteForm";
import { PHONE_HREF, PHONE_NUMBER, SITE_NAME } from "@/lib/constants";

const QuotePage = () => (
  <Layout>
    <PageHead
      title={`Get a Quote | Buy, Rent or Sell | ${SITE_NAME}`}
      description="Get a quote to buy, rent or sell: aircraft, yachts, exotic cars, properties, private islands and businesses."
      path="/quote"
    />
    <section className="pt-32 pb-24 bg-background">
      <div className="container-luxury max-w-3xl">
        <h1 className="text-4xl md:text-5xl font-serif font-semibold mb-4">Get a Quote</h1>
        <p className="text-lg text-foreground/70 leading-relaxed mb-10">
          Tell us what you want to buy, rent or sell in two short steps. We usually reply within 24 hours.
        </p>
        <QuoteForm />
        <p className="mt-8 text-center text-muted-foreground">
          Prefer to talk it through?{" "}
          <a href={PHONE_HREF} className="text-gold hover-gold font-semibold">
            {PHONE_NUMBER}
          </a>
        </p>
      </div>
    </section>
  </Layout>
);

export default QuotePage;

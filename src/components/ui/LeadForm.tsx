import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Send, Check, Loader2 } from "lucide-react";
import type { z } from "zod";
import { contactSchema as formSchema } from "@/components/forms/contact-schema";
import CategoryFields, { datesText, errorClasses, fieldsFor, inputClasses, labelClasses, showsRentDates } from "@/components/forms/CategoryFields";
import { getAttribution } from "@/lib/attribution";
import { track } from "@/lib/analytics";
import { publishedListings } from "@/lib/catalog";
import { QUOTE_INTENT_EVENT, type QuoteIntent } from "@/lib/quote-intent";
import { useToast } from "@/hooks/use-toast";
import { CATEGORY_FORMS, NOTE_INTENT, NOTIFY_INTENT, PROPERTY_INTENT, formSlugForPath } from "../../../shared/quote-fields";

type FormData = z.infer<typeof formSchema>;

interface LeadFormProps {
  category?: string;
  offer?: string;
  offerCity?: string;
  variant?: "default" | "hero" | "compact";
  /** Coming Soon listings: ask only who to tell. */
  notify?: boolean;
}

const LeadForm = ({ offer, offerCity, variant = "default", notify = false }: LeadFormProps) => {
  const location = useLocation();
  const { toast } = useToast();

  // Which questions to ask comes from the page: category pages and the pages beneath them.
  const slug = formSlugForPath(location.pathname);
  const onCategoryHub = location.pathname.split("/").filter(Boolean).length === 1;
  // Service pages are for buying and renting; sellers are sent to the Partners page. The business
  // industry pages are the exception: they are written for owners, so they keep "Sell".
  const base = slug ? CATEGORY_FORMS[slug] : undefined;
  const ownersPage =
    slug === "business-acquisitions" &&
    !onCategoryHub &&
    !publishedListings().some((l) => l.categorySlug === slug && location.pathname.includes(`/${l.slug}`));
  const config = base && !notify ? { ...base, intents: ownersPage ? base.intents : base.intents.filter((i) => i.value !== "Sell") } : undefined;
  // A single choice needs no asking; on a listing's own page the visitor is most likely buying it.
  const defaultIntent = notify
    ? NOTIFY_INTENT
    : slug === "properties"
      ? onCategoryHub ? NOTE_INTENT : PROPERTY_INTENT
      : config?.intents.length === 1
        ? config.intents[0].value
        : publishedListings().some((l) => l.categorySlug === slug && l.name === offer) && config?.intents.some((o) => o.value === "Buy") ? "Buy" : "";

  const [formData, setFormData] = useState<FormData>({ name: "", email: "", phone: "", notes: "" });
  const [requestType, setRequestType] = useState(defaultIntent);
  const [extras, setExtras] = useState<Record<string, string>>({});
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [about, setAbout] = useState("");
  /** Set when a location tile opened the form; null = no location box. */
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => setPicked(null), [location.pathname]);

  useEffect(() => {
    const onIntent = (e: Event) => {
      const { intent, about: clicked, location: place } = (e as CustomEvent<QuoteIntent>).detail;
      if (intent !== undefined) setRequestType(intent);
      setAbout(clicked ?? "");
      if (place !== undefined) {
        setPicked(place);
        setExtras((prev) => ({ ...prev, location: place }));
      }
    };
    window.addEventListener(QUOTE_INTENT_EVENT, onIntent);
    return () => window.removeEventListener(QUOTE_INTENT_EVENT, onIntent);
  }, []);

  const fields = fieldsFor(config, requestType);
  // Some categories already ask for a location; the others get a box only when one was picked.
  const showPicked = picked !== null && !fields.some((f) => f.name === "location") && requestType !== NOTE_INTENT;

  const clearError = (name: string) => {
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const setExtra = (name: string, value: string) => {
    setExtras(prev => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form
    const fieldErrors: Record<string, string> = {};
    const result = formSchema.safeParse(formData);
    if (!result.success) {
      result.error.errors.forEach(err => {
        if (err.path[0]) fieldErrors[String(err.path[0])] = err.message;
      });
    }
    if (config && !requestType) fieldErrors.requestType = "Please choose one";
    for (const f of fields) {
      if (f.required && !(extras[f.name] || "").trim()) fieldErrors[f.name] = `Please enter the ${f.label.toLowerCase()}`;
    }
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setIsSubmitting(true);

    const dates = showsRentDates(config, requestType) ? datesText(startDate, endDate) : "";
    // Only what is on screen for the current choice is sent.
    const shownExtras = Object.fromEntries(fields.map(f => [f.name, extras[f.name] || ""]).filter(([, v]) => v));
    const submissionData = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      notes: formData.notes || "",
      category: slug || "",
      requestType,
      extras: shownExtras,
      offer: about || offer || "",
      city: (showPicked ? picked : "") || offerCity || "",
      dates,
      pagePath: location.pathname,
      website: honeypot, // bot trap: must stay empty
      ...getAttribution(),
    };

    try {
      const res = await fetch("/api/quote-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submissionData),
      });
      if (!res.ok) throw new Error(`quote-request ${res.status}`);
      track("quote_submit", { city: offerCity, category: slug, offer, form: "lead_form" });

      setIsSuccess(true);
      toast({
        title: "Request Submitted",
        description: "Our concierge team will contact you within 24 hours.",
      });

      // Reset after success
      setTimeout(() => {
        setFormData({ name: "", email: "", phone: "", notes: "" });
        setExtras({});
        setAbout("");
        setPicked(null);
        setRequestType(defaultIntent);
        setStartDate(undefined);
        setEndDate(undefined);
        setIsSuccess(false);
      }, 5000);
    } catch (error) {
      // What the visitor typed stays in the form.
      console.error("Form submission error:", error);
      toast({
        title: "Submission Error",
        description: "There was an issue submitting your request. Please try again or call us directly.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      onSubmit={handleSubmit}
      noValidate
      className={`
        ${variant === "hero" ? "luxury-card p-8 md:p-10" : ""}
        ${variant === "compact" ? "space-y-4" : "space-y-5"}
      `}
    >
      {variant !== "compact" && (
        <div className="mb-6">
          <h3 className="heading-card text-foreground mb-2">{notify ? NOTIFY_INTENT : "Get a quote"}</h3>
          <p className="text-muted-foreground text-sm">
            {notify ? "Leave your details and our concierge will let you know." : "Complete the form below and our concierge team will reach out within 24 hours."}
          </p>
        </div>
      )}

      {/* Bot trap: hidden from people and assistive tech, bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label htmlFor="name" className={labelClasses}>Full Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="John Smith"
            className={inputClasses}
            required
          />
          {errors.name && <p className={errorClasses}>{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="email" className={labelClasses}>Email *</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="john@example.com"
            className={inputClasses}
            required
          />
          {errors.email && <p className={errorClasses}>{errors.email}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="phone" className={labelClasses}>Phone *</label>
        <input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          placeholder="+1 (555) 000-0000"
          className={inputClasses}
          required
        />
        {errors.phone && <p className={errorClasses}>{errors.phone}</p>}
      </div>

      {about && (
        <p className="flex items-start justify-between gap-3 rounded border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-foreground">
          <span>{about}</span>
          <button type="button" onClick={() => setAbout("")} className="text-muted-foreground hover:text-foreground">
            Remove
          </button>
        </p>
      )}

      {config && (
        <CategoryFields
          config={config}
          intent={requestType}
          onIntent={(v) => {
            setRequestType(v);
            clearError("requestType");
          }}
          values={extras}
          onValue={setExtra}
          startDate={startDate}
          endDate={endDate}
          onStartDate={setStartDate}
          onEndDate={setEndDate}
          errors={errors}
        />
      )}

      {showPicked && (
        <div>
          <label htmlFor="quote-location" className={labelClasses}>Location</label>
          <input id="quote-location" type="text" value={picked ?? ""} onChange={(e) => setPicked(e.target.value)} maxLength={100} className={inputClasses} />
        </div>
      )}

      {variant !== "compact" && !notify && (
        <div>
          <label htmlFor="notes" className={labelClasses}>Details</label>
          <textarea
            id="notes"
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            placeholder="Tell us about your requirements..."
            rows={4}
            maxLength={1000}
            className={inputClasses}
          />
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || isSuccess}
        className="w-full luxury-btn-primary disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Submitting...
          </>
        ) : isSuccess ? (
          <>
            <Check className="w-5 h-5" />
            Request Received
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            {notify ? NOTIFY_INTENT : "Get a quote"}
          </>
        )}
      </button>

      {slug && slug !== "properties" && !ownersPage && !notify && (
        <p className="text-center text-sm text-muted-foreground">
          Selling or listing?{" "}
          <Link to="/partners/#sell" className="text-gold underline">
            Visit our Partners page
          </Link>
        </p>
      )}

      {isSuccess && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-sm text-gold"
        >
          Thank you! Our concierge team will contact you shortly.
        </motion.p>
      )}
    </motion.form>
  );
};

export default LeadForm;

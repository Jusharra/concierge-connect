import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, Send } from "lucide-react";
import CategoryFields, { datesText, errorClasses, fieldsFor, inputClasses, labelClasses, showsRentDates } from "./CategoryFields";
import { findOffer } from "@/lib/catalog";
import { getAttribution } from "@/lib/attribution";
import { track } from "@/lib/analytics";
import { CATEGORIES, PHONE_HREF, PHONE_NUMBER } from "@/lib/constants";
import { CATEGORY_FORMS } from "../../../shared/quote-fields";

interface Contact {
  name: string;
  email: string;
  phone: string;
  smsOptIn: boolean;
  emailOptIn: boolean;
  website: string; // honeypot
}

const emptyContact: Contact = { name: "", email: "", phone: "", smsOptIn: false, emailOptIn: false, website: "" };

/**
 * The general /quote/ page: step 1 is what the visitor wants to buy, rent or sell, step 2 is how to
 * reach them. Works for every category, asking the same questions as that category's own page.
 */
const QuoteForm = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [category, setCategory] = useState("");
  const [intent, setIntent] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [notes, setNotes] = useState("");
  const [contact, setContact] = useState<Contact>(emptyContact);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const offerSlug = params.get("offer") || "";
  const packageSlug = params.get("package") || "";
  const categoryParam = params.get("category") || "";

  // Prefill from ?category= after mount, so the pre-rendered HTML stays generic.
  useEffect(() => {
    if (categoryParam in CATEGORY_FORMS) setCategory(categoryParam);
  }, [categoryParam]);

  const config = CATEGORY_FORMS[category];
  const fields = fieldsFor(config, intent);
  const categories = CATEGORIES.filter((c) => c.id in CATEGORY_FORMS);

  const clearError = (key: string) => {
    if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined }));
  };
  const chooseCategory = (slug: string) => {
    setCategory(slug);
    setIntent("");
    setValues({});
    setErrors({});
  };
  const setField = <K extends keyof Contact>(key: K, value: Contact[K]) => {
    setContact((p) => ({ ...p, [key]: value }));
    clearError(key);
  };

  const validateStep1 = () => {
    const e: Record<string, string> = {};
    if (!category) e.category = "Please choose one";
    else if (!intent) e.requestType = "Please choose one";
    for (const f of fields) {
      if (f.required && !(values[f.name] || "").trim()) e[f.name] = `Please enter the ${f.label.toLowerCase()}`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e: Record<string, string> = {};
    if (contact.name.trim().length < 2) e.name = "Please enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) e.email = "Please enter a valid email";
    if (contact.phone.replace(/\D/g, "").length < 7) e.phone = "Please enter a valid phone number";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (step === 1) {
      if (validateStep1()) setStep(2);
      return;
    }
    if (!validateStep2()) return;
    setSubmitting(true);
    setServerError("");

    const offer = categoryParam && offerSlug ? findOffer(categoryParam, offerSlug) : undefined;
    const payload = {
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      category,
      requestType: intent,
      extras: Object.fromEntries(fields.map((f) => [f.name, values[f.name] || ""]).filter(([, v]) => v)),
      offer: offerSlug,
      package: packageSlug,
      city: offer?.location.city || "",
      dates: showsRentDates(config, intent) ? datesText(startDate, endDate) : "",
      notes,
      smsOptIn: contact.smsOptIn,
      emailOptIn: contact.emailOptIn,
      website: contact.website,
      pagePath: "/quote/",
      ...getAttribution(),
      // The page the visitor came from is the useful source, not /quote/ itself.
      ...(categoryParam && offerSlug ? { sourcePageUrl: `${window.location.origin}/${categoryParam}/${offerSlug}/` } : {}),
    };

    try {
      const res = await fetch("/api/quote-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || `Request failed (${res.status})`);
      }
      track("quote_submit", { category, offer: offerSlug, package: packageSlug, form: "quote_page" });
      navigate("/thank-you/?mode=quote");
    } catch (err) {
      setServerError((err as Error).message || "We could not submit your request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="luxury-card p-8 md:p-10 space-y-6" noValidate>
      <div>
        <p className="text-xs uppercase tracking-widest text-gold mb-1">Step {step} of 2</p>
        <h2 className="heading-card text-foreground">{step === 1 ? "What can we help with?" : "Your contact details"}</h2>
        <div className="mt-3 h-1 w-full rounded bg-border/60" aria-hidden="true">
          <div className="h-1 rounded bg-gold transition-all" style={{ width: step === 1 ? "50%" : "100%" }} />
        </div>
      </div>

      {/* Bot trap: hidden from people and assistive tech; real visitors never fill it */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="q-website">Website</label>
        <input id="q-website" type="text" tabIndex={-1} autoComplete="off" value={contact.website} onChange={(e) => setField("website", e.target.value)} />
      </div>

      {step === 1 && (
        <div className="space-y-5">
          <div>
            <label htmlFor="q-category" className={labelClasses}>It is about *</label>
            <select id="q-category" className={inputClasses} value={category} onChange={(e) => chooseCategory(e.target.value)}>
              <option value="">Choose one</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {errors.category && <p className={errorClasses}>{errors.category}</p>}
          </div>

          {config && (
            <CategoryFields
              config={config}
              intent={intent}
              onIntent={(v) => {
                setIntent(v);
                clearError("requestType");
              }}
              values={values}
              onValue={(name, v) => {
                setValues((p) => ({ ...p, [name]: v }));
                clearError(name);
              }}
              startDate={startDate}
              endDate={endDate}
              onStartDate={setStartDate}
              onEndDate={setEndDate}
              errors={errors}
            />
          )}

          <div>
            <label htmlFor="q-notes" className={labelClasses}>Details</label>
            <textarea id="q-notes" rows={4} maxLength={1000} className={inputClasses} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tell us about your requirements..." />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="q-name" className={labelClasses}>Full name *</label>
              <input id="q-name" autoComplete="name" className={inputClasses} value={contact.name} onChange={(e) => setField("name", e.target.value)} />
              {errors.name && <p className={errorClasses}>{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="q-email" className={labelClasses}>Email *</label>
              <input id="q-email" type="email" autoComplete="email" className={inputClasses} value={contact.email} onChange={(e) => setField("email", e.target.value)} />
              {errors.email && <p className={errorClasses}>{errors.email}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="q-phone" className={labelClasses}>Phone *</label>
            <input id="q-phone" type="tel" autoComplete="tel" className={inputClasses} value={contact.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="+1 (555) 000-0000" />
            {errors.phone && <p className={errorClasses}>{errors.phone}</p>}
          </div>
          <div className="space-y-3 text-sm text-muted-foreground">
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1" checked={contact.emailOptIn} onChange={(e) => setField("emailOptIn", e.target.checked)} />
              <span>Email me my quote and occasional offers. You can unsubscribe at any time.</span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1" checked={contact.smsOptIn} onChange={(e) => setField("smsOptIn", e.target.checked)} />
              <span>Text me updates about my request. Message and data rates may apply; reply STOP to opt out.</span>
            </label>
          </div>
        </div>
      )}

      {serverError && (
        <p role="alert" className="text-destructive text-sm">
          {serverError} You can also call{" "}
          <a href={PHONE_HREF} className="underline">
            {PHONE_NUMBER}
          </a>
          .
        </p>
      )}

      <div className="flex items-center justify-between gap-4">
        {step === 2 ? (
          <button type="button" onClick={() => setStep(1)} className="text-sm text-muted-foreground hover:text-foreground">
            Back
          </button>
        ) : (
          <span />
        )}
        <button type="submit" disabled={submitting} className="luxury-btn-primary disabled:opacity-70 disabled:cursor-not-allowed">
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" /> Sending...
            </>
          ) : step === 1 ? (
            "Continue"
          ) : (
            <>
              <Send className="w-5 h-5" /> Get my quote
            </>
          )}
        </button>
      </div>

      <p className="text-xs text-muted-foreground">We confirm the details with you before any payment is requested.</p>
    </form>
  );
};

export default QuoteForm;

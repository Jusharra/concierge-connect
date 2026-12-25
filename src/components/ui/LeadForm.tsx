import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Send, Check, Loader2, CalendarIcon } from "lucide-react";
import { z } from "zod";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getAttribution } from "@/lib/attribution";
import { track } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import {
  CATEGORY_FORMS,
  NOTE_FIELDS,
  NOTE_INTENT,
  PROPERTY_INTENT,
  formSlugForPath,
  type FieldDef,
} from "../../../shared/quote-fields";

// Form validation schema
const formSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  phone: z.string().trim().min(10, "Please enter a valid phone number").max(20),
  notes: z.string().max(1000).optional(),
});

type FormData = z.infer<typeof formSchema>;

interface LeadFormProps {
  category?: string;
  offer?: string;
  offerCity?: string;
  variant?: "default" | "hero" | "compact";
}

/** Lets a button elsewhere on the page preselect "I want to" (e.g. the properties call to action). */
export const QUOTE_INTENT_EVENT = "quote-intent";

const DateField = ({ label, value, onChange, min, labelClasses }: {
  label: string;
  value?: Date;
  onChange: (d?: Date) => void;
  min?: Date;
  labelClasses: string;
}) => (
  <div>
    <label className={labelClasses}>{label}</label>
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-normal bg-input border-border hover:bg-input/80 hover:border-gold",
            !value && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {value ? format(value, "PPP") : <span>Select {label.toLowerCase()}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 bg-card border-border" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={onChange}
          disabled={(date) => date < (min || new Date())}
          initialFocus
          className={cn("p-3 pointer-events-auto")}
        />
      </PopoverContent>
    </Popover>
  </div>
);

const LeadForm = ({ offer, offerCity, variant = "default" }: LeadFormProps) => {
  const location = useLocation();
  const { toast } = useToast();

  // Which questions to ask comes from the page: category pages and the pages beneath them.
  const slug = formSlugForPath(location.pathname);
  const config = slug ? CATEGORY_FORMS[slug] : undefined;
  const onCategoryHub = location.pathname.split("/").filter(Boolean).length === 1;
  const defaultIntent =
    slug === "properties" ? (onCategoryHub ? NOTE_INTENT : PROPERTY_INTENT) : slug === "private-islands" && offer ? "Buy" : "";

  const [formData, setFormData] = useState<FormData>({ name: "", email: "", phone: "", notes: "" });
  const [requestType, setRequestType] = useState(defaultIntent);
  const [extras, setExtras] = useState<Record<string, string>>({});
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  useEffect(() => {
    const onIntent = (e: Event) => setRequestType((e as CustomEvent<string>).detail);
    window.addEventListener(QUOTE_INTENT_EVENT, onIntent);
    return () => window.removeEventListener(QUOTE_INTENT_EVENT, onIntent);
  }, []);

  const isNote = slug === "properties" && requestType === NOTE_INTENT;
  const fields: FieldDef[] = isNote ? NOTE_FIELDS : config?.fields ?? [];
  const showDates = !!config?.rentDates && requestType === "Rent";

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

    const dates =
      showDates && startDate
        ? endDate
          ? `${format(startDate, "yyyy-MM-dd")} to ${format(endDate, "yyyy-MM-dd")}`
          : format(startDate, "yyyy-MM-dd")
        : "";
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
      offer: offer || "",
      city: offerCity || "",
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

  const inputClasses = "w-full bg-input border border-border rounded px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors";
  const labelClasses = "block text-sm font-medium text-foreground mb-2";
  const errorClasses = "text-destructive text-xs mt-1";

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
          <h3 className="heading-card text-foreground mb-2">Get a quote</h3>
          <p className="text-muted-foreground text-sm">
            Complete the form below and our concierge team will reach out within 24 hours.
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

      {config && (
        <div>
          <label htmlFor="requestType" className={labelClasses}>I want to *</label>
          <select
            id="requestType"
            value={requestType}
            onChange={(e) => {
              setRequestType(e.target.value);
              clearError("requestType");
            }}
            className={inputClasses}
          >
            <option value="">Choose one</option>
            {config.intents.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          {errors.requestType && <p className={errorClasses}>{errors.requestType}</p>}
        </div>
      )}

      {fields.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {fields.map((f) => (
            <div key={f.name} className={f.wide ? "md:col-span-2" : undefined}>
              <label htmlFor={`x-${f.name}`} className={labelClasses}>
                {f.label}
                {f.required ? " *" : ""}
              </label>
              {f.type === "select" ? (
                <select id={`x-${f.name}`} value={extras[f.name] || ""} onChange={(e) => setExtra(f.name, e.target.value)} className={inputClasses}>
                  <option value="">Choose one</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={`x-${f.name}`}
                  type={f.type === "date" ? "date" : "text"}
                  inputMode={f.type === "money" || f.type === "number" ? "decimal" : undefined}
                  value={extras[f.name] || ""}
                  onChange={(e) => setExtra(f.name, e.target.value)}
                  placeholder={f.placeholder}
                  maxLength={300}
                  className={`${inputClasses} [color-scheme:dark]`}
                />
              )}
              {errors[f.name] && <p className={errorClasses}>{errors[f.name]}</p>}
            </div>
          ))}
        </div>
      )}

      {showDates && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <DateField label="Start date" value={startDate} onChange={setStartDate} labelClasses={labelClasses} />
          <DateField label="End date" value={endDate} onChange={setEndDate} min={startDate} labelClasses={labelClasses} />
        </div>
      )}

      {variant !== "compact" && (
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
            Get a quote
          </>
        )}
      </button>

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

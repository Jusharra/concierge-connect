import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Check, Loader2, Send } from "lucide-react";
import FieldGrid from "@/components/forms/FieldGrid";
import { errorClasses, inputClasses, labelClasses } from "@/components/forms/styles";
import { contactSchema } from "@/components/forms/contact-schema";
import { getAttribution } from "@/lib/attribution";
import { track } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import { OFFER } from "../../../shared/offer";
import { PARTNER_FORMS, type PartnerForm } from "../../../shared/partner-forms";

const empty = { name: "", email: "", phone: "", notes: "" };

const Form = ({ choice }: { choice: PartnerForm }) => {
  const { toast } = useToast();
  const [contact, setContact] = useState(empty);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [honeypot, setHoneypot] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    const checked = contactSchema.safeParse(contact);
    if (!checked.success) for (const issue of checked.error.errors) found[String(issue.path[0])] = issue.message;
    for (const f of choice.fields) if (f.required && !(values[f.name] || "").trim()) found[f.name] = "Please fill this in";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setState("sending");
    try {
      const res = await fetch("/api/quote-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contact,
          category: "partners",
          requestType: choice.intent,
          extras: Object.fromEntries(Object.entries(values).filter(([, v]) => v)),
          pagePath: "/partners/",
          website: honeypot, // bot trap: must stay empty
          ...getAttribution(),
        }),
      });
      if (!res.ok) throw new Error(`quote-request ${res.status}`);
      track("quote_submit", { category: "partners", offer: choice.intent, form: "partner_form" });
      setState("sent");
    } catch (error) {
      console.error("Form submission error:", error);
      setState("idle");
      toast({ title: "Submission Error", description: "There was an issue submitting your request. Please try again or call us directly.", variant: "destructive" });
    }
  };

  if (state === "sent") {
    return (
      <p role="status" className="luxury-card flex items-center justify-center gap-3 p-8 text-center text-gold">
        <Check className="h-5 w-5" aria-hidden="true" />
        Thank you. Our concierge will contact you shortly.
      </p>
    );
  }

  const field = (name: keyof typeof empty, label: string, type: string) => (
    <div>
      <label htmlFor={`p-${name}`} className={labelClasses}>{label} *</label>
      <input id={`p-${name}`} type={type} value={contact[name]} onChange={(e) => setContact((c) => ({ ...c, [name]: e.target.value }))} className={inputClasses} />
      {errors[name] && <p className={errorClasses}>{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="luxury-card space-y-5 p-6 md:p-10">
      <div>
        <h3 className="heading-card text-foreground">{choice.title}</h3>
        {choice.forOwners && <p className="mt-2 text-sm text-gold">{OFFER.ownerPromise}</p>}
      </div>

      {/* Bot trap: hidden from people and assistive tech, bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="p-website">Website</label>
        <input id="p-website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {field("name", "Full Name", "text")}
        {field("email", "Email", "email")}
        {field("phone", "Phone", "tel")}
      </div>

      <FieldGrid fields={choice.fields} values={values} errors={errors} onValue={(name, v) => setValues((s) => ({ ...s, [name]: v }))} />

      <div>
        <label htmlFor="p-notes" className={labelClasses}>Details</label>
        <textarea id="p-notes" rows={3} maxLength={1000} value={contact.notes} onChange={(e) => setContact((c) => ({ ...c, notes: e.target.value }))} className={inputClasses} />
      </div>

      <button type="submit" disabled={state === "sending"} className="luxury-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-70">
        {state === "sending" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        {choice.button}
      </button>
    </form>
  );
};

/** Four choices; picking one opens its short form below, on the same page. */
const PartnerChoices = () => {
  const { hash } = useLocation();
  const [open, setOpen] = useState<PartnerForm | null>(null);

  const show = (choice: PartnerForm) => {
    setOpen(choice);
    window.setTimeout(() => document.getElementById("partner-form")?.scrollIntoView(), 60);
  };

  // Links such as /partners/#sell open that form.
  useEffect(() => {
    const match = PARTNER_FORMS.find((f) => `#${f.id}` === hash);
    if (match) show(match);
  }, [hash]);

  return (
    <section className="bg-background pb-16">
      <div className="container-luxury">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PARTNER_FORMS.map((choice) => (
            <li key={choice.id} className={`luxury-card flex flex-col items-center gap-4 p-6 text-center ${open?.id === choice.id ? "border-gold" : ""}`}>
              <h2 className="font-serif text-xl text-foreground">{choice.title}</h2>
              <button type="button" onClick={() => show(choice)} aria-expanded={open?.id === choice.id} className="mt-auto inline-flex items-center gap-2 rounded-full border border-gold px-5 py-2 text-sm text-gold hover:bg-gold/10">
                {choice.button}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center text-gold">{OFFER.ownerPromise}</p>
        <div id="partner-form" className="mx-auto mt-8 max-w-3xl scroll-mt-24">
          {open && <Form key={open.id} choice={open} />}
        </div>
      </div>
    </section>
  );
};

export default PartnerChoices;

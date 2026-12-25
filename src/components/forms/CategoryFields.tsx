/**
 * The "I want to" choice and the questions that go with it, for one category. Shared by the form on
 * each page and the /quote/ page so both always ask the same things (shared/quote-fields.ts).
 */
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NOTE_FIELDS, NOTE_INTENT, type CategoryForm, type FieldDef } from "../../../shared/quote-fields";

export const inputClasses =
  "w-full bg-input border border-border rounded px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors";
export const labelClasses = "block text-sm font-medium text-foreground mb-2";
export const errorClasses = "text-destructive text-xs mt-1";

/** The questions on screen for this category and choice. */
export const fieldsFor = (config: CategoryForm | undefined, intent: string): FieldDef[] =>
  !config ? [] : intent === NOTE_INTENT ? NOTE_FIELDS : config.fields;

export const showsRentDates = (config: CategoryForm | undefined, intent: string) => !!config?.rentDates && intent === "Rent";

export const datesText = (start?: Date, end?: Date) =>
  !start ? "" : end ? `${format(start, "yyyy-MM-dd")} to ${format(end, "yyyy-MM-dd")}` : format(start, "yyyy-MM-dd");

const DateField = ({ label, value, onChange, min }: { label: string; value?: Date; onChange: (d?: Date) => void; min?: Date }) => (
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

interface CategoryFieldsProps {
  config: CategoryForm;
  intent: string;
  onIntent: (value: string) => void;
  values: Record<string, string>;
  onValue: (name: string, value: string) => void;
  startDate?: Date;
  endDate?: Date;
  onStartDate: (d?: Date) => void;
  onEndDate: (d?: Date) => void;
  errors: Record<string, string | undefined>;
}

const CategoryFields = ({ config, intent, onIntent, values, onValue, startDate, endDate, onStartDate, onEndDate, errors }: CategoryFieldsProps) => {
  const fields = fieldsFor(config, intent);

  return (
    <>
      <div>
        <label htmlFor="requestType" className={labelClasses}>I want to *</label>
        <select id="requestType" value={intent} onChange={(e) => onIntent(e.target.value)} className={inputClasses}>
          <option value="">Choose one</option>
          {config.intents.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {errors.requestType && <p className={errorClasses}>{errors.requestType}</p>}
      </div>

      {fields.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {fields.map((f) => (
            <div key={f.name} className={f.wide ? "md:col-span-2" : undefined}>
              <label htmlFor={`x-${f.name}`} className={labelClasses}>
                {f.label}
                {f.required ? " *" : ""}
              </label>
              {f.type === "select" ? (
                <select id={`x-${f.name}`} value={values[f.name] || ""} onChange={(e) => onValue(f.name, e.target.value)} className={inputClasses}>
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
                  value={values[f.name] || ""}
                  onChange={(e) => onValue(f.name, e.target.value)}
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

      {showsRentDates(config, intent) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <DateField label="Start date" value={startDate} onChange={onStartDate} />
          <DateField label="End date" value={endDate} onChange={onEndDate} min={startDate} />
        </div>
      )}
    </>
  );
};

export default CategoryFields;

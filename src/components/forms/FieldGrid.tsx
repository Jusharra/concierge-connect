import { errorClasses, inputClasses, labelClasses } from "@/components/forms/styles";
import type { FieldDef } from "../../../shared/quote-fields";

interface FieldGridProps {
  fields: FieldDef[];
  values: Record<string, string>;
  errors: Record<string, string | undefined>;
  onValue: (name: string, value: string) => void;
}

/** The questions for a form, two to a row. */
const FieldGrid = ({ fields, values, errors, onValue }: FieldGridProps) => (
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
);

export default FieldGrid;

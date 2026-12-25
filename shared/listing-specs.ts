/**
 * Sorts a listing's "Highlights" lines for its page. "Label: value" lines become a spec list;
 * "Condition: ..." sits beside the sale price and "Rule: ..." lines under the rental rate.
 */
export interface Spec {
  label: string;
  value: string;
}

export const parseHighlights = (lines: string[], has: { salePrice: boolean; rentalRate: boolean }) => {
  const specs: Spec[] = [];
  const extras: string[] = [];
  const rules: string[] = [];
  let condition = "";

  for (const line of lines) {
    const m = line.match(/^([^:]{1,40}):(?!\d)\s*(.*)$/);
    if (!m) {
      extras.push(line);
      continue;
    }
    const label = m[1].trim();
    const value = m[2].trim();
    if (!value) continue; // a label left blank is not shown
    if (has.salePrice && /^condition$/i.test(label)) condition = value;
    else if (has.rentalRate && /^rules?$/i.test(label)) rules.push(value);
    else specs.push({ label, value });
  }
  return { specs, extras, rules, condition };
};

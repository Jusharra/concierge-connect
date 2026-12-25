/**
 * Adds "Coming Soon" placeholder listings to data/listings.json so the layout can be seen before real
 * inventory exists. They are made-up items, so their pages are noindex and left out of the sitemap.
 * Controlled by SHOW_SAMPLE_LISTINGS (see scripts/lib/samples.ts and netlify.toml). To drop them for
 * good, delete this script, its step in package.json and scripts/seed-data/sample-listings.json.
 *
 * Locally: SHOW_SAMPLE_LISTINGS=1, then restore with `git checkout data/listings.json`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { shouldAddSamples } from "./lib/samples";

const file = join(process.cwd(), "data", "listings.json");

if (shouldAddSamples(process.env)) {
  const real = JSON.parse(readFileSync(file, "utf8")) as { sample?: boolean }[];
  const samples = JSON.parse(readFileSync(join(process.cwd(), "scripts", "seed-data", "sample-listings.json"), "utf8"));
  writeFileSync(file, JSON.stringify([...real.filter((l) => !l.sample), ...samples], null, 2) + "\n");
  console.log(`[sample-listings] added ${samples.length} placeholder listings (Coming Soon)`);
}

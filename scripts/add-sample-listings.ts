/**
 * Adds placeholder listings to data/listings.json on PREVIEW builds only, so the layout can be seen
 * before real inventory exists. Production builds never include them: they are made-up items with
 * made-up prices. To stop using them, delete this script, its step in package.json and
 * scripts/seed-data/sample-listings.json.
 *
 * Runs when Netlify's CONTEXT is deploy-preview or branch-deploy, or with SHOW_SAMPLE_LISTINGS=1
 * locally (restore with `git checkout data/listings.json` afterwards).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { shouldAddSamples } from "./lib/samples";

const file = join(process.cwd(), "data", "listings.json");

if (shouldAddSamples(process.env)) {
  const real = JSON.parse(readFileSync(file, "utf8")) as { sample?: boolean }[];
  const samples = JSON.parse(readFileSync(join(process.cwd(), "scripts", "seed-data", "sample-listings.json"), "utf8"));
  writeFileSync(file, JSON.stringify([...real.filter((l) => !l.sample), ...samples], null, 2) + "\n");
  console.log(`[sample-listings] added ${samples.length} placeholder listings (preview build only)`);
}

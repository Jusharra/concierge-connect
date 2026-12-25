// The single list of pages the site emits. Routes (getStaticPaths), the sitemap and
// the build-time drift check all read from here so they cannot disagree.
import { CATEGORIES, LEGACY_CATEGORIES } from "@/lib/constants";
import { assetHubs, categoryIsIndexable, publishedOffers } from "@/lib/catalog";

export interface ManifestEntry {
  path: string;
  changefreq: "weekly" | "monthly";
  priority: number;
  /** false = rendered but excluded from sitemap and marked noindex. */
  indexable: boolean;
}

// Category hubs always exist (they are main pages); they list only published offers.
export const categoryStaticPaths = (): string[] => LEGACY_CATEGORIES.map((c) => c.id);

export const offerStaticPaths = (): string[] =>
  CATEGORIES.flatMap((c) => c.offers.map((o) => `${c.id}/${o.slug}`));

const samplePaths = (): Set<string> =>
  new Set(CATEGORIES.flatMap((c) => c.offers.filter((o) => o.isSample).map((o) => `${c.id}/${o.slug}`)));

export const assetHubStaticPaths = (): string[] => assetHubs().map((h) => `services/${h.asset.slug}`);

export const packageStaticPaths = (): string[] =>
  publishedOffers().flatMap((o) => o.packages.map((p) => `${o.categoryId}/${o.offerSlug}/${p.pkg.packageSlug}`));

const STATIC_PAGES: ManifestEntry[] = [
  { path: "/", changefreq: "weekly", priority: 1.0, indexable: true },
  { path: "/access/", changefreq: "monthly", priority: 0.8, indexable: true },
  { path: "/locations/", changefreq: "monthly", priority: 0.8, indexable: true },
  { path: "/partners/", changefreq: "monthly", priority: 0.6, indexable: true },
  { path: "/contact/", changefreq: "monthly", priority: 0.8, indexable: true },
  { path: "/faq/", changefreq: "monthly", priority: 0.6, indexable: true },
  { path: "/trust/", changefreq: "monthly", priority: 0.5, indexable: true },
  { path: "/quote/", changefreq: "monthly", priority: 0.7, indexable: true },
  { path: "/book/", changefreq: "monthly", priority: 0.1, indexable: false },
  { path: "/thank-you/", changefreq: "monthly", priority: 0.1, indexable: false },
  { path: "/privacy/", changefreq: "monthly", priority: 0.3, indexable: true },
  { path: "/terms/", changefreq: "monthly", priority: 0.3, indexable: true },
];

export const getManifest = (): ManifestEntry[] => [
  ...STATIC_PAGES,
  ...CATEGORIES.map((c) => ({
    path: `/${c.id}/`,
    changefreq: "weekly" as const,
    priority: 0.9,
    // A listing-based hub with no Live listings is rendered (noindex) but kept out of the sitemap.
    indexable: categoryIsIndexable(c),
  })),
  ...assetHubStaticPaths().map((p) => ({
    path: `/${p}/`,
    changefreq: "weekly" as const,
    priority: 0.8,
    indexable: true,
  })),
  ...offerStaticPaths().map((p) => ({
    path: `/${p}/`,
    changefreq: "monthly" as const,
    priority: 0.7,
    indexable: !samplePaths().has(p),
  })),
  ...packageStaticPaths().map((p) => ({
    path: `/${p}/`,
    changefreq: "monthly" as const,
    priority: 0.6,
    indexable: true,
  })),
];

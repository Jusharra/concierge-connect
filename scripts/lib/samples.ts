/**
 * Placeholder ("Coming Soon") listings: SHOW_SAMPLE_LISTINGS=1 turns them on, 0 turns them off.
 * Unset means previews only. netlify.toml currently sets 1, so they show on the live site.
 */
export const shouldAddSamples = (env: Record<string, string | undefined>): boolean => {
  if (env.SHOW_SAMPLE_LISTINGS === "1") return true;
  if (env.SHOW_SAMPLE_LISTINGS === "0") return false;
  return env.CONTEXT === "deploy-preview" || env.CONTEXT === "branch-deploy";
};

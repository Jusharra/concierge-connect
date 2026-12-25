/** Placeholder listings are allowed on previews only. A production context always wins. */
export const shouldAddSamples = (env: Record<string, string | undefined>): boolean => {
  if (env.CONTEXT === "production") return false;
  return env.CONTEXT === "deploy-preview" || env.CONTEXT === "branch-deploy" || env.SHOW_SAMPLE_LISTINGS === "1";
};

// Single source of truth for seeded site types (migrations + SiteTypeRepository).
export const DEFAULT_SITE_TYPES: readonly { id: string; name: string }[] = [
  "Interior",
  "Wiring",
  "Building",
  "Renovation",
  "Maintenance",
  "Other",
].map((name) => ({ id: `site-type-${name.toLowerCase()}`, name }));

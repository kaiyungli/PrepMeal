// Pages that only make sense for a signed-in user, an admin, or the team's own
// measurements. They stay reachable, but search engines are asked not to index
// them. Uses Next's route-file pathname (e.g. '/my-plans/[id]'), never a URL.
const NOINDEX_ROUTES = new Set([
  '/login',
  '/account-help',
  '/profile',
  '/favorites',
  '/my-plans',
  '/my-plans/[id]',
  '/auth/callback',
  '/favorites-performance',
]);

export function isNoIndexRoute(pathname: string | undefined | null): boolean {
  if (!pathname) return false;
  return NOINDEX_ROUTES.has(pathname) || pathname === '/admin' || pathname.startsWith('/admin/');
}

// The favorites measurement page is a team diagnostic tool: available on
// preview and local builds, a 404 on the production deployment.
export function isDiagnosticsPageEnabled(vercelEnv: string | undefined = process.env.VERCEL_ENV): boolean {
  return vercelEnv !== 'production';
}

export const CURATED_EDITORIAL_MIN_DATE = '2026-12-15';
export const CURATED_MIN_COOKING_TIPS = 3;

// Near-duplicate recipe variations queued for future editorial consolidation.
// Keep reachable inside the app and allow crawlers to follow outgoing links
// (noindex,follow), while excluding them from sitemap.xml and curated indexes.
export const CONSOLIDATION_NOINDEX_SLUGS: ReadonlySet<string> = new Set([
  'garlic-eggplant',
  'garlic-chicken-xhs',
  'garlic-chicken',
  'pan-fried-chicken-breast-xhs',
  'pan-fried-chicken-breast',
  'cream-chicken-pasta',
  'onion-scrambled-egg',
  'cucumber-scrambled-egg',
  'green-pepper-scrambled-egg',
  'long-bean-scrambled-egg',
  'luncheon-meat-scrambled-egg',
  'egg-fried-rice',
  'yangzhou-fried-rice',
  'peking-pork-ribs',
  'tomato-fish-fillet-soup-xhs',
  'tomato-fish-fillet-soup',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function isCleanIndexableSlug(slug: unknown): slug is string {
  return (
    typeof slug === 'string' &&
    slug.length > 0 &&
    slug.trim() === slug &&
    !/[\s/?#\\]/.test(slug) &&
    !slug.startsWith('prepmeal-') &&
    !slug.endsWith('-xhs') &&
    !CONSOLIDATION_NOINDEX_SLUGS.has(slug)
  );
}

export function hasDeepenedEditorialGuidance(sourceData: unknown): boolean {
  if (!isRecord(sourceData)) return false;
  const editorial = sourceData.editorial_guidance;
  if (!isRecord(editorial)) return false;
  if (editorial.version !== 1) return false;
  const reviewedOn = editorial.reviewed_on;
  if (typeof reviewedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(reviewedOn) || reviewedOn < CURATED_EDITORIAL_MIN_DATE) {
    return false;
  }
  const fingerprint = editorial.source_fingerprint;
  if (typeof fingerprint !== 'string' || !fingerprint.trim()) {
    return false;
  }
  const tips = editorial.cooking_tips;
  if (!Array.isArray(tips) || tips.length < CURATED_MIN_COOKING_TIPS || tips.length > 6) return false;
  if (tips.some(tip => typeof tip !== 'string' || !tip.trim() || tip.length > 500)) return false;

  const pairing = editorial.pairing_suggestions;
  if (!Array.isArray(pairing) || pairing.length < 1 || pairing.length > 6) return false;
  if (pairing.some(line => typeof line !== 'string' || !line.trim() || line.length > 500)) return false;

  return true;
}

/**
 * Metadata pre-filter on a recipe row (clean slug + deepened editorial_guidance).
 * Server index entrypoints (sitemap.xml, /recipes curated index, /recipes/[id])
 * must also verify source_fingerprint via curatedRecipeIndexing.server.ts.
 */
export function isIndexableRecipeRow(
  row: { slug?: string | null; source_data?: unknown } | null | undefined,
): boolean {
  return Boolean(row && isCleanIndexableSlug(row.slug) && hasDeepenedEditorialGuidance(row.source_data));
}

export function isIndexableRecipeDetail(
  recipe: { slug?: string | null; is_indexable?: boolean } | null | undefined,
): boolean {
  return Boolean(recipe && isCleanIndexableSlug(recipe.slug) && recipe.is_indexable === true);
}

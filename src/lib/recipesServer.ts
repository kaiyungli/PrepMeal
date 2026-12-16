// Server-side recipe fetching utilities
import { supabaseServer } from '@/lib/supabaseServer';
import type { CuratedRecipeCandidateRow } from '@/features/recipes/mappers/curatedRecipeIndexing.server';

// Fields for recipe cards
const CARD_FIELDS = `
  id,
  slug,
  name,
  image_url,
  prep_time_minutes,
  cook_time_minutes,
  total_time_minutes,
  calories_per_serving,
  protein_g,
  difficulty,
  cuisine,
  primary_protein,
  dish_type,
  budget_level,
  is_complete_meal,
  method,
  created_at
`;

// The home catalogue is regenerated with the page every five minutes. Fetching
// the filter fields once avoids a network round trip on every filter click.
const HOME_FIELDS = `${CARD_FIELDS.trim()}, description, speed, diet, flavor, times_shown, base_servings`;
const HOME_CATALOG_LIMIT = 1000;

export async function fetchHomeRecipeCatalog() {
  if (!supabaseServer) return null;
  try {
    const { data, error, count } = await supabaseServer
      .from('recipes')
      .select(HOME_FIELDS, { count: 'exact' })
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(HOME_CATALOG_LIMIT);
    // Never filter a truncated catalogue: fall back to the paginated API.
    if (error || !data || count == null || data.length !== count) return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Fetch recipes for server-side props
 */
export async function fetchRecipesForServer(limit = 24) {
  if (!supabaseServer) return [];

  try {
    const { data, error } = await supabaseServer
      .from('recipes')
      .select(CARD_FIELDS)
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);

    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

/**
 * Fetch recipes for server-side props with total count
 */
export async function fetchRecipesForServerWithTotal(limit = 24) {
  // Failure must propagate to ISR; an empty success would replace cached content.
  if (!supabaseServer) throw new Error('Recipe catalogue is not configured');
  const { data, error, count } = await supabaseServer
    .from('recipes')
    .select(CARD_FIELDS, { count: 'exact' })
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit);

  if (error || !data || count == null) throw new Error('Unable to load recipe catalogue');
  return { recipes: data, total: count };
}

const LINK_FIELDS = 'id, slug, name, meal_role, is_complete_meal, primary_protein, cuisine, method, flavor';
const LINK_PAGE_SIZE = 1000;

/**
 * Light list of every public recipe for crawlable internal links (recipe index
 * on /recipes, related recipes on detail pages). Returns null on any error so
 * callers render without links rather than a partial list.
 */
export async function fetchRecipeLinkCatalog() {
  if (!supabaseServer) return null;
  try {
    const rows = [];
    let total: number | null = null;
    for (let from = 0; ; from += LINK_PAGE_SIZE) {
      const { data, error, count } = await supabaseServer
        .from('recipes')
        .select(LINK_FIELDS, { count: 'exact' })
        .eq('is_public', true)
        .not('slug', 'is', null)
        .order('slug', { ascending: true })
        .range(from, from + LINK_PAGE_SIZE - 1);
      if (error || !data || count == null) return null;
      if (total !== null && count !== total) return null;
      total = count;
      rows.push(...data);
      if (rows.length === total) break;
      // A lower API row limit must not turn an incomplete list into the full index.
      if (data.length < LINK_PAGE_SIZE || rows.length > total) return null;
    }
    return rows;
  } catch {
    return null;
  }
}

/**
 * Curated indexable recipes for the SSR /recipes directory, excluding thin/un-deepened,
 * prepmeal-* / -xhs slugs, consolidation candidates, and stale source_fingerprint rows
 * without leaking source_data or fingerprints.
 */
export async function fetchCuratedRecipeIndexCatalog() {
  if (!supabaseServer) return null;
  const { isIndexableRecipeRow } = await import('@/lib/seoIndexing');
  const {
    CURATED_RECIPE_FINGERPRINT_FIELDS,
    filterVerifiedIndexableRecipes,
  } = await import('@/features/recipes/mappers/curatedRecipeIndexing.server');
  try {
    const candidates: CuratedRecipeCandidateRow[] = [];
    let total: number | null = null;
    let scanned = 0;
    for (let from = 0; ; from += LINK_PAGE_SIZE) {
      const { data, error, count } = await supabaseServer
        .from('recipes')
        .select(CURATED_RECIPE_FINGERPRINT_FIELDS, { count: 'exact' })
        .eq('is_public', true)
        .not('slug', 'is', null)
        .order('slug', { ascending: true })
        .range(from, from + LINK_PAGE_SIZE - 1);
      if (error || !data || count == null) return null;
      if (total !== null && count !== total) return null;
      total = count;
      const pageRows = data as unknown as CuratedRecipeCandidateRow[];
      scanned += pageRows.length;
      for (const row of pageRows) {
        if (isIndexableRecipeRow(row)) {
          candidates.push(row);
        }
      }
      if (scanned === total) break;
      if (pageRows.length < LINK_PAGE_SIZE || scanned > total) return null;
    }
    const verified = await filterVerifiedIndexableRecipes(supabaseServer, candidates);
    if (!verified) return null;
    return verified.map(row => ({
      id: row.id,
      slug: row.slug ?? null,
      name: row.name,
      meal_role: row.meal_role ?? null,
      is_complete_meal: Boolean(row.is_complete_meal),
    }));
  } catch {
    return null;
  }
}

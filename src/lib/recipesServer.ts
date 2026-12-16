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

const RECOMMENDED_CARD_FIELDS = `${CARD_FIELDS.trim()}, base_servings, meal_role, diet, source_data`;
const CURATED_GUIDE_FIELDS = `${HOME_FIELDS}, meal_role, source_data`;

function editorialReviewedOn(row: { source_data?: unknown }): string {
  const sd = row?.source_data;
  if (!sd || typeof sd !== 'object' || Array.isArray(sd)) return '';
  const eg = (sd as Record<string, unknown>).editorial_guidance;
  if (!eg || typeof eg !== 'object' || Array.isArray(eg)) return '';
  const rev = (eg as Record<string, unknown>).reviewed_on;
  return typeof rev === 'string' ? rev : '';
}

function compareNullableDateDesc(a: string | null | undefined, b: string | null | undefined): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  const ta = new Date(a).getTime();
  const tb = new Date(b).getTime();
  if (Number.isNaN(ta) && Number.isNaN(tb)) return 0;
  if (Number.isNaN(ta)) return 1;
  if (Number.isNaN(tb)) return -1;
  return tb - ta;
}

export function sortCuratedFirst<
  T extends { id: string; slug?: string | null; created_at?: string | null; source_data?: unknown },
>(rows: T[], verifiedIds: ReadonlySet<string>): T[] {
  return [...rows].sort((a, b) => {
    const aCurated = verifiedIds.has(String(a.id));
    const bCurated = verifiedIds.has(String(b.id));
    if (aCurated !== bCurated) return aCurated ? -1 : 1;
    if (aCurated && bCurated) {
      const revDiff = editorialReviewedOn(b).localeCompare(editorialReviewedOn(a));
      if (revDiff !== 0) return revDiff;
      const slugDiff = String(a.slug ?? '').localeCompare(String(b.slug ?? ''));
      if (slugDiff !== 0) return slugDiff;
      return String(b.id).localeCompare(String(a.id));
    }
    const dateDiff = compareNullableDateDesc(a.created_at, b.created_at);
    if (dateDiff !== 0) return dateDiff;
    return String(b.id).localeCompare(String(a.id));
  });
}

function stripCuratedVerificationFields<T extends Record<string, unknown>>(
  row: T,
  extraInternalKeys: ReadonlySet<string> = new Set(),
): Omit<T, 'source_data' | 'source_fingerprint'> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (key === 'source_data' || key === 'source_fingerprint' || extraInternalKeys.has(key)) continue;
    clean[key] = value;
  }
  return clean as Omit<T, 'source_data' | 'source_fingerprint'>;
}

/**
 * Fetches server-side /recipes initial cards ordered with verified curated recipes first,
 * falling back to remaining public recipes ordered by newest. Strips internal fields.
 */
export async function fetchRecommendedRecipesForServerWithTotal(limit = 24) {
  if (!supabaseServer) throw new Error('Recipe catalogue is not configured');
  const { filterVerifiedIndexableRecipes } = await import(
    '@/features/recipes/mappers/curatedRecipeIndexing.server'
  );
  const rows: Array<CuratedRecipeCandidateRow & { created_at?: string | null } & Record<string, unknown>> = [];
  let total: number | null = null;
  for (let from = 0; ; from += LINK_PAGE_SIZE) {
    const { data, error, count } = await supabaseServer
      .from('recipes')
      .select(RECOMMENDED_CARD_FIELDS, { count: 'exact' })
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + LINK_PAGE_SIZE - 1);
    if (error || !data || count == null) throw new Error('Unable to load recipe catalogue');
    if (total !== null && count !== total) throw new Error('Unable to load recipe catalogue');
    total = count;
    const pageRows = data as unknown as Array<
      CuratedRecipeCandidateRow & { created_at?: string | null } & Record<string, unknown>
    >;
    rows.push(...pageRows);
    if (rows.length === total) break;
    if (pageRows.length < LINK_PAGE_SIZE || rows.length > total) {
      throw new Error('Unable to load complete recipe catalogue');
    }
  }
  const verified = await filterVerifiedIndexableRecipes(supabaseServer, rows);
  if (!verified) throw new Error('Unable to verify curated recipe catalogue');
  const verifiedIds = new Set(verified.map(row => String(row.id)));
  const internalKeys = new Set(['base_servings', 'meal_role', 'diet']);
  const recipes = sortCuratedFirst(rows, verifiedIds)
    .slice(0, limit)
    .map(row => stripCuratedVerificationFields(row, internalKeys));
  return { recipes, total: total ?? 0 };
}

/**
 * Returns ONLY verified curated clean recipes for guide recommendation lists,
 * excluding prepmeal-*, -xhs, consolidation candidates, un-deepened, and stale-fingerprint rows.
 */
export async function fetchVerifiedCuratedGuideCatalog() {
  if (!supabaseServer) return null;
  const { filterVerifiedIndexableRecipes } = await import(
    '@/features/recipes/mappers/curatedRecipeIndexing.server'
  );
  try {
    const rows: Array<CuratedRecipeCandidateRow & Record<string, unknown>> = [];
    let total: number | null = null;
    for (let from = 0; ; from += LINK_PAGE_SIZE) {
      const { data, error, count } = await supabaseServer
        .from('recipes')
        .select(CURATED_GUIDE_FIELDS, { count: 'exact' })
        .eq('is_public', true)
        .not('slug', 'is', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, from + LINK_PAGE_SIZE - 1);
      if (error || !data || count == null) return null;
      if (total !== null && count !== total) return null;
      total = count;
      const pageRows = data as unknown as Array<CuratedRecipeCandidateRow & Record<string, unknown>>;
      rows.push(...pageRows);
      if (rows.length === total) break;
      if (pageRows.length < LINK_PAGE_SIZE || rows.length > total) return null;
    }
    const verified = await filterVerifiedIndexableRecipes(supabaseServer, rows);
    if (!verified) return null;
    const internalKeys = new Set(['meal_role']);
    return verified.map(row => stripCuratedVerificationFields(row, internalKeys));
  } catch {
    return null;
  }
}

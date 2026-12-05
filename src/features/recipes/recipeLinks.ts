// Crawlable internal links between recipe pages: the full recipe index on
// /recipes and the "配咩食" / "同類食譜" links on every recipe page.

export interface LinkRecipe {
  id?: string | number;
  pairing_suggestions?: string[];
  slug: string;
  name: string;
  meal_role?: string | null;
  is_complete_meal?: boolean | null;
  primary_protein?: string | null;
  cuisine?: string | null;
  method?: string | null;
  flavor?: string[] | null;
}

export interface RecipeLink { slug: string; name: string }

export interface RecipeIndexGroup { key: string; title: string; recipes: RecipeLink[] }

const INDEX_GROUPS: { key: string; title: string }[] = [
  { key: 'protein_main', title: '主菜' },
  { key: 'protein_side', title: '小菜' },
  { key: 'veg_side', title: '蔬菜' },
  { key: 'soup', title: '湯' },
  { key: 'complete_meal', title: '飯麵及一人完整餐' },
];

const roleOf = (r: LinkRecipe): string =>
  r.is_complete_meal ? 'complete_meal' : r.meal_role || 'other';

const toLink = (r: LinkRecipe): RecipeLink => ({ slug: r.slug, name: r.name });

const byName = (a: RecipeLink, b: RecipeLink) => a.name.localeCompare(b.name, 'zh-Hant-HK');

// A repeated catalogue row must not create duplicate anchors or recommendations.
function uniqueRecipes(catalogue: LinkRecipe[]): LinkRecipe[] {
  const seen = new Set<string>();
  return catalogue.filter(recipe => {
    if (!recipe.slug || !recipe.name || seen.has(recipe.slug)) return false;
    seen.add(recipe.slug);
    return true;
  });
}

/** Every public recipe, grouped by meal role and sorted by name. */
export function groupRecipeIndex(catalogue: LinkRecipe[]): RecipeIndexGroup[] {
  const usable = uniqueRecipes(catalogue);
  const groups = INDEX_GROUPS.map(g => ({
    ...g,
    recipes: usable.filter(r => roleOf(r) === g.key).map(toLink).sort(byName),
  }));
  const known = new Set(INDEX_GROUPS.map(g => g.key));
  const other = usable.filter(r => !known.has(roleOf(r))).map(toLink).sort(byName);
  if (other.length) groups.push({ key: 'other', title: '其他', recipes: other });
  return groups.filter(g => g.recipes.length > 0);
}

// Stable per-page order: the same recipe always shows the same links, but
// different recipes spread their links across the catalogue.
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(candidates: LinkRecipe[], seed: string, count: number): RecipeLink[] {
  return [...candidates]
    .sort((a, b) => hash(seed + a.slug) - hash(seed + b.slug) || a.slug.localeCompare(b.slug))
    .slice(0, count)
    .map(toLink);
}

// What usually completes a dinner with this kind of dish.
const PAIR_ROLES: Record<string, string[]> = {
  protein_main: ['veg_side', 'soup'],
  protein_side: ['veg_side', 'soup'],
  veg_side: ['protein_main', 'protein_side'],
  soup: ['protein_main', 'veg_side'],
  complete_meal: ['veg_side', 'soup'],
};

export type DinnerRole = 'protein_main' | 'protein_side' | 'veg_side' | 'soup' | 'complete_meal';
export interface DinnerDish extends RecipeLink { id?: string | number; role: DinnerRole; current: boolean }
export interface DinnerCombination { dishes: DinnerDish[]; staple: 'separate' | 'complete_meal' }
export interface RelatedRecipes { pairWith: RecipeLink[]; similar: RecipeLink[]; dinners?: DinnerCombination[]; sharedIngredients?: import('./sharedIngredientRecommendations').SharedIngredientRecommendation[] }

function complementScore(a: LinkRecipe, b: LinkRecipe): number {
  return (a.primary_protein && a.primary_protein !== 'vegetarian' && a.primary_protein === b.primary_protein ? -4 : 0)
    + (a.flavor?.includes('spicy') && b.flavor?.includes('spicy') ? -3 : 0)
    + (a.method && a.method === b.method ? -1 : 0)
    + (a.cuisine && a.cuisine === b.cuisine ? 1 : 0);
}


export function selectRelatedRecipes(current: LinkRecipe, catalogue: LinkRecipe[], count = 4): RelatedRecipes {
  count = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const others = uniqueRecipes(catalogue).filter(r => r.slug !== current.slug &&
    (current.id == null || r.id == null || String(r.id) !== String(current.id)));
  const role = roleOf(current);
  const pairRoles = PAIR_ROLES[role] || [];
  // Rank complementary categories separately, then alternate them so a large
  // vegetable catalogue cannot crowd out every soup (or vice versa).
  const score = (candidate: LinkRecipe) => complementScore(current, candidate);
  const pools = pairRoles.map(pairRole => others.filter(r => roleOf(r) === pairRole)
    .sort((a, b) => score(b) - score(a) || hash(`${current.slug}:pair:${a.slug}`) - hash(`${current.slug}:pair:${b.slug}`) || a.slug.localeCompare(b.slug)));
  const pairWith: RecipeLink[] = [];
  for (let i = 0; pairWith.length < count && pools.some(pool => i < pool.length); i++) {
    for (const pool of pools) {
      if (pool[i] && pairWith.length < count) pairWith.push(toLink(pool[i]));
    }
  }

  const used = new Set(pairWith.map(r => r.slug));
  const sameRole = others.filter(r => !used.has(r.slug) && roleOf(r) === role);
  const sameProtein = sameRole.filter(r => current.primary_protein && r.primary_protein === current.primary_protein);
  const sameCuisine = sameRole.filter(r => current.cuisine && r.cuisine === current.cuisine && !sameProtein.includes(r));
  const similar = pick(sameProtein, `${current.slug}:protein`, count);
  if (similar.length < count) {
    similar.push(...pick(sameCuisine, `${current.slug}:cuisine`, count - similar.length));
  }
  if (similar.length < count) {
    const selected = new Set(similar.map(r => r.slug));
    similar.push(...pick(sameRole.filter(r => !selected.has(r.slug)), `${current.slug}:role`, count - similar.length));
  }
  return { pairWith, similar };
}

/** Required roles are deliberately strict. A protein side or soup cannot replace a main. */
const DINNER_ROLES: Record<DinnerRole, { required: DinnerRole[]; optional?: DinnerRole }> = {
  protein_main: { required: ['veg_side'], optional: 'soup' },
  protein_side: { required: ['protein_main', 'veg_side'] },
  veg_side: { required: ['protein_main'], optional: 'soup' },
  soup: { required: ['protein_main', 'veg_side'] },
  complete_meal: { required: ['veg_side'], optional: 'soup' },
};

const DINNER_ORDER: DinnerRole[] = ['complete_meal', 'protein_main', 'protein_side', 'veg_side', 'soup'];
const sameRecipe = (a: LinkRecipe, b: LinkRecipe) => a.slug === b.slug ||
  (a.id != null && b.id != null && String(a.id) === String(b.id));

/** Build up to two distinct dinners, each containing the current recipe.
 * Rank entire combinations (not independent links) on the existing flavor,
 * method, protein and cuisine heuristic. Bound candidate pools for SSR.
 * Missing required roles yield no complete dinner rather than a misleading one.
 */
export function selectDinnerCombinations(current: LinkRecipe, catalogue: LinkRecipe[]): DinnerCombination[] {
  if (!current.slug || !current.name) return [];
  const role = roleOf(current) as DinnerRole;
  if (!Object.prototype.hasOwnProperty.call(DINNER_ROLES, role)) return [];
  const layout = DINNER_ROLES[role];
  // The normalized detail currently omits flavor. Enrich only from the same
  // public catalogue record, never from a similarly named dish.
  const catalogueCurrent = catalogue.find(row => row.slug === current.slug &&
    (current.id == null || row.id == null || String(row.id) === String(current.id)));
  const anchor = { ...current, flavor: current.flavor ?? catalogueCurrent?.flavor };
  const others = uniqueRecipes(catalogue).filter(row => !sameRecipe(row, anchor));
  const selected: LinkRecipe[] = [];
  const dinners: DinnerCombination[] = [];
  for (let option = 0; option < 2; option++) {
    const pool = (r: DinnerRole) => others.filter(row => roleOf(row) === r &&
      !selected.some(previous => sameRecipe(previous, row)))
      .sort((a, b) => complementScore(anchor, b) - complementScore(anchor, a)
        || hash(anchor.slug + ':' + a.slug) - hash(anchor.slug + ':' + b.slug)
        || a.slug.localeCompare(b.slug)).slice(0, 12);
    const pools = layout.required.map(pool);
    if (pools.some(rows => !rows.length)) break;
    const optional = layout.optional ? pool(layout.optional) : [];
    if (optional.length) pools.push(optional);
    let best: LinkRecipe[] | null = null;
    let bestScore = -Infinity;
    let bestKey = '';
    const visit = (chosen: LinkRecipe[], level: number) => {
      if (level < pools.length) {
        for (const candidate of pools[level]) {
          if (!chosen.some(row => sameRecipe(row, candidate))) visit([...chosen, candidate], level + 1);
        }
        return;
      }
      const all = [anchor, ...chosen];
      let score = 0;
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) score += complementScore(all[i], all[j]);
      }
      const key = chosen.map(r => r.slug).join(':');
      if (score > bestScore || (score === bestScore && (hash(anchor.slug + ':' + key) < hash(anchor.slug + ':' + bestKey)
        || (hash(anchor.slug + ':' + key) === hash(anchor.slug + ':' + bestKey) && key < bestKey)))) {
        best = chosen;
        bestScore = score;
        bestKey = key;
      }
    };
    visit([], 0);
    // Optional soup cannot make a viable required combination fail merely due
    // to duplicated catalogue IDs. Retry required slots alone if necessary.
    if (!best && optional.length) { pools.pop(); visit([], 0); }
    if (!best) break;
    const companions: LinkRecipe[] = best;
    selected.push(...companions);
    const dishes = [anchor, ...companions].map(row => ({
      ...toLink(row), ...(row.id == null ? {} : { id: row.id }),
      role: roleOf(row) as DinnerRole, current: sameRecipe(row, anchor),
    })).sort((a, b) => DINNER_ORDER.indexOf(a.role) - DINNER_ORDER.indexOf(b.role));
    dinners.push({ dishes, staple: role === 'complete_meal' ? 'complete_meal' : 'separate' });
  }
  return dinners;
}

export function selectRecipeDetailRecommendations(current: LinkRecipe, catalogue: LinkRecipe[]): RelatedRecipes {
  return { ...selectRelatedRecipes(current, catalogue), dinners: selectDinnerCombinations(current, catalogue) };
}

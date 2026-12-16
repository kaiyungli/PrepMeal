import { RECIPE_FILTER_GROUPS } from '@/constants/filterGroups';

export type RecipeFilterKey =
  | 'cuisine'
  | 'dish_type'
  | 'protein'
  | 'method'
  | 'speed'
  | 'difficulty'
  | 'diet'
  | 'flavor';

export type RecipeFiltersState = Record<RecipeFilterKey, string[]>;

export interface RecipesUrlState {
  searchQuery: string;
  sortBy: string;
  filters: RecipeFiltersState;
}

const VALID_SORT_VALUES = new Set([
  'recommended',
  'newest',
  'oldest',
  'popular',
  'time_short',
  'calories_low',
  'protein_high',
]);

const GROUP_DEFS: Array<{ key: RecipeFilterKey; allowed: Set<string>; order: Map<string, number> }> =
  RECIPE_FILTER_GROUPS.map(group => {
    const values = group.options.map(option => option.value);
    return {
      key: group.key as RecipeFilterKey,
      allowed: new Set(values),
      order: new Map(values.map((value, index) => [value, index])),
    };
  });

export function createEmptyRecipeFilters(): RecipeFiltersState {
  return {
    cuisine: [],
    dish_type: [],
    protein: [],
    method: [],
    speed: [],
    difficulty: [],
    diet: [],
    flavor: [],
  };
}

function readSingleQueryParam(query: Record<string, string | string[] | undefined>, key: string): string {
  if (!Object.prototype.hasOwnProperty.call(query, key)) return '';
  const raw = query[key];
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw)) {
    const first = raw.find((item): item is string => typeof item === 'string');
    return first ?? '';
  }
  return '';
}

function normalizeFilterValues(
  raw: string | string[] | undefined,
  allowed: Set<string>,
  order: Map<string, number>
): string[] {
  if (!raw) return [];
  const items = (Array.isArray(raw) ? raw : [raw])
    .flatMap(entry => (typeof entry === 'string' ? entry.split(',') : []))
    .map(value => value.trim())
    .filter(value => value.length > 0 && allowed.has(value));

  return Array.from(new Set(items)).sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
}

export function parseRecipesQuery(
  query: Record<string, string | string[] | undefined> | null | undefined
): RecipesUrlState {
  const filters = createEmptyRecipeFilters();
  if (!query || typeof query !== 'object') {
    return { searchQuery: '', sortBy: 'recommended', filters };
  }

  const searchQuery = readSingleQueryParam(query, 'q');
  const rawSort = readSingleQueryParam(query, 'sort').trim();
  const sortBy = VALID_SORT_VALUES.has(rawSort) ? rawSort : 'recommended';

  for (const group of GROUP_DEFS) {
    if (Object.prototype.hasOwnProperty.call(query, group.key)) {
      filters[group.key] = normalizeFilterValues(query[group.key], group.allowed, group.order);
    }
  }

  return { searchQuery, sortBy, filters };
}

export function serializeRecipesQuery(state: {
  searchQuery: string;
  sortBy: string;
  filters: Partial<Record<RecipeFilterKey, string[]>> | Record<string, string[] | undefined>;
}): Record<string, string> {
  const query: Record<string, string> = {};
  const trimmedSearch = typeof state.searchQuery === 'string' ? state.searchQuery.trim() : '';
  if (trimmedSearch) {
    query.q = trimmedSearch;
  }

  const sortBy = typeof state.sortBy === 'string' ? state.sortBy.trim() : 'recommended';
  if (VALID_SORT_VALUES.has(sortBy) && sortBy !== 'recommended') {
    query.sort = sortBy;
  }

  const inputFilters = state.filters || {};
  for (const group of GROUP_DEFS) {
    const rawValues = Object.prototype.hasOwnProperty.call(inputFilters, group.key) ? inputFilters[group.key] : undefined;
    const normalized = normalizeFilterValues(rawValues, group.allowed, group.order);
    if (normalized.length > 0) {
      query[group.key] = normalized.join(',');
    }
  }

  return query;
}

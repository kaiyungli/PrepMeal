// Verified retired public slugs from PR #137 against current public catalogue 2026-12-05.
// Separate from the 100 database rename mappings: no migration or static redirect.
export const LEGACY_RECIPE_REDIRECTS: Readonly<Record<string, string>> = {
  'corn-egg-drop-soup': 'corn-egg-drop-soup-xhs',
  'seaweed-egg-drop-soup': 'seaweed-egg-drop-soup-xhs',
  'curry-beef-rice': 'curry-beef-brisket-rice',
  'tomato-pork-rice': 'tomato-pork-chop-rice',
  'creamy-seafood-rice': 'white-sauce-seafood-rice',
  'stir-fried-choi-sum': 'stir-fried-choy-sum',
  'oyster-sauce-broccoli': 'oyster-broccoli',
  'wood-ear-salad': 'cold-black-fungus-xhs',
  'cucumber-glass-noodle-salad': 'cucumber-vermicelli-salad',
  'pan-seared-salmon': 'pan-fried-salmon',
  'dry-fried-beef-hor-fun': 'beef-chow-fun',
};

export function retiredRecipeTarget(slug: string): string {
  return Object.hasOwn(LEGACY_RECIPE_REDIRECTS, slug) ? LEGACY_RECIPE_REDIRECTS[slug] : slug;
}

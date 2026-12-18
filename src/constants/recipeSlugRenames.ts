// Readable URLs for recipes that were published under internal batch names.
// Used only to redirect old links: a recipe page requested by an old slug that
// no longer exists answers with a permanent redirect to the new slug. Until the
// database rename is applied, old slugs still resolve directly.
export const BATCH_SLUG_RENAMES: Readonly<Record<string, string>> = {
  'prepmeal-25-01-nikujaga': 'nikujaga',
  'prepmeal-25-02-soboro-don': 'soboro-don',
  'prepmeal-25-03-chicken-nanban': 'chicken-nanban',
  'prepmeal-25-04-kinpira-gobo': 'kinpira-gobo',
  'prepmeal-25-05-tamagoyaki': 'tamagoyaki',
  'prepmeal-25-06-bibimbap': 'bibimbap',
  'prepmeal-25-07-japchae': 'japchae',
  'prepmeal-25-08-gochujang-pork': 'gochujang-pork',
  'prepmeal-25-09-gamja-jorim': 'gamja-jorim',
  'prepmeal-25-10-haemul-pajeon': 'haemul-pajeon',
  'prepmeal-25-11-kimchi-pancake': 'kimchi-pancake',
  'prepmeal-25-12-tom-kha-gai': 'tom-kha-gai',
  'prepmeal-25-13-larb': 'larb',
  'prepmeal-25-14-som-tam': 'som-tam',
  'prepmeal-25-15-chicken-satay': 'chicken-satay',
  'prepmeal-25-16-chickpea-salad': 'chickpea-salad',
  'prepmeal-25-17-okonomiyaki': 'okonomiyaki',
  'prepmeal-25-18-lemongrass-pork': 'lemongrass-pork',
  'prepmeal-25-19-yum-woon-sen': 'yum-woon-sen',
  'prepmeal-25-20-spicy-squid': 'spicy-squid',
  'prepmeal-25-21-miso-butter-mushrooms': 'miso-butter-mushrooms',
  'prepmeal-25-22-chicken-adobo': 'chicken-adobo',
  'prepmeal-25-23-zaru-soba': 'zaru-soba',
  'prepmeal-25-24-chicken-fajitas': 'chicken-fajitas',
  'prepmeal-25-25-spinach-chickpeas': 'spinach-chickpeas',
  'prepmeal-batch2-01': 'singapore-pepper-bak-kut-teh',
  'prepmeal-batch2-02': 'japanese-ginger-pork',
  'prepmeal-batch2-03': 'rice-cooker-hainan-chicken-rice',
  'prepmeal-batch2-04': 'sukiyaki-beef-rice-bowl',
  'prepmeal-batch2-05': 'taiwanese-three-cup-chicken',
  'prepmeal-batch2-06': 'spanish-potato-onion-omelette',
  'prepmeal-batch2-07': 'white-wine-mussels',
  'prepmeal-batch2-08': 'honey-mustard-chicken-tenders',
  'prepmeal-batch2-09': 'penne-arrabbiata',
  'prepmeal-batch2-10': 'vietnamese-caramel-braised-fish',
  'prepmeal-batch2-11': 'celery-cashew-shrimp',
  'prepmeal-batch2-12': 'japanese-sesame-spinach',
  'prepmeal-batch2-13': 'lemon-garlic-tuna-pasta',
  'prepmeal-batch2-14': 'napa-cabbage-pork-mille-feuille-hotpot',
  'prepmeal-batch2-15': 'korean-bean-sprout-salad',
  'prepmeal-batch2-16': 'enoki-beef-rolls',
  'prepmeal-batch2-17': 'west-lake-beef-tofu-soup',
  'prepmeal-batch2-18': 'miso-dengaku-eggplant',
  'prepmeal-batch2-19': 'quick-minestrone-pasta-soup',
  'prepmeal-batch2-20': 'swiss-sauce-chicken-wings',
  'prepmeal-batch2-21': 'japanese-curry-pork-udon',
  'prepmeal-batch2-22': 'garlic-vermicelli-steamed-scallops',
  'prepmeal-batch2-23': 'german-bacon-potato-salad',
  'prepmeal-batch2-24': 'char-siu-scrambled-eggs',
  'prepmeal-batch2-25': 'corn-egg-pancake',
  'prepmeal-batch3-01': 'japanese-salmon-fried-rice',
  'prepmeal-batch3-02': 'coconut-curry-shrimp',
  'prepmeal-batch3-03': 'korean-garlic-sesame-zucchini',
  'prepmeal-batch3-04': 'one-pan-beef-broccoli-noodles',
  'prepmeal-batch3-05': 'bacon-corn-potato-chowder',
  'prepmeal-batch3-06': 'butter-mushroom-salmon-foil',
  'prepmeal-batch3-07': 'lemon-cheese-broccoli-pasta',
  'prepmeal-batch3-08': 'honey-garlic-pork-chop',
  'prepmeal-batch3-09': 'garlic-butter-mushroom-snow-peas',
  'prepmeal-batch3-10': 'hk-ketchup-shrimp',
  'prepmeal-batch3-11': 'greek-lemon-chicken-potatoes',
  'prepmeal-batch3-12': 'luffa-scrambled-eggs',
  'prepmeal-batch3-13': 'kimchi-leek-pork-stir-fry',
  'prepmeal-batch3-14': 'hk-ham-macaroni-soup',
  'prepmeal-batch3-15': 'shacha-beef-choy-sum',
  'prepmeal-batch3-16': 'ginger-scallion-steamed-tofu',
  'prepmeal-batch3-17': 'tuna-corn-butter-rice',
  'prepmeal-batch3-18': 'ginger-scallion-chicken',
  'prepmeal-batch3-19': 'korean-tuna-rice-balls',
  'prepmeal-batch3-20': 'tomato-cauliflower',
  'prepmeal-batch3-21': 'oyster-sauce-pork-pepper-bean-sprouts',
  'prepmeal-batch3-22': 'luncheon-meat-potato-hash',
  'prepmeal-batch3-23': 'pork-bean-sprout-egg-foo-young',
  'prepmeal-batch3-24': 'tomato-potato-carrot-pork-soup',
  'prepmeal-batch3-25': 'japanese-simmered-pumpkin',
  'prepmeal-batch4-01': 'amaranth-with-salted-and-century-egg',
  'prepmeal-batch4-02': 'oven-salt-grilled-mackerel',
  'prepmeal-batch4-03': 'oyster-sauce-cabbage-mushroom-tofu',
  'prepmeal-batch4-04': 'black-bean-bitter-melon-pork-ribs',
  'prepmeal-batch4-05': 'garlic-fish-paste-steamed-luffa',
  'prepmeal-batch4-06': 'korean-pork-tofu-patties',
  'prepmeal-batch4-07': 'napa-vermicelli-fish-cake',
  'prepmeal-batch4-08': 'tomato-beef-stir-fry',
  'prepmeal-batch4-09': 'garlic-sauce-sliced-pork',
  'prepmeal-batch4-10': 'one-pot-tomato-tuna-pasta',
  'prepmeal-batch4-11': 'japanese-braised-chicken-daikon',
  'prepmeal-batch4-12': 'mushroom-pork-braised-winter-melon',
  'prepmeal-batch4-13': 'celery-pepper-squid',
  'prepmeal-batch4-14': 'sesame-green-beans',
  'prepmeal-batch4-15': 'black-bean-chicken-peppers',
  'prepmeal-batch4-16': 'creamy-mushroom-pork-chop',
  'prepmeal-batch4-17': 'black-pepper-beef-udon',
  'prepmeal-batch4-18': 'zha-cai-steamed-pork',
  'prepmeal-batch4-19': 'thai-garlic-fish-sauce-cabbage',
  'prepmeal-batch4-20': 'japanese-pork-cucumber-pepper-stir-fry',
  'prepmeal-batch4-21': 'chicken-strips-bean-sprouts',
  'prepmeal-batch4-22': 'pumpkin-mushroom-chicken-rice',
  'prepmeal-batch4-23': 'seafood-yakisoba',
  'prepmeal-batch4-24': 'japanese-lettuce-pork-rolls',
  'prepmeal-batch4-25': 'garlic-pumpkin-shrimp',
};

export const XHS_SLUG_RENAMES: Readonly<Record<string, string>> = {
  'black-pepper-beef-xhs': 'black-pepper-beef',
  'cold-black-fungus-xhs': 'cold-black-fungus',
  'cold-okra-xhs': 'cold-okra',
  'cold-seaweed-xhs': 'cold-seaweed',
  'cold-tomato-xhs': 'cold-tomato',
  'corn-egg-drop-soup-xhs': 'corn-egg-drop-soup',
  'fuzzy-melon-salted-egg-soup-xhs': 'fuzzy-melon-salted-egg-soup',
  'garlic-chicken-xhs': 'garlic-chicken',
  'garlic-enoki-xhs': 'garlic-enoki',
  'garlic-napa-xhs': 'garlic-napa',
  'garlic-pea-shoots-xhs': 'garlic-pea-shoots',
  'garlic-shrimp-xhs': 'garlic-shrimp',
  'kelp-tofu-soup-xhs': 'kelp-tofu-soup',
  'kimchi-tofu-soup-xhs': 'kimchi-tofu-soup',
  'miso-tofu-soup-xhs': 'miso-tofu-soup',
  'oyster-lettuce-xhs': 'oyster-lettuce',
  'pan-fried-chicken-breast-xhs': 'pan-fried-chicken-breast',
  'pan-fried-king-oyster-xhs': 'pan-fried-king-oyster',
  'scallion-omelette-xhs': 'scallion-omelette',
  'seaweed-egg-drop-soup-xhs': 'seaweed-egg-drop-soup',
  'spinach-tofu-soup-xhs': 'spinach-tofu-soup',
  'stir-fried-gai-lan-xhs': 'stir-fried-gai-lan',
  'teriyaki-chicken-cubes-xhs': 'teriyaki-chicken-cubes',
  'tomato-egg-soup-xhs': 'tomato-egg-soup',
  'tomato-fish-fillet-soup-xhs': 'tomato-fish-fillet-soup',
  'vinegar-potato-xhs': 'vinegar-potato',
  'white-radish-beef-soup-xhs': 'white-radish-beef-soup',
  'winter-melon-dried-shrimp-soup-xhs': 'winter-melon-dried-shrimp-soup',
};

export const RECIPE_SLUG_RENAMES: Readonly<Record<string, string>> = {
  ...BATCH_SLUG_RENAMES,
  ...XHS_SLUG_RENAMES,
};

const LEGACY_RECIPE_SLUGS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(RECIPE_SLUG_RENAMES).map(([oldSlug, newSlug]) => [newSlug, oldSlug]),
);

/** Canonical identity for fixed editorial lookups; never rewrites a database row. */
export function canonicalRecipeSlug(slug: string): string {
  return Object.hasOwn(RECIPE_SLUG_RENAMES, slug) ? RECIPE_SLUG_RENAMES[slug] : slug;
}

// These retired URLs are route-only redirects, not database slug aliases.
const RETIRED_RECIPE_REDIRECTS: Readonly<Record<string, string>> = {
  'curry-beef-rice': 'curry-beef-brisket-rice',
  'tomato-pork-rice': 'tomato-pork-chop-rice',
  'creamy-seafood-rice': 'white-sauce-seafood-rice',
  'stir-fried-choi-sum': 'stir-fried-choy-sum',
  'oyster-sauce-broccoli': 'oyster-broccoli',
  'wood-ear-salad': 'cold-black-fungus',
  'cucumber-glass-noodle-salad': 'cucumber-vermicelli-salad',
  'pan-seared-salmon': 'pan-fried-salmon',
  'dry-fried-beef-hor-fun': 'beef-chow-fun',
};

export function recipeRedirectTarget(slug: string): string {
  return Object.hasOwn(RETIRED_RECIPE_REDIRECTS, slug) ? RETIRED_RECIPE_REDIRECTS[slug] : canonicalRecipeSlug(slug);
}

/** Requested spelling first, then its alternate, before and after the rename. */
export function slugAliases(slug: string): string[] {
  const renamed = canonicalRecipeSlug(slug);
  if (renamed !== slug) return [slug, renamed];
  return Object.hasOwn(LEGACY_RECIPE_SLUGS, slug) ? [slug, LEGACY_RECIPE_SLUGS[slug]] : [slug];
}

/** Resolve a reviewed key to the current public catalogue's spelling. */
export function findRecipeBySlug<T extends { slug: string }>(slug: string, catalogue: T[]): T | undefined {
  for (const alias of slugAliases(slug)) {
    const recipe = catalogue.find(row => row.slug === alias);
    if (recipe) return recipe;
  }
  return undefined;
}

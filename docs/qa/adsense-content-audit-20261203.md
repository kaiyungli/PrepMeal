# AdSense content audit — 2026-12-03 (read only)

Base main: `a6cfa877905b5e88660dd73a8094cd442bb825e4`. User's AdSense screenshot reports low-value content; Google's trigger and reviewed URLs remain unknown. This audit does not assert eligibility or approval.

## Live public catalogue

Read only SELECTs against PrepMeal Supabase, 303 public recipe rows, with the existing recipe snapshot field mapping from `docs/qa/editorial-guidance-20261113/catalogue-query.sql`. No DB writes. For each row, reconstructed the ordered JSON input of `editorialRecipeFingerprint` in `src/features/recipes/mappers/recipeEditorialGuidance.ts` and compared its SHA-256 against the stored editorial fingerprint. Recipe IDs, names, method, serving basis, meal role, complete-meal status, primary protein, sorted diet, ingredient IDs/names/quantities/units/notes/optional flags sorted by the mapper's serialized ordering, and step text in step order were included. Also checked cooking tips and pairing arrays against mapper size/type constraints. All 303 rows had valid version-1 metadata and matching fingerprints. This is catalogue-data verification, not a live RPC/SSR verification of all pages or kitchen testing.

| Result | Count |
|---|---:|
| Public recipes | 303 |
| Correct editorial fingerprints and text array shape | 303 |
| HTTP(S)-prefixed source URLs in either supported field | 114 |
| Nonempty source website/publisher (same fallback logic) | 118 |
| Nonempty source author | 58 |
| Nonempty adaptation note | 120 |
| No URL, website, author or adaptation note | 183 |

The source URL presence check does not verify URLs are reachable or rights to use the source. Missing attribution does not establish a recipe was copied, but prevents verifying its provenance from these fields. Follow up by reviewing actual editorial evidence; do not create invented sources or claim kitchen testing. The November editorial records are marked desk review, not test cooked. No database repair required for fingerprint validity.

### Public recipes without any attribution fields (183)

- baked-chicken-rice
- baked-layered-eggplant-with-vegetables
- baked-pork-chop-rice
- basil-tomato-chicken-risotto
- beef-chow-fun
- beef-onion-stir-fry
- beef-with-scrambled-egg
- bitter-melon-beef
- bitter-melon-omelette
- black-bean-clams
- black-bean-steamed-fish-fillet
- black-bean-steamed-pork-ribs
- black-pepper-beef-with-mashed-potatoes
- black-pepper-beef-xhs
- borscht-style-beef-vegetable-soup
- braised-eggplant
- broccoli-shrimp-steamed-egg
- butter-mushroom-pasta
- butter-shrimp
- carbonara-pasta
- celery-lily-stir-fry
- cheesy-meat-sauce-eggplant-bake
- chicken-congee
- chicken-rice-plate
- chicken-salad
- chicken-tofu-egg-pancake
- cold-black-fungus-xhs
- cold-cucumber-salad
- cold-okra-xhs
- cold-seaweed-xhs
- cold-tomato-xhs
- cold-tossed-baby-napa-cabbage
- corn-egg-drop-soup-xhs
- corn-fish-fillet-sauce
- corn-fish-rice
- corn-minced-pork
- crab-stick-egg-tofu
- cream-chicken-pasta
- cream-of-mushroom-soup
- creamy-mushroom-chicken-pasta
- creamy-mushroom-pasta
- creamy-spinach-mushroom-chicken-rice
- crispy-potato-pancake
- cucumber-scrambled-egg
- cucumber-vermicelli-salad
- curry-beef-brisket-rice
- curry-chicken
- dace-lettuce-stir-fry
- dried-shrimp-vermicelli-napa
- dry-fried-green-beans
- egg-fried-rice
- enoki-tofu-pot
- fermented-beancurd-water-spinach
- french-toast-scrambled-egg
- fuzzy-melon-pork-soup
- fuzzy-melon-salted-egg-soup-xhs
- garlic-beef-cubes
- garlic-beef-cubes-slices
- garlic-broccoli
- garlic-butter-shrimp-pasta
- garlic-chicken-pasta
- garlic-chicken-wings
- garlic-chicken-with-vegetables
- garlic-chicken-xhs
- garlic-eggplant
- garlic-enoki-xhs
- garlic-lettuce
- garlic-napa-xhs
- garlic-pea-shoots-xhs
- garlic-pork-cubes
- garlic-romaine-lettuce
- garlic-shrimp-xhs
- garlic-spinach
- garlic-steamed-shrimp
- garlic-water-spinach
- green-pepper-beef
- green-pepper-scrambled-egg
- herb-baked-salmon-with-potatoes
- herb-pan-fried-cod
- honey-chicken-wings
- japanese-curry-vegetable-rice
- kelp-tofu-soup-xhs
- kimchi-egg-tofu
- kimchi-fried-rice
- kimchi-tofu-soup-xhs
- korean-spicy-chicken
- kung-pao-chicken
- lemon-butter-fish-fillet
- lemon-spicy-pan-fried-chicken
- long-bean-scrambled-egg
- luncheon-meat-egg-instant-noodles
- luncheon-meat-scrambled-egg
- mapo-tofu
- minced-pork-potato
- minced-pork-steamed-egg
- minced-pork-tofu
- minced-pork-vermicelli-pot
- minced-pork-with-green-beans
- miso-baked-fish-fillet
- miso-salmon
- miso-tofu-soup-xhs
- mushroom-in-oyster-sauce
- omelette
- onion-chicken-steak-stir-fry
- onion-pork-chop
- onion-scrambled-egg
- oyakodon
- oyster-broccoli
- oyster-lettuce-xhs
- pan-fried-chicken-breast-xhs
- pan-fried-king-oyster-xhs
- pan-fried-salmon
- pan-fried-scallops
- pan-fried-sea-bream-fillet
- pan-seared-pork-chop-with-apple-onion-sauce
- peking-pork-ribs
- pesto-vegetable-pasta
- poached-baby-napa
- poached-shrimp
- poached-spinach-broth
- pork-cabbage-stir-fry
- potato-braised-chicken-wings
- preserved-radish-omelette
- pumpkin-soup
- salt-pepper-tofu
- salted-fish-steamed-pork-patty
- scallion-omelette-xhs
- seaweed-egg-drop-soup-xhs
- sesame-oil-mushroom-chicken-rice
- shanghai-stir-fried-rice-cakes
- shredded-chicken-rice-vermicelli
- shrimp-egg-tofu-pot
- shrimp-scrambled-eggs
- shrimp-tofu-steamed-egg
- singapore-fried-rice-vermicelli
- soy-sauce-fried-noodles
- soybean-sprout-stir-fry
- spinach-tofu-soup-xhs
- steamed-egg
- steamed-fish
- steamed-garlic-pumpkin
- steamed-pork-patty
- steamed-pork-patty-with-preserved-mustard
- stir-fried-bok-choy
- stir-fried-cabbage
- stir-fried-choy-sum
- stir-fried-gai-lan-xhs
- stir-fried-zucchini
- sweet-and-sour-pork
- sweet-and-sour-spare-ribs
- teriyaki-chicken-cubes-xhs
- teriyaki-chicken-thigh
- teriyaki-salmon
- teriyaki-tofu-don
- thai-basil-minced-pork-rice
- thai-chicken-vermicelli
- thai-green-curry-chicken
- thai-lime-steamed-fish
- thai-pad-see-ew-chicken
- thai-pan-fried-fish
- thai-pineapple-fried-rice
- thai-red-curry-chicken
- tofu-egg-pancake
- tomato-beef-bolognese-pasta
- tomato-braised-fish-fillet
- tomato-egg-soup-xhs
- tomato-egg-tofu-pot
- tomato-fish-fillet-soup-xhs
- tomato-pork-chop-rice
- tomato-potato-fish-soup
- tomato-potato-minced-pork
- tomato-scrambled-egg
- tomato-tofu
- tomato-tofu-rice
- tuna-corn-baked-potato
- tuna-tofu-egg-pancake
- vegetable-egg-fried-rice
- vegetable-udon
- vinegar-potato-xhs
- white-radish-beef-soup-xhs
- white-sauce-seafood-rice
- winter-melon-dried-shrimp-soup-xhs
- yangzhou-fried-rice

### UI changes proposed

- Public planner example remains available while authentication is unresolved, below existing workspace when ready. Arithmetic is explicitly illustrative; complete calculated real meal plan linked. No client draft/auth logic changed.
- Standalone detail already renders dynamic pairings as links in its pairing section: suppress their duplicate list in related-recipes, retain similar recipes and generator navigation. Existing shared component default behavior preserved.
- Label storage guidance general rather than recipe-specific. Keep unmodified hot/cold tips in native details and retain visible source link. No new safety rules or promises.

## Verification boundary

This audit is independent of the AdSense submission. No Google Search Console data, approval decision, production release or complete browser validation is claimed.

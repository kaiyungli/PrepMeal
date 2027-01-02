import { containsForbiddenAnimalProtein, type IngredientInput } from './ingredientDietRules';

type Ingredient = IngredientInput & { shopping_category?: string | null };

export function excludeOptionalIngredient(ingredient: Ingredient, vegetarian: boolean, excludeBeef: boolean) {
  const name = ingredient.name ?? '';
  const slug = ingredient.slug ?? '';
  if (excludeBeef && (/牛肉|牛腩|牛柳|牛扒|牛排|和牛|牛腱|牛骨|牛肋|\bbeef\b/i.test(name)
    || /(^|-)beef(-|$)/i.test(slug))) return true;
  return vegetarian && (
    ingredient.shopping_category === 'meat_seafood' ||
    containsForbiddenAnimalProtein({ ingredients: [ingredient] }) ||
    /雞肉|雞湯|雞粉|豬肉|牛肉|蝦|鰻魚|吞拿魚/.test(name)
  );
}

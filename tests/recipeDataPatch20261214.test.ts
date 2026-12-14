import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { METHOD_MAP } from '@/constants/taxonomy';
import {
  editorialRecipeFingerprint,
  recipeEditorialGuidance,
} from '@/features/recipes/mappers/recipeEditorialGuidance';
import type {
  RecipeDetailRow,
  RecipeIngredient,
  RecipeStep,
} from '@/features/recipes/services/getRecipeDetail';

interface PatchStepChange {
  step_no: number;
  old: string;
  text: string;
}

interface PatchIngredientRef {
  id: string;
  name: string;
}

interface PatchEntry {
  id: string;
  slug: string;
  canonical_slug: string | null;
  name: string;
  old_method: string;
  new_method: string;
  step_changes: PatchStepChange[];
  required_ingredients: PatchIngredientRef[];
  old_fingerprint: string;
  new_fingerprint: string;
}

interface SnapshotIngredient {
  id: string;
  name: string;
  note: string | null;
  unit: string;
  optional: boolean;
  quantity: number;
}

interface SnapshotStep {
  step_no: number;
  text: string;
}

interface SnapshotRecipe {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  method: string;
  meal_role: string | null;
  is_complete_meal: boolean;
  primary_protein: string | null;
  base_servings: number;
  total_time_minutes: number | null;
  diet: string[];
  steps: SnapshotStep[];
  ingredients: SnapshotIngredient[];
}

interface PayloadEntry {
  id: string;
  slug: string;
  name: string;
  guidance: {
    version: number;
    reviewed_on: string;
    review_method: string;
    source_fingerprint: string;
    cooking_tips: string[];
    pairing_suggestions: string[];
    references: Array<{ title: string; url: string }>;
  };
  recipe_updates?: {
    method?: string;
    description?: string;
  };
  changed_steps?: Array<{
    step_no: number;
    old: string;
    text: string;
  }>;
  ingredient_changes?: Array<{
    old: SnapshotIngredient | null;
    new: SnapshotIngredient | null;
  }>;
}

interface PreflightRow {
  id: string;
  slug: string;
  name: string;
  method: string;
  is_public: boolean;
  editorial_fingerprint: string | null;
  steps: Array<{ step_no: number; text: string }> | null;
  ingredients: Array<{
    id: string;
    name: string;
    quantity: number;
    unit: string | null;
    is_optional: boolean;
    prep_note: string | null;
  }> | null;
}

const PATCH_DIR = resolve(process.cwd(), 'docs/qa/recipe-method-and-ingredients-20261214');
const EDITORIAL_DIR = resolve(process.cwd(), 'docs/qa/editorial-guidance-20261113');

const patchEntries = JSON.parse(readFileSync(resolve(PATCH_DIR, 'patch.json'), 'utf8')) as PatchEntry[];
const preflightSql = readFileSync(resolve(PATCH_DIR, 'preflight-query.sql'), 'utf8');
const applySql = readFileSync(resolve(PATCH_DIR, 'apply.sql'), 'utf8');
const rollbackSql = readFileSync(resolve(PATCH_DIR, 'rollback.sql'), 'utf8');

const snapshotRecipes = JSON.parse(
  readFileSync(resolve(EDITORIAL_DIR, 'recipe-snapshot.json'), 'utf8'),
) as SnapshotRecipe[];
const payloadEntries = JSON.parse(
  readFileSync(resolve(EDITORIAL_DIR, 'payload.json'), 'utf8'),
) as PayloadEntry[];

function unitMetadata(code: string): { code: string; unit_type: 'mass' | 'volume' | 'count'; to_base: number; name: string } {
  if (code === 'g') return { code, unit_type: 'mass', to_base: 1, name: 'g' };
  if (code === 'ml') return { code, unit_type: 'volume', to_base: 1, name: 'ml' };
  if (code === 'tsp') return { code, unit_type: 'volume', to_base: 5, name: '茶匙' };
  if (code === 'tbsp') return { code, unit_type: 'volume', to_base: 15, name: '湯匙' };
  return { code, unit_type: 'count', to_base: 1, name: code };
}

function buildCommitted20261113Fixtures() {
  const payloadById = new Map(payloadEntries.map((entry) => [entry.id, entry]));
  const unitMap = new Map<string, ReturnType<typeof unitMetadata>>();
  const ingredientMap = new Map<string, { id: string; name: string; slug: string }>();

  const recipes: Array<{
    id: string;
    slug: string;
    name: string;
    description: string | null;
    method: string;
    meal_role: string | null;
    is_complete_meal: boolean;
    primary_protein: string | null;
    base_servings: number;
    total_time_minutes: number | null;
    diet: string[];
    source_data: { editorial_guidance: PayloadEntry['guidance'] };
  }> = [];

  const steps: Array<{ recipe_id: string; step_no: number; text: string }> = [];
  const recipeIngredients: Array<{
    recipe_id: string;
    ingredient_id: string;
    unit_code: string;
    quantity: number;
    is_optional: boolean;
    prep_note: string | null;
  }> = [];

  for (const recipe of snapshotRecipes) {
    const payload = payloadById.get(recipe.id);
    if (!payload) {
      throw new Error(`Missing 2026-11-13 payload entry for ${recipe.slug}`);
    }

    const mergedSteps = recipe.steps.map((step) => ({ ...step }));
    for (const changed of payload.changed_steps ?? []) {
      const targetStep = mergedSteps.find((step) => step.step_no === changed.step_no);
      if (!targetStep || targetStep.text !== changed.old) {
        throw new Error(`Snapshot step mismatch for ${recipe.slug} step ${changed.step_no}`);
      }
      targetStep.text = changed.text;
    }

    const mergedIngredients = recipe.ingredients.map((item) => ({ ...item }));
    for (const change of payload.ingredient_changes ?? []) {
      if (change.old === null && change.new) {
        mergedIngredients.push({ ...change.new });
      } else if (change.old && change.new) {
        const targetIng = mergedIngredients.find((item) => item.id === change.old!.id);
        if (!targetIng) {
          throw new Error(`Missing ingredient ${change.old.id} for ${recipe.slug}`);
        }
        targetIng.quantity = change.new.quantity;
        targetIng.unit = change.new.unit;
        targetIng.optional = change.new.optional;
        targetIng.note = change.new.note;
      }
    }

    recipes.push({
      id: recipe.id,
      slug: recipe.slug,
      name: recipe.name,
      description: payload.recipe_updates?.description ?? recipe.description,
      method: payload.recipe_updates?.method ?? recipe.method,
      meal_role: recipe.meal_role,
      is_complete_meal: recipe.is_complete_meal,
      primary_protein: recipe.primary_protein,
      base_servings: recipe.base_servings,
      total_time_minutes: recipe.total_time_minutes,
      diet: recipe.diet ?? [],
      source_data: { editorial_guidance: payload.guidance },
    });

    for (const step of mergedSteps) {
      steps.push({ recipe_id: recipe.id, step_no: step.step_no, text: step.text });
    }

    for (const ing of mergedIngredients) {
      if (!unitMap.has(ing.unit)) {
        unitMap.set(ing.unit, unitMetadata(ing.unit));
      }
      if (!ingredientMap.has(ing.id)) {
        ingredientMap.set(ing.id, {
          id: ing.id,
          name: ing.name,
          slug: `ingredient-${ing.id}`,
        });
      }
      recipeIngredients.push({
        recipe_id: recipe.id,
        ingredient_id: ing.id,
        unit_code: ing.unit,
        quantity: ing.quantity,
        is_optional: ing.optional,
        prep_note: ing.note || null,
      });
    }
  }

  return {
    units: [...unitMap.values()],
    ingredients: [...ingredientMap.values()],
    recipes,
    steps,
    recipeIngredients,
  };
}

const seededFixtures = buildCommitted20261113Fixtures();

async function createSeededDatabase(): Promise<PGlite> {
  const db = new PGlite();

  await db.exec(`
    CREATE OR REPLACE FUNCTION public.set_updated_at()
    RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      NEW.updated_at := clock_timestamp();
      RETURN NEW;
    END;
    $$;

    CREATE TABLE public.units (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      code text NOT NULL UNIQUE,
      name text NOT NULL,
      unit_type text NOT NULL CHECK (unit_type = ANY (ARRAY['mass', 'volume', 'count'])),
      to_base numeric NOT NULL CHECK (to_base > 0)
    );

    CREATE TABLE public.ingredients (
      id uuid PRIMARY KEY,
      name text NOT NULL,
      slug text NOT NULL UNIQUE,
      shopping_category text
    );

    CREATE TABLE public.recipes (
      id uuid PRIMARY KEY,
      slug text NOT NULL UNIQUE,
      name text NOT NULL,
      description text,
      image_url text,
      cuisine text,
      dish_type text,
      difficulty text,
      method text NOT NULL CHECK (method = ANY (ARRAY['stir_fry', 'steamed', 'fried', 'braised', 'boiled', 'baked', 'no_cook'])),
      meal_role text,
      is_complete_meal boolean NOT NULL DEFAULT false,
      primary_protein text,
      base_servings integer NOT NULL DEFAULT 1,
      prep_time_minutes integer,
      cook_time_minutes integer,
      total_time_minutes integer,
      calories_per_serving integer,
      protein_g numeric,
      carbs_g numeric,
      fat_g numeric,
      diet text[] NOT NULL DEFAULT '{}'::text[],
      is_public boolean NOT NULL DEFAULT true,
      source_data jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT '2026-09-04T00:00:00Z'::timestamptz,
      updated_at timestamptz NOT NULL DEFAULT '2026-11-13T00:00:00Z'::timestamptz
    );

    CREATE TRIGGER trg_recipes_updated_at
      BEFORE UPDATE ON public.recipes
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

    CREATE TABLE public.recipe_steps (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
      step_no integer NOT NULL,
      text text NOT NULL,
      time_seconds integer,
      UNIQUE (recipe_id, step_no)
    );

    CREATE TABLE public.recipe_ingredients (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
      ingredient_id uuid NOT NULL REFERENCES public.ingredients(id),
      unit_id uuid NOT NULL REFERENCES public.units(id),
      quantity numeric NOT NULL,
      is_optional boolean NOT NULL DEFAULT false,
      prep_note text,
      UNIQUE (recipe_id, ingredient_id)
    );
  `);

  await db.query(
    `INSERT INTO public.units (code, name, unit_type, to_base)
     SELECT u->>'code', u->>'name', u->>'unit_type', (u->>'to_base')::numeric
     FROM jsonb_array_elements($1::jsonb) u`,
    [JSON.stringify(seededFixtures.units)],
  );

  await db.query(
    `INSERT INTO public.ingredients (id, name, slug, shopping_category)
     SELECT (i->>'id')::uuid, i->>'name', i->>'slug', NULL
     FROM jsonb_array_elements($1::jsonb) i`,
    [JSON.stringify(seededFixtures.ingredients)],
  );

  await db.query(
    `INSERT INTO public.recipes (
       id, slug, name, description, method, meal_role, is_complete_meal,
       primary_protein, base_servings, total_time_minutes, diet, is_public, source_data
     )
     SELECT
       (r->>'id')::uuid,
       r->>'slug',
       r->>'name',
       r->>'description',
       r->>'method',
       r->>'meal_role',
       (r->>'is_complete_meal')::boolean,
       r->>'primary_protein',
       (r->>'base_servings')::integer,
       (r->>'total_time_minutes')::integer,
       COALESCE(
         (SELECT array_agg(d) FROM jsonb_array_elements_text(r->'diet') AS d),
         '{}'::text[]
       ),
       true,
       r->'source_data'
     FROM jsonb_array_elements($1::jsonb) r`,
    [JSON.stringify(seededFixtures.recipes)],
  );

  await db.query(
    `INSERT INTO public.recipe_steps (recipe_id, step_no, text)
     SELECT (s->>'recipe_id')::uuid, (s->>'step_no')::integer, s->>'text'
     FROM jsonb_array_elements($1::jsonb) s`,
    [JSON.stringify(seededFixtures.steps)],
  );

  await db.query(
    `INSERT INTO public.recipe_ingredients (
       recipe_id, ingredient_id, unit_id, quantity, is_optional, prep_note
     )
     SELECT
       (ri->>'recipe_id')::uuid,
       (ri->>'ingredient_id')::uuid,
       u.id,
       (ri->>'quantity')::numeric,
       (ri->>'is_optional')::boolean,
       ri->>'prep_note'
     FROM jsonb_array_elements($1::jsonb) ri
     JOIN public.units u ON u.code = ri->>'unit_code'`,
    [JSON.stringify(seededFixtures.recipeIngredients)],
  );

  return db;
}

async function loadRecipeDetailRow(db: PGlite, recipeId: string): Promise<RecipeDetailRow> {
  const recipeRes = await db.query<{
    id: string;
    slug: string | null;
    name: string;
    description: string | null;
    image_url: string | null;
    cuisine: string | null;
    dish_type: string | null;
    difficulty: string | null;
    method: string | null;
    meal_role: string | null;
    is_complete_meal: boolean;
    primary_protein: string | null;
    base_servings: number | null;
    prep_time_minutes: number | null;
    cook_time_minutes: number | null;
    total_time_minutes: number | null;
    calories_per_serving: number | null;
    protein_g: string | null;
    carbs_g: string | null;
    fat_g: string | null;
    diet: string[] | null;
    source_data: unknown;
    created_at: string;
  }>(
    `SELECT id, slug, name, description, image_url, cuisine, dish_type, difficulty,
            method, meal_role, is_complete_meal, primary_protein, base_servings,
            prep_time_minutes, cook_time_minutes, total_time_minutes,
            calories_per_serving, protein_g, carbs_g, fat_g, diet, source_data,
            created_at::text AS created_at
     FROM public.recipes
     WHERE id = $1`,
    [recipeId],
  );

  const row = recipeRes.rows[0];
  if (!row) {
    throw new Error(`Recipe ${recipeId} not found`);
  }

  const stepsRes = await db.query<{ step_no: number; text: string; time_seconds: number | null }>(
    `SELECT step_no, text, time_seconds
     FROM public.recipe_steps
     WHERE recipe_id = $1
     ORDER BY step_no`,
    [recipeId],
  );

  const ingRes = await db.query<{
    id: string;
    name: string;
    slug: string;
    shopping_category: string | null;
    quantity: string;
    is_optional: boolean;
    prep_note: string | null;
    unit_code: string | null;
    unit_name: string | null;
  }>(
    `SELECT i.id, i.name, i.slug, i.shopping_category,
            ri.quantity::text AS quantity, ri.is_optional, ri.prep_note,
            u.code AS unit_code, u.name AS unit_name
     FROM public.recipe_ingredients ri
     JOIN public.ingredients i ON i.id = ri.ingredient_id
     LEFT JOIN public.units u ON u.id = ri.unit_id
     WHERE ri.recipe_id = $1
     ORDER BY ri.id`,
    [recipeId],
  );

  const steps: RecipeStep[] = stepsRes.rows.map((s) => ({
    step_no: s.step_no,
    text: s.text,
    time_seconds: s.time_seconds,
  }));

  const ingredients: RecipeIngredient[] = ingRes.rows.map((i) => ({
    id: i.id,
    name: i.name,
    slug: i.slug,
    shopping_category: i.shopping_category,
    quantity: Number(i.quantity),
    is_optional: i.is_optional,
    prep_note: i.prep_note,
    unit: i.unit_code ? { code: i.unit_code, name: i.unit_name ?? i.unit_code } : null,
  }));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    image_url: row.image_url,
    cuisine: row.cuisine,
    dish_type: row.dish_type,
    difficulty: row.difficulty,
    method: row.method,
    meal_role: row.meal_role,
    is_complete_meal: row.is_complete_meal,
    primary_protein: row.primary_protein,
    base_servings: row.base_servings,
    prep_time_minutes: row.prep_time_minutes,
    cook_time_minutes: row.cook_time_minutes,
    total_time_minutes: row.total_time_minutes,
    calories_per_serving: row.calories_per_serving,
    protein_g: row.protein_g == null ? null : Number(row.protein_g),
    carbs_g: row.carbs_g == null ? null : Number(row.carbs_g),
    fat_g: row.fat_g == null ? null : Number(row.fat_g),
    diet: row.diet,
    source_data: row.source_data,
    created_at: row.created_at,
    ingredients,
    steps,
  };
}

async function captureDatabaseSnapshot(db: PGlite) {
  const recipes = await db.query<{
    id: string;
    slug: string;
    name: string;
    description: string | null;
    method: string;
    meal_role: string | null;
    is_complete_meal: boolean;
    primary_protein: string | null;
    base_servings: number;
    total_time_minutes: number | null;
    diet: string[];
    is_public: boolean;
    source_data: unknown;
  }>(
    `SELECT id, slug, name, description, method, meal_role, is_complete_meal,
            primary_protein, base_servings, total_time_minutes, diet, is_public, source_data
     FROM public.recipes
     ORDER BY id`,
  );

  const steps = await db.query<{
    recipe_id: string;
    step_no: number;
    text: string;
    time_seconds: number | null;
  }>(
    `SELECT recipe_id, step_no, text, time_seconds
     FROM public.recipe_steps
     ORDER BY recipe_id, step_no`,
  );

  const ingredients = await db.query<{
    recipe_id: string;
    ingredient_id: string;
    unit_id: string;
    quantity: string;
    is_optional: boolean;
    prep_note: string | null;
  }>(
    `SELECT recipe_id, ingredient_id, unit_id, quantity::text AS quantity, is_optional, prep_note
     FROM public.recipe_ingredients
     ORDER BY recipe_id, ingredient_id`,
  );

  return {
    recipes: recipes.rows,
    steps: steps.rows,
    ingredients: ingredients.rows,
  };
}

describe('2026-12-14 6-recipe method and missing-ingredient patch', () => {
  it('defines exactly 6 valid target recipes matching taxonomy methods', () => {
    expect(patchEntries).toHaveLength(6);
    expect(new Set(patchEntries.map((entry) => entry.id)).size).toBe(6);

    for (const entry of patchEntries) {
      expect(Object.keys(METHOD_MAP)).toContain(entry.old_method);
      expect(Object.keys(METHOD_MAP)).toContain(entry.new_method);
      expect(entry.old_fingerprint).not.toBe(entry.new_fingerprint);
    }
  });

  it('passes preflight, guarded apply, fingerprint preservation, and atomic rollback in PGlite', async () => {
    const db = await createSeededDatabase();

    try {
      const preflightRes = await db.query<PreflightRow>(preflightSql);
      expect(preflightRes.rows).toHaveLength(11);

      const somTamRow = preflightRes.rows.find((row) => row.slug === 'prepmeal-25-14-som-tam');
      expect(somTamRow?.method).toBe('boiled');

      for (const entry of patchEntries) {
        const preflightRow = preflightRes.rows.find((row) => row.id === entry.id);
        expect(preflightRow).toBeDefined();
        expect(preflightRow?.method).toBe(entry.old_method);
        expect(preflightRow?.editorial_fingerprint).toBe(entry.old_fingerprint);

        const detailBefore = await loadRecipeDetailRow(db, entry.id);
        expect(editorialRecipeFingerprint(detailBefore)).toBe(entry.old_fingerprint);
        const guidanceBefore = recipeEditorialGuidance(detailBefore);
        expect(guidanceBefore.cooking_tips).toHaveLength(2);
        expect(guidanceBefore.pairing_suggestions).toHaveLength(1);
      }

      const targetIds = new Set(patchEntries.map((entry) => entry.id));
      const beforeSnapshot = await captureDatabaseSnapshot(db);
      const beforeUpdatedAt = await db.query<{ id: string; updated_at: string }>(
        `SELECT id, updated_at::text AS updated_at FROM public.recipes WHERE id = ANY($1::uuid[]) ORDER BY id`,
        [[...targetIds]],
      );

      await db.exec(applySql);

      const afterSnapshot = await captureDatabaseSnapshot(db);
      const afterUpdatedAt = await db.query<{ id: string; updated_at: string }>(
        `SELECT id, updated_at::text AS updated_at FROM public.recipes WHERE id = ANY($1::uuid[]) ORDER BY id`,
        [[...targetIds]],
      );
      expect(afterUpdatedAt.rows).not.toEqual(beforeUpdatedAt.rows);

      expect(
        afterSnapshot.recipes.filter((row) => !targetIds.has(row.id)),
      ).toEqual(
        beforeSnapshot.recipes.filter((row) => !targetIds.has(row.id)),
      );
      expect(
        afterSnapshot.steps.filter((row) => !targetIds.has(row.recipe_id)),
      ).toEqual(
        beforeSnapshot.steps.filter((row) => !targetIds.has(row.recipe_id)),
      );
      expect(afterSnapshot.ingredients).toEqual(beforeSnapshot.ingredients);

      for (const entry of patchEntries) {
        const detailAfter = await loadRecipeDetailRow(db, entry.id);
        expect(detailAfter.method).toBe(entry.new_method);
        expect(editorialRecipeFingerprint(detailAfter)).toBe(entry.new_fingerprint);

        const guidanceAfter = recipeEditorialGuidance(detailAfter);
        expect(guidanceAfter.cooking_tips).toHaveLength(2);
        expect(guidanceAfter.pairing_suggestions).toHaveLength(1);

        for (const stepChange of entry.step_changes) {
          const updatedStep = detailAfter.steps.find((s) => s.step_no === stepChange.step_no);
          expect(updatedStep?.text).toBe(stepChange.text);
        }
      }

      const oysterAfter = await loadRecipeDetailRow(db, '46b73cec-0c16-4479-ba99-77780d7fe299');
      expect(oysterAfter.method).toBe('boiled');
      expect(oysterAfter.steps.find((s) => s.step_no === 1)?.text).toContain('蒜頭切蓉備用');
      expect(oysterAfter.steps.find((s) => s.step_no === 4)?.text).toContain('爆香蒜蓉');

      const whiteSauceAfter = await loadRecipeDetailRow(db, '7d86b770-f8ab-4bde-b3fe-88624931fe84');
      expect(whiteSauceAfter.method).toBe('boiled');
      expect(whiteSauceAfter.steps.find((s) => s.step_no === 6)?.text).toContain('鹽');
      expect(whiteSauceAfter.steps.find((s) => s.step_no === 6)?.text).toContain('黑胡椒');

      await expect(db.exec(applySql)).rejects.toThrow(/precondition changed/i);
      await db.exec('ROLLBACK');

      await db.exec(rollbackSql);

      const rolledBackSnapshot = await captureDatabaseSnapshot(db);
      expect(rolledBackSnapshot).toEqual(beforeSnapshot);

      await expect(db.exec(rollbackSql)).rejects.toThrow(/Rollback precondition changed/i);
      await db.exec('ROLLBACK');
    } finally {
      await db.close();
    }
  }, 30000);

  it('accepts prepmeal-25-02-soboro-don after canonical rename to soboro-don', async () => {
    const db = await createSeededDatabase();

    try {
      await db.query(
        `UPDATE public.recipes SET slug = 'soboro-don' WHERE id = '53530b41-1a27-41ec-8ead-cf87ae1aaa59'`,
      );
      await db.exec(applySql);

      const updated = await loadRecipeDetailRow(db, '53530b41-1a27-41ec-8ead-cf87ae1aaa59');
      expect(updated.slug).toBe('soboro-don');
      expect(updated.method).toBe('boiled');
      const target = patchEntries.find((entry) => entry.id === '53530b41-1a27-41ec-8ead-cf87ae1aaa59')!;
      expect(editorialRecipeFingerprint(updated)).toBe(target.new_fingerprint);
    } finally {
      await db.close();
    }
  }, 30000);

  it('aborts atomically with zero partial writes when any precondition fails', async () => {
    const db = await createSeededDatabase();

    try {
      await db.query(
        `UPDATE public.recipes
         SET is_public = false
         WHERE id = '63a5ab23-6828-44fc-9084-22a07b2d45d6'`,
      );
      const beforeSnapshot = await captureDatabaseSnapshot(db);

      await expect(db.exec(applySql)).rejects.toThrow(/Recipe precondition changed: corn-fish-rice/);
      await db.exec('ROLLBACK');

      const afterFailedSnapshot = await captureDatabaseSnapshot(db);
      expect(afterFailedSnapshot).toEqual(beforeSnapshot);
    } finally {
      await db.close();
    }
  }, 30000);
});

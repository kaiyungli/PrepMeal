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

interface GuidancePayload {
  version: number;
  reviewed_on: string;
  review_method: string;
  source_fingerprint: string;
  cooking_tips: string[];
  pairing_suggestions: string[];
  references: Array<{ title: string; url: string }>;
  served_cold?: boolean;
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

interface PatchEntry {
  id: string;
  slug: string;
  name: string;
  method: string;
  meal_role: string | null;
  selection_reason: string;
  old_description: string;
  new_description: string;
  expected_ingredients: SnapshotIngredient[];
  step_changes: PatchStepChange[];
  old_fingerprint: string;
  new_fingerprint: string;
  old_guidance: GuidancePayload;
  new_guidance: GuidancePayload;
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
  guidance: GuidancePayload;
  recipe_updates?: { method?: string; description?: string };
  changed_steps?: Array<{ step_no: number; old: string; text: string }>;
  ingredient_changes?: Array<{
    old: SnapshotIngredient | null;
    new: SnapshotIngredient | null;
  }>;
}

interface BatchFourEntry {
  after: {
    id: string;
    description: string | null;
    method: string;
    steps: SnapshotStep[];
    ingredients: SnapshotIngredient[];
  };
  guidanceAfter: GuidancePayload;
}

interface PreflightRow {
  id: string;
  slug: string;
  name: string;
  method: string;
  is_public: boolean;
  description: string | null;
  editorial_fingerprint: string | null;
  editorial_guidance: GuidancePayload | null;
  steps: SnapshotStep[] | null;
  ingredients: SnapshotIngredient[] | null;
}

const PR199_RECIPE_IDS = new Set([
  '34eabb40-e270-4f05-b2d1-2a045f4cd948',
  '46b73cec-0c16-4479-ba99-77780d7fe299',
  '53530b41-1a27-41ec-8ead-cf87ae1aaa59',
  '193c3b41-c1c3-4a26-a069-3285cfbe11a9',
  '63a5ab23-6828-44fc-9084-22a07b2d45d6',
  '7d86b770-f8ab-4bde-b3fe-88624931fe84',
]);

const PR193_RECIPE_IDS = new Set([
  'b43272f4-41a7-49b9-92cd-a273435cbf92',
  'c987684d-6054-4a8e-8157-7634cbdda1e1',
  'c33d2e50-6191-4830-8c20-368b188396e3',
  '07ae992e-ee0a-4002-b7b9-a8ec848d13da',
  '8bb606da-1fa9-4a7b-b7c9-77a8c7286bce',
  '7bbaa915-bc87-4c6e-863c-206245a94af9',
  'dd1ee9ab-c33b-49e7-8fb0-769c6c908a69',
  '7a38108c-faf6-422c-b353-67581d940fb4',
  '78e61036-69dc-4e9e-af32-da9a2f526031',
  '8c5a7274-16a5-492f-a7f3-1877c7ed9017',
  '5ac57672-0c3c-4eec-8976-2f219e4c54ae',
  'ed42a6a1-78ad-47b1-bc86-4ac2200af9bf',
]);

const PRIOR_BATCH_RECIPE_IDS = new Set([
  '1f18bcb4-3f67-4db7-b7be-2e56501952e4',
  '221c4285-a059-4efe-b606-1604101236e2',
  'af939a33-ebe9-4b4a-ae2d-07c46ba2331d',
  'c8307f45-9b0c-47e9-b540-67ba64c4a239',
  '24a17129-1fb6-4168-9f0a-4239b45a1dcb',
  '952d14b9-33ff-44c9-84f0-7af3ada9350b',
  '90d23ff8-7a4b-403b-b82b-35541302db7c',
  'b5402590-4c59-41b6-9a2d-69ccabb3b991',
  '2aaec965-feb8-4b14-a62a-5633ab8ceb19',
  '30aaa4c4-48d3-4e2b-8d43-82e48087965b',
  '201affc0-a59d-4012-9656-346d4a1d5fff',
  '1007e867-9dc6-44ab-868e-46b297f4710b',
  'abe99804-e55c-4db9-a2bf-a1c2eb78bc61',
  '884c47af-bb79-435c-a4ec-21151721833a',
  'a869d6e3-1079-4dd8-a519-eb601216421c',
  '26e8f9ed-c5d9-4b24-930e-fc6045a11f5b',
  '42cacc97-ca27-4bbf-8f30-9b284160e223',
  '0679c8a0-b244-4426-967c-e61fb25fa6bd',
  '4b437b93-e3ec-4399-8f76-de6dac058eb7',
  'c5ba657e-15c2-4d48-9d33-bfc70ead04e9',
  '19ccf93b-df76-400a-b8a5-9fc4f9ccd25e',
  '793ba258-c35b-4c26-a7cc-e08b64541dcf',
  '13a6c777-fce5-4f8a-93d0-1dca46eb9caa',
  '52f80de1-87df-4e5d-9c12-184449419847',
  '8d7d22fe-8c9b-4511-a29b-19170cf6eb07',
  '2efb4c55-8fd2-466a-9135-eadd27af16b7',
  'ff2d0784-7319-443f-b455-15768b76df4d',
  '0084b56c-e61d-46fb-9e5d-5482b3ca56e6',
  '558fef74-be29-4855-bccb-93acc122c593',
  'e383cfeb-cba5-46c0-a82d-4d9960433ad7',
  'bb681471-3c7b-472d-936a-e834eac6bc1f',
  'cfeeeff6-edcb-41f1-9fb1-8ae55a3bbf1d',
  '0aeb44cd-f33f-4b3a-bc87-8a7581c026a6',
  '68abae98-7609-4337-ab3b-4e4a6597bd76',
  '0472b240-170b-4334-9d74-afb67a570ba2',
  'aa83c327-b63c-4e3e-bcf5-1e99469c0ddf',
  '68f1c838-ef2e-4b0b-8232-5df00bf84b81',
  '2144aa30-8efd-4f60-8228-cff67b5556b6',
  'b333f252-424a-40a3-a160-23c287de07f4',
  'a0a9d821-8e2b-445f-9c0d-6e4dc7f3090b',
  '709f465d-f8db-439f-a76b-1991283aa424',
  '91132717-231d-4916-81ee-5e886b5ffd16',
  '1b704d61-0ed8-4944-9588-07f0eccf8dfb',
  '5ada5229-ef1e-4931-841b-436db62c8943',
  '8719bd8b-6d94-46c1-ac4b-a072b7153382',
  '7709749a-94ba-44fb-aba1-ca5ca4425d2d',
  'e678f804-19ee-4aad-a3c5-d69dcae9827d',
  '0d2911ac-2887-4ec8-a682-c8fa5d2a33f6',
  '6eeaa50a-da2c-40d6-9545-103c274eba63',
  '68c07822-4ff1-41fb-a225-735dea948702',
]);

const BATCH_DIR = resolve(process.cwd(), 'docs/qa/flagship-recipes-batch6-20261216');
const EDITORIAL_DIR = resolve(process.cwd(), 'docs/qa/editorial-guidance-20261113');
const BATCH_FOUR_PATH = resolve(process.cwd(), 'docs/qa/recipe-review-batch-four/data-patch.json');
const SLUG_RENAME_PATH = resolve(process.cwd(), 'docs/qa/slug-rename-20261114/preflight.json');

const patchEntries = JSON.parse(readFileSync(resolve(BATCH_DIR, 'patch.json'), 'utf8')) as PatchEntry[];
const preflightSql = readFileSync(resolve(BATCH_DIR, 'preflight-query.sql'), 'utf8');
const applySql = readFileSync(resolve(BATCH_DIR, 'apply.sql'), 'utf8');
const rollbackSql = readFileSync(resolve(BATCH_DIR, 'rollback.sql'), 'utf8');

const snapshotRecipes = JSON.parse(
  readFileSync(resolve(EDITORIAL_DIR, 'recipe-snapshot.json'), 'utf8'),
) as SnapshotRecipe[];
const payloadEntries = JSON.parse(
  readFileSync(resolve(EDITORIAL_DIR, 'payload.json'), 'utf8'),
) as PayloadEntry[];
const coldSql = readFileSync(resolve(EDITORIAL_DIR, 'cold-dish-followup.sql'), 'utf8');
const servingSql = readFileSync(resolve(EDITORIAL_DIR, 'serving-style-followup.sql'), 'utf8');
const coldEntries = JSON.parse(
  coldSql.match(/\$cold_patch\$([\s\S]+?)\$cold_patch\$/)![1],
) as Array<{ id: string; guidance: GuidancePayload }>;
const servingEntries = JSON.parse(
  servingSql.match(/\$serving_patch\$([\s\S]+?)\$serving_patch\$/)![1],
) as Array<{ id: string; new: GuidancePayload }>;
const batchFourEntries = JSON.parse(
  readFileSync(BATCH_FOUR_PATH, 'utf8'),
) as BatchFourEntry[];
const slugRenameReport = JSON.parse(readFileSync(SLUG_RENAME_PATH, 'utf8')) as {
  rows: Array<{ id: string }>;
};

function unitMetadata(code: string): { code: string; unit_type: 'mass' | 'volume' | 'count'; to_base: number; name: string } {
  if (code === 'g') return { code, unit_type: 'mass', to_base: 1, name: 'g' };
  if (code === 'ml') return { code, unit_type: 'volume', to_base: 1, name: 'ml' };
  if (code === 'tsp') return { code, unit_type: 'volume', to_base: 5, name: '茶匙' };
  if (code === 'tbsp') return { code, unit_type: 'volume', to_base: 15, name: '湯匙' };
  return { code, unit_type: 'count', to_base: 1, name: code };
}

function buildCommittedProductionFixtures() {
  const payloadById = new Map(payloadEntries.map((entry) => [entry.id, entry]));
  const coldById = new Map(coldEntries.map((entry) => [entry.id, entry]));
  const servingById = new Map(servingEntries.map((entry) => [entry.id, entry]));
  const batchFourById = new Map(batchFourEntries.map((entry) => [entry.after.id, entry]));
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
    source_data: { internal_ledger: string; editorial_guidance: GuidancePayload };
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

    let mergedSteps = recipe.steps.map((step) => ({ ...step }));
    for (const changed of payload.changed_steps ?? []) {
      const targetStep = mergedSteps.find((step) => step.step_no === changed.step_no);
      if (!targetStep || targetStep.text !== changed.old) {
        throw new Error(`Snapshot step mismatch for ${recipe.slug} step ${changed.step_no}`);
      }
      targetStep.text = changed.text;
    }

    let mergedIngredients = recipe.ingredients.map((item) => ({ ...item }));
    for (const change of payload.ingredient_changes ?? []) {
      if (change.old === null && change.new) {
        mergedIngredients.push({ ...change.new });
      } else if (change.old && change.new === null) {
        mergedIngredients = mergedIngredients.filter((item) => item.id !== change.old!.id);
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

    let description = payload.recipe_updates?.description ?? recipe.description;
    let method = payload.recipe_updates?.method ?? recipe.method;
    let guidance = payload.guidance;
    let meal_role = recipe.meal_role;
    let is_complete_meal = recipe.is_complete_meal;

    const coldEntry = coldById.get(recipe.id);
    if (coldEntry) {
      guidance = coldEntry.guidance;
      if (recipe.id === 'a857763a-b6b6-4df6-9005-81d31a6ea592') {
        const step4 = mergedSteps.find((s) => s.step_no === 4);
        if (step4) {
          step4.text = '大碗中把木瓜絲、已煮熟並降溫的豆角、其他材料及醬汁拌勻並輕壓，至木瓜絲稍軟；拌好盡快食用。';
        }
      }
    }

    const servingEntry = servingById.get(recipe.id);
    if (servingEntry) {
      guidance = servingEntry.new;
    }

    const batchFour = batchFourById.get(recipe.id);
    if (batchFour) {
      description = batchFour.after.description;
      method = batchFour.after.method;
      mergedSteps = batchFour.after.steps.map((step) => ({ ...step }));
      mergedIngredients = batchFour.after.ingredients.map((item) => ({ ...item }));
      guidance = batchFour.guidanceAfter;
    }

    if (recipe.id === 'a8d4792f-c55f-4b96-a4b8-3d7ad91dc085') {
      meal_role = 'complete_meal';
      is_complete_meal = true;
      guidance = {
        ...guidance,
        source_fingerprint: '1c775db17eb1fea3b580cd836dc2bdc52278f4b539d625172f8746de74c22a61',
      };
    }

    recipes.push({
      id: recipe.id,
      slug: recipe.slug,
      name: recipe.name,
      description,
      method,
      meal_role,
      is_complete_meal,
      primary_protein: recipe.primary_protein,
      base_servings: recipe.base_servings,
      total_time_minutes: recipe.total_time_minutes,
      diet: recipe.diet ?? [],
      source_data: { internal_ledger: 'preserve', editorial_guidance: guidance },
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

const seededFixtures = buildCommittedProductionFixtures();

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
      calories_per_serving integer DEFAULT 320,
      protein_g numeric DEFAULT 18.5,
      carbs_g numeric DEFAULT 12.0,
      fat_g numeric DEFAULT 14.0,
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
    calories_per_serving: number | null;
    protein_g: string | null;
    carbs_g: string | null;
    fat_g: string | null;
    diet: string[];
    is_public: boolean;
    source_data: unknown;
  }>(
    `SELECT id, slug, name, description, method, meal_role, is_complete_meal,
            primary_protein, base_servings, total_time_minutes,
            calories_per_serving, protein_g::text AS protein_g, carbs_g::text AS carbs_g, fat_g::text AS fat_g,
            diet, is_public, source_data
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

describe('Flagship HK home-cooking recipes batch 6 (10 dishes)', () => {
  it('selects 10 disjoint recipes with non-templated tips, preserved references/served_cold, and zero prohibited claims', () => {
    expect(patchEntries).toHaveLength(10);
    expect(new Set(patchEntries.map((entry) => entry.id)).size).toBe(10);
    const renameIds = new Set(slugRenameReport.rows.map((row) => row.id));
    const seenTips = new Set<string>();

    for (const entry of patchEntries) {
      expect(PR199_RECIPE_IDS.has(entry.id)).toBe(false);
      expect(PR193_RECIPE_IDS.has(entry.id)).toBe(false);
      expect(PRIOR_BATCH_RECIPE_IDS.has(entry.id)).toBe(false);
      expect(renameIds.has(entry.id)).toBe(false);
      expect(Object.keys(METHOD_MAP)).toContain(entry.method);
      expect(entry.selection_reason.trim().length).toBeGreaterThan(10);
      expect(entry.new_description.length).toBeGreaterThan(entry.old_description.length);
      expect(entry.expected_ingredients.length).toBeGreaterThan(0);
      expect(entry.new_guidance.cooking_tips.length).toBeGreaterThanOrEqual(3);
      expect(entry.new_guidance.cooking_tips.length).toBeLessThanOrEqual(5);
      expect(entry.old_fingerprint).not.toBe(entry.new_fingerprint);
      expect(entry.new_guidance.references).toEqual(entry.old_guidance.references);
      expect(entry.new_guidance.served_cold).toBe(entry.old_guidance.served_cold);

      for (const tip of entry.new_guidance.cooking_tips) {
        expect(tip.length).toBeLessThanOrEqual(500);
        expect(tip).not.toMatch(/試煮過|實煮過|未經試煮|未試煮/);
        expect(seenTips.has(tip)).toBe(false);
        seenTips.add(tip);
      }

      for (const step of entry.step_changes) {
        expect(step.text.trim().length).toBeGreaterThan(10);
        expect(step.text).not.toMatch(/試煮過|實煮過|未經試煮|未試煮/);
      }
    }
  });

  it('passes preflight, guarded apply, fingerprint preservation, zero collateral mutation, and atomic rollback in PGlite', async () => {
    const db = await createSeededDatabase();

    try {
      const preflightRes = await db.query<PreflightRow>(preflightSql);
      expect(preflightRes.rows).toHaveLength(10);

      for (const entry of patchEntries) {
        const preflightRow = preflightRes.rows.find((row) => row.id === entry.id);
        expect(preflightRow).toBeDefined();
        expect(preflightRow?.description).toBe(entry.old_description);
        expect(preflightRow?.editorial_fingerprint).toBe(entry.old_fingerprint);
        expect(preflightRow?.editorial_guidance).toEqual(entry.old_guidance);
        expect(preflightRow?.ingredients).toEqual(entry.expected_ingredients);

        const detailBefore = await loadRecipeDetailRow(db, entry.id);
        expect(editorialRecipeFingerprint(detailBefore)).toBe(entry.old_fingerprint);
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

      expect(afterSnapshot.recipes.filter((row) => !targetIds.has(row.id))).toEqual(
        beforeSnapshot.recipes.filter((row) => !targetIds.has(row.id)),
      );
      expect(afterSnapshot.steps.filter((row) => !targetIds.has(row.recipe_id))).toEqual(
        beforeSnapshot.steps.filter((row) => !targetIds.has(row.recipe_id)),
      );
      expect(afterSnapshot.ingredients).toEqual(beforeSnapshot.ingredients);

      for (const entry of patchEntries) {
        const detailAfter = await loadRecipeDetailRow(db, entry.id);
        expect(detailAfter.description).toBe(entry.new_description);
        expect(detailAfter.method).toBe(entry.method);
        expect(editorialRecipeFingerprint(detailAfter)).toBe(entry.new_fingerprint);

        const sourceData = detailAfter.source_data as { internal_ledger?: string };
        expect(sourceData.internal_ledger).toBe('preserve');

        const guidance = recipeEditorialGuidance(detailAfter);
        expect(guidance.cooking_tips).toEqual(entry.new_guidance.cooking_tips);
        expect(guidance.pairing_suggestions).toEqual(entry.new_guidance.pairing_suggestions);
        expect(guidance.served_cold).toBe(entry.new_guidance.served_cold);

        for (const stepChange of entry.step_changes) {
          const updatedStep = detailAfter.steps.find((s) => s.step_no === stepChange.step_no);
          expect(updatedStep?.text).toBe(stepChange.text);
        }
      }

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

  it('aborts atomically with zero partial writes when a step precondition fails', async () => {
    const db = await createSeededDatabase();

    try {
      await db.query(
        `UPDATE public.recipe_steps
         SET text = text || ' concurrent edit'
         WHERE recipe_id = '03e3a194-18bc-41f3-bd5a-828e14114f09' AND step_no = 1`,
      );
      const beforeSnapshot = await captureDatabaseSnapshot(db);

      await expect(db.exec(applySql)).rejects.toThrow(/Step precondition changed: tomato-egg-soup-xhs step 1/);
      await db.exec('ROLLBACK');

      const afterFailedSnapshot = await captureDatabaseSnapshot(db);
      expect(afterFailedSnapshot).toEqual(beforeSnapshot);
    } finally {
      await db.close();
    }
  }, 30000);

  it('aborts atomically with zero partial writes when editorial guidance drifts', async () => {
    const db = await createSeededDatabase();

    try {
      await db.query(
        `UPDATE public.recipes
         SET source_data = jsonb_set(source_data, '{editorial_guidance,reviewed_on}', '"2026-01-01"'::jsonb)
         WHERE id = 'a8c1c77b-b47e-4908-9908-c9ecb04ce1f0'`,
      );
      const beforeSnapshot = await captureDatabaseSnapshot(db);

      await expect(db.exec(applySql)).rejects.toThrow(/Recipe precondition changed: fuzzy-melon-pork-soup/);
      await db.exec('ROLLBACK');

      const afterFailedSnapshot = await captureDatabaseSnapshot(db);
      expect(afterFailedSnapshot).toEqual(beforeSnapshot);
    } finally {
      await db.close();
    }
  }, 30000);

  it('aborts atomically with zero partial writes when a guarded ingredient changes', async () => {
    const db = await createSeededDatabase();

    try {
      await db.query(
        `UPDATE public.recipe_ingredients
         SET is_optional = NOT is_optional
         WHERE recipe_id = '7986fa4d-f3eb-4450-9e35-1f9a8ede379f'
           AND ingredient_id = '03368886-6490-40b8-a8b2-0a4b0729baf2'`,
      );
      const beforeSnapshot = await captureDatabaseSnapshot(db);

      await expect(db.exec(applySql)).rejects.toThrow(/Ingredient precondition changed: fuzzy-melon-salted-egg-soup-xhs/);
      await db.exec('ROLLBACK');

      const afterFailedSnapshot = await captureDatabaseSnapshot(db);
      expect(afterFailedSnapshot).toEqual(beforeSnapshot);
    } finally {
      await db.close();
    }
  }, 30000);
});

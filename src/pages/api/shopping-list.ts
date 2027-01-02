/**
 * Shopping List API
 * 
 * POST - Generate shopping list for a weekly plan
 * Batch ingredient lookup with embedded relations
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { requireAuth } from './user/_auth';
import type { ShoppingListResponse } from '@/features/shopping-list/types';
import { calculateShoppingList, canonicalRecipeId, fetchShoppingListIngredients } from '@/features/shopping-list/calculateShoppingList.server';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ShoppingListResponse | { error: string }>
) {
  return handleShoppingList(req, res, false);
}

export async function handleShoppingList(
  req: NextApiRequest,
  res: NextApiResponse<ShoppingListResponse | { error: string }>,
  publicPreview: boolean
) {
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const userId = publicPreview ? null : await requireAuth(req, res);
  if (!publicPreview && !userId) return;

  const body = req.body as Record<string, unknown>;
  // A plan can contain the same recipe more than once. Count occurrences so
  // each one contributes ingredients, but query the database by unique
  // canonical id.
  const recipeOccurrences = new Map<string, number>();
  // Optional per-occurrence portions; never average different saved meals.
  const perMeal = body?.recipeServings;
  if (perMeal !== undefined && (!Array.isArray(body?.recipeIds) || body.recipeIds.length > 200 ||
    !Array.isArray(perMeal) || perMeal.length !== body.recipeIds.length ||
    body.recipeIds.some(id => typeof id !== 'string' || !id.trim()) ||
    perMeal.some(value => typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 100))) {
    return res.status(400).json({ error: 'Invalid recipeServings' });
  }
  const requestedServings = new Map<string, number>();
  if (Array.isArray(body?.recipeIds)) {
    for (const [index, id] of body.recipeIds.entries()) {
      if (typeof id === 'string' && id.trim() !== '') {
        const recipeId = canonicalRecipeId(id);
        recipeOccurrences.set(recipeId, (recipeOccurrences.get(recipeId) ?? 0) + 1);
        if (Array.isArray(perMeal)) requestedServings.set(recipeId, (requestedServings.get(recipeId) ?? 0) + perMeal[index]);
      }
    }
  }
  const recipeIds = [...recipeOccurrences.keys()];
  const pantryIngredients = Array.isArray(body?.pantryIngredients)
    ? body.pantryIngredients
        .filter((name): name is string => typeof name === 'string')
        .map((name) => name.trim())
        .filter(Boolean)
    : [];
  const servings = typeof body?.servings === 'number' ? body.servings : 1;
  const optionalSelections = new Map<string, Set<string>>();
  if (body?.optionalSelections !== undefined) {
    const selections = body.optionalSelections;
    if (!selections || typeof selections !== 'object' || Array.isArray(selections) || Object.keys(selections).length > 200) {
      return res.status(400).json({ error: 'Invalid optionalSelections' });
    }
    for (const [id, selected] of Object.entries(selections)) {
      if (!Array.isArray(selected) || selected.length > 500 || selected.some(value => typeof value !== 'string')) {
        return res.status(400).json({ error: 'Invalid optionalSelections' });
      }
      optionalSelections.set(canonicalRecipeId(id), new Set(selected.map(canonicalRecipeId)));
    }
  }
  
  if (recipeIds.length === 0) {
    return res.status(400).json({ error: 'Missing recipeIds' });
  }
  if (recipeIds.length > 200) {
    return res.status(400).json({ error: 'Too many recipeIds' });
  }
  // Same bound as recipeServings; the planner offers 1–6 people.
  if (!Number.isFinite(servings) || servings <= 0 || servings > 100) {
    return res.status(400).json({ error: 'Invalid servings' });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: 'Server configuration error' });
  }

  const supabase = createClient(
    supabaseUrl,
    serviceRoleKey,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  // Get user preference for unit language. Started now and read after the
  // recipe query below, so the two run at the same time.
  let unitLanguage = 'zh'; // default
  const prefsRequest: Promise<{ data: { unit_language?: string } | null }> | null = userId
    ? Promise.resolve(supabase
      .from('user_preferences')
      .select('unit_language')
      .eq('user_id', userId)
      .single())
    : null;
  // Read below; this only stops an early rejection being reported as unhandled.
  prefsRequest?.catch(() => {});

  try {
    // The service-role client bypasses RLS, so recipe visibility must be
    // enforced explicitly before related ingredient rows are queried.
    const { data: visibleRecipes, error: visibilityError } = await supabase
      .from('recipes')
      .select('id, base_servings, diet')
      .in('id', recipeIds)
      .eq('is_public', true);

    if (visibilityError) throw visibilityError;
    if (prefsRequest) {
      const { data: prefs } = await prefsRequest;
      if (prefs?.unit_language) unitLanguage = prefs.unit_language;
    }
    if (!visibleRecipes) throw new Error('Shopping-list visibility query returned no result');
    const publicIds = new Set(visibleRecipes.map(recipe => canonicalRecipeId(String(recipe.id))));
    const visibleRecipeIds = recipeIds.filter(id => publicIds.has(id));
    const ingredients = visibleRecipeIds.length
      ? await fetchShoppingListIngredients(supabase, visibleRecipeIds)
      : [];
    const response = calculateShoppingList(visibleRecipes, ingredients, recipeOccurrences, servings, {
      requestedServings, pantryIngredients, optionalSelections, unitLanguage, excludeBeef: body?.excludeBeef === true,
    });
    return res.status(200).json(response);
  } catch (err) {
    // Database and internal error details stay in the server log.
    console.error('[shopping-list api] fatal error:', err);
    res.status(500).json({ error: 'Internal error' });
  }
}

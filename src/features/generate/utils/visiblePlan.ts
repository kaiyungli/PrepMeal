import { COMPOSITION_CONFIG, type CompositionMode } from '@/constants/composition';
import { matchesConfiguredSlotRole, type SlotRoleRecipe } from '@/lib/slotRoles';

/**
 * The part of the weekly plan the grid shows: the first `daysPerWeek` days and
 * the first `dishesPerDay` slots of each. Plan state can be larger after the
 * user reduces days or switches composition without regenerating; save and
 * the shopping list must act on what the user sees, never on hidden recipes.
 * Slot positions (including empty slots) are kept.
 */
const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function getVisiblePlan<T>(
  weeklyPlan: Record<string, T[]>,
  daysPerWeek: number,
  dishesPerDay: number
): Record<string, T[]> {
  const visible: Record<string, T[]> = {};
  for (const day of DAY_ORDER.slice(0, daysPerWeek)) {
    if (Array.isArray(weeklyPlan[day])) visible[day] = weeklyPlan[day].slice(0, dishesPerDay);
  }
  return visible;
}

type Grid = Record<string, (SlotRoleRecipe | null)[]>;

// Leave deliberately empty days alone. A day emptied by restrictions still
// needs attention, as does a side left behind after removing the last main.
export function inspectVisiblePlan(visible: Grid, original: Grid, composition: CompositionMode, allowCompleteMeal: boolean) {
  const roles = COMPOSITION_CONFIG[composition].slotRoles;
  const missingMainDays: number[] = [];
  let hasRestrictedSlots = false;
  DAY_ORDER.forEach((day, index) => {
    const slots = visible[day];
    if (!slots) return;
    const hidden = slots.some((recipe, i) => !recipe && !!original[day]?.[i]);
    if (hidden) hasRestrictedSlots = true;
    if (!hidden && !slots.some(Boolean)) return;
    const hasMain = slots.some((recipe, i) =>
      (roles[i] === 'protein_main' || roles[i] === 'complete_meal') &&
      matchesConfiguredSlotRole(recipe, roles[i], composition, allowCompleteMeal));
    if (!hasMain) missingMainDays.push(index + 1);
  });
  return { hasRestrictedSlots, missingMainDays };
}

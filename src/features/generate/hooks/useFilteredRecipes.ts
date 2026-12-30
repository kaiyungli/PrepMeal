import type { FilterRecipe } from '@/constants/filters';
import { useMemo } from 'react';
import { filterMealCandidates } from '../utils/mealFilters';
import { perfNow, perfLog } from '@/utils/perf';

interface UseFilteredRecipesOptions<R> {
  allRecipes: R[];
  exclusions: string[];
  filters: Record<string, string[]>;
  composition?: string;
  allowCompleteMeal?: boolean;
  traceId?: string;
}

export function useFilteredRecipes<R extends FilterRecipe & { protein?: string[] | null }>({ allRecipes, exclusions, filters, composition, allowCompleteMeal, traceId }: UseFilteredRecipesOptions<R>) {
  const filteredRecipes = useMemo(() => {
    const start = perfNow();
    
    if (!allRecipes.length) {
      perfLog({
        traceId,
        event: 'generate_filter',
        stage: 'filter_recipes',
        label: 'generate.filter.total',
        start,
        end: perfNow(),
        meta: { inputCount: 0, outputCount: 0, exclusionCount: 0, activeFilterGroups: 0 }
      });
      return [];
    }
    
    // Count active filter groups
    const activeFilterGroups = filters ? Object.values(filters).filter((arr) => arr?.length).length : 0;
    
    // Count exclusions
    const exclusionCount = exclusions?.length || 0;
    
    const result = filterMealCandidates(allRecipes, filters || {}, exclusions || [], composition, allowCompleteMeal);
    const end = perfNow();

    perfLog({
      traceId,
      event: 'generate_filter',
      stage: 'filter_recipes',
      label: 'generate.filter.total',
      start,
      end,
      meta: { 
        inputCount: allRecipes.length, 
        outputCount: result.length,
        exclusionCount,
        activeFilterGroups
      }
    });
    
    return result;
  }, [allRecipes, exclusions, filters, composition, allowCompleteMeal, traceId]);
  
  return filteredRecipes;
}

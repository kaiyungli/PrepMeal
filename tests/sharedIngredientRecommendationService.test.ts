import { beforeEach, describe, expect, it, vi } from 'vitest';
const { range, inFilter, eq, neq, or, select, order } = vi.hoisted(()=>({
  range:vi.fn(),inFilter:vi.fn(),eq:vi.fn(),neq:vi.fn(),or:vi.fn(),select:vi.fn(),order:vi.fn()
}));
vi.mock('@/lib/supabaseServer',()=>({supabaseServer:{
  from:()=>({select:(...args:unknown[])=>{select(...args);return chain();}}),
}}));
function chain() {
  return {
    in:(...args:unknown[])=>{inFilter(...args);return chain();},
    eq:(...args:unknown[])=>{eq(...args);return chain();},
    neq:(...args:unknown[])=>{neq(...args);return chain();},
    or:(...args:unknown[])=>{or(...args);return chain();},
    order:(...args:unknown[])=>{order(...args);return chain();},
    range,
  };
}
import { loadSharedIngredientRecommendations } from '@/features/recipes/services/loadSharedIngredientRecommendations.server';
const anchor={id:'a',slug:'a',ingredients:[{id:'tomato',name:'番茄',category:'vegetable'}]};
const related={pairWith:[],similar:[]};
const row=(recipe_id:string, is_public=true,is_optional=false)=>({recipe_id,ingredient_id:'tomato',is_optional,
  ingredients:{id:'tomato',name:'番茄',slug:'tomato',shopping_category:'vegetable'},
  recipes:{id:recipe_id,slug:recipe_id,name:'菜式 '+recipe_id,is_public}
});
beforeEach(()=>{range.mockReset();inFilter.mockClear();eq.mockClear();neq.mockClear();or.mockClear();select.mockClear();order.mockClear();});
describe('shared ingredient public lookup',()=>{
  it('queries only required exact IDs and rechecks joined public visibility',async()=>{
    range.mockResolvedValueOnce({data:[row('b'),row('private',false),row('optional',true,true)],count:3,error:null});
    const result=await loadSharedIngredientRecommendations(anchor,related);
    expect(result).toEqual([{slug:'b',name:'菜式 b',ingredients:[{id:'tomato',name:'番茄'}]}]);
    expect(inFilter).toHaveBeenCalledWith('ingredient_id',['tomato']);
    expect(neq).toHaveBeenCalledWith('recipe_id','a');
    expect(eq).toHaveBeenCalledWith('recipes.is_public',true);
    expect(or).toHaveBeenCalledWith('is_optional.is.null,is_optional.eq.false');
  });
  it('does not publish a partial response; no lookup for an ineligible anchor',async()=>{
    range.mockResolvedValueOnce({data:[row('b')],count:2,error:null});
    expect(await loadSharedIngredientRecommendations(anchor,related)).toEqual([]);
    expect(await loadSharedIngredientRecommendations({...anchor,ingredients:[]},related)).toEqual([]);
    expect(range).toHaveBeenCalledTimes(1);
  });
  it('paginates and excludes dishes already shown in the navigation cards',async()=>{
    const data=Array.from({length:1000},(_,i)=>row('r'+i));
    range.mockResolvedValueOnce({data,count:1001,error:null}).mockResolvedValueOnce({data:[row('z')],count:1001,error:null});
    const result=await loadSharedIngredientRecommendations(anchor,{pairWith:[{slug:'r0',name:'already'}],similar:[]});
    expect(range.mock.calls).toEqual([[0,999],[1000,1999]]);
    expect(result).toHaveLength(4);
    expect(result.some(r=>r.slug==='r0')).toBe(false);
  });
});

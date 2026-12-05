import { describe, expect, it } from 'vitest';
import { eligibleSharedIngredientIds, selectSharedIngredientRecommendations, type SharedIngredientMatch } from '@/features/recipes/sharedIngredientRecommendations';

const item = (id:string,name:string,category='vegetable',is_optional=false) => ({id,name,category,is_optional});
const current = {id:'a',slug:'a',ingredients:[
  item('tomato','番茄'),item('pork','豬肉碎','meat_seafood'),
  item('same-name-different-id','番茄','vegetable',true),item('salt','鹽','seasoning'),
  item('oil','食油','pantry'),item('rice','白飯','carb'),item('water','水','other'),
  item('spring-onion','蔥'),item('butter','牛油','dairy'),item('tomato','番茄')
]};
const match = (recipeId:string,id:string,name:string,category='vegetable',optional=false,slug=id):SharedIngredientMatch => ({
  recipeId,recipe:{slug:recipeId,name:'菜式 '+recipeId},ingredient:{id,name,slug,category},optional
});

describe('shared-ingredient recommendations',()=>{
  it('prefilters exact required identities using the existing shopping taxonomy',()=>{
    expect(eligibleSharedIngredientIds(current.ingredients)).toEqual(['butter','pork','spring-onion','tomato']);
  });
  it('ranks only verified required ingredient IDs and excludes pantry/optional/staple/water',()=>{
    const rows = [
      match('b','tomato','番茄'),match('b','pork','豬肉碎','meat_seafood'),match('b','tomato','番茄'),
      match('c','tomato','番茄'),match('c','same-name-different-id','番茄'),
      match('d','salt','鹽','seasoning'),match('d','oil','食油','pantry'),
      match('d','rice','白飯','carb'),match('d','water','水','other'),
      match('d','spring-onion','蔥'),match('d','butter','牛油','dairy'),
      match('d','tomato','番茄','vegetable',true),match('e','unrelated','番茄'),
      match('a','tomato','番茄'),match('already-visible','tomato','番茄'),
    ];
    const result=selectSharedIngredientRecommendations(current,rows,['already-visible']);
    expect(result.map(row=>row.slug)).toEqual(['b','c']);
    expect(result[0].ingredients.map(i=>i.id).sort()).toEqual(['pork','tomato']);
    expect(result[1].ingredients).toEqual([{id:'tomato',name:'番茄'}]);
    expect(result).toEqual(selectSharedIngredientRecommendations(current,[...rows].reverse(),['already-visible']));
  });
  it('de-duplicates recipe slugs and caps recommendations at four',()=>{
    const rows=Array.from({length:8},(_,index)=>match(String(index),'tomato','番茄'));
    rows.push({...rows[0],recipeId:'alias'});
    const result=selectSharedIngredientRecommendations(current,rows);
    expect(result).toHaveLength(4);
    expect(new Set(result.map(x=>x.slug)).size).toBe(4);
  });
  it('returns no recommendations when the current recipe has no eligible required IDs',()=>{
    expect(selectSharedIngredientRecommendations({...current,ingredients:[item('salt','鹽','seasoning')]},[match('b','salt','鹽','seasoning')])).toEqual([]);
  });
});

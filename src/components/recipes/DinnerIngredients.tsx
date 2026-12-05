import { useEffect, useId, useState } from 'react';
import type { DinnerCombination } from '@/features/recipes/recipeLinks';
import type { ShoppingListViewModel } from '@/features/shopping-list/types';
import { dinnerRecipeIds, fetchDinnerIngredients } from '@/features/recipes/services/fetchDinnerIngredients';

type Result = { key: string; view?: ShoppingListViewModel; failed?: true };

export default function DinnerIngredients({ dinner }: { dinner: DinnerCombination }) {
  const ids = dinnerRecipeIds(dinner);
  const idsKey = JSON.stringify(ids);
  const selectId = useId();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [servings, setServings] = useState(2);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const key = JSON.stringify([idsKey, servings, attempt]);
  const current = result?.key === key ? result : null;

  useEffect(() => {
    if (!open) return;
    const recipeIds = JSON.parse(idsKey) as string[] | null;
    if (!recipeIds) return;
    const controller = new AbortController();
    fetchDinnerIngredients(recipeIds, servings, controller.signal).then(view => {
      if (!controller.signal.aborted) setResult({ key, view });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key, failed: true });
    });
    return () => controller.abort();
  }, [open, idsKey, servings, key]);

  if (!ids) return null;
  return <div className="mt-3 border-t border-[#E9E0D0] pt-3 text-sm">
    <button type="button" aria-expanded={open} aria-controls={panelId}
      className="min-h-11 rounded-lg border border-[#DDD0B0] px-3 font-medium text-[#9B6035]"
      onClick={() => { setOpen(!open); if (!open) setAttempt(a => a + 1); }}>
      {open ? '收起合併食材' : '查看合併食材'}
    </button>
    {open && <div id={panelId} className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={selectId}>用餐人數</label>
        <select id={selectId} className="min-h-11 rounded-lg border border-[#DDD0B0] bg-white px-3"
          value={servings} onChange={event => { setServings(Number(event.target.value)); setAttempt(a => a + 1); }}>
          {[1,2,3,4,5,6].map(n => <option value={n} key={n}>{n} 人</option>)}
        </select>
      </div>
      <p className="text-xs text-[#66594B]">合計這組食譜的基本材料用量；不包括選配材料、食譜以外另配的主食及毋須購買的清水。家中已有的材料可自行扣除。</p>
      {!current ? <p role="status">正在計算 {servings} 人份材料…</p> :
        current.failed ? <div role="alert"><p>未能取得完整的合併食材，請稍後重試或查看各道食譜。</p>
          <button type="button" className="min-h-11 rounded-lg border px-3 mt-2" onClick={() => setAttempt(a => a + 1)}>重試</button>
        </div> :
        current.view && <div aria-label={`${servings} 人份合併食材`} className="space-y-3">
          <p className="font-semibold">{servings} 人份合併食材</p>
          {current.view.sections.map(section => <div key={section.categoryKey}>
            <h5 className="font-medium text-[#3A2010]">{section.categoryLabel}</h5>
            <ul className="mt-1 space-y-1">
              {section.items.map((item, i) => <li className="flex justify-between gap-3" key={`${item.ingredientId || item.name}:${item.unit || ''}:${i}`}>
                <span>{item.name}</span><span className="shrink-0">{item.quantityText || '用量未列明'}</span>
              </li>)}
            </ul>
          </div>)}
          {current.view.dietaryNotes?.map(note => <p key={note} className="text-xs">{note}</p>)}
        </div>}
    </div>}
  </div>;
}

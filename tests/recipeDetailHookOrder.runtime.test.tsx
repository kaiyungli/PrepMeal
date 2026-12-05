import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import RecipeDetailContent from '@/components/RecipeDetailContent';
import { renderToString } from 'react-dom/server';
import { generatePairingSuggestions } from '@/lib/recipes/recipeGuidance';

vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }));
vi.mock('@/components/ads/AdSlot', () => ({ RecipeDetailInArticleAd: () => null }));
const a = { id: 'qa-hook-a', name: 'Recipe A', ingredients: [{ name: 'Ingredient A', quantity: 1 }], steps: [{ step_no: 1, text: 'Cook A' }] };
const b = { id: 'qa-hook-b', name: 'Recipe B', ingredients: [{ name: 'Ingredient B', quantity: 2 }], steps: [{ step_no: 1, text: 'Cook B' }] };
const frames = new Map<number, FrameRequestCallback>();
let frameId = 0;
const schedule = vi.fn((callback: FrameRequestCallback) => { const id = ++frameId; frames.set(id, callback); return id; });
const cancel = vi.fn((id: number) => { frames.delete(id); });
function flushFrame() {
  act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(0));
  });
}
beforeEach(() => {
  frames.clear(); frameId = 0; vi.clearAllMocks();
  vi.stubGlobal('requestAnimationFrame', schedule);
  vi.stubGlobal('cancelAnimationFrame', cancel);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('recipe detail content hook order and deferred rendering', () => {
  it('does not flash generic reheating advice while cold recipe details are still loading', () => {
    const summary = { ...a, method: 'boiled' };
    const view = render(<RecipeDetailContent recipe={summary} isLoading />);
    expect(screen.getByRole('status', { name: '載入食譜建議' })).toBeTruthy();
    expect(screen.queryByText(/徹底翻熱至滾燙/)).toBeNull();
    expect(screen.queryByRole('heading', { name: '💡 烹飪貼士' })).toBeNull();
    view.rerender(<RecipeDetailContent recipe={{ ...summary, served_cold: true }} isLoading={false} />);
    expect(screen.queryByRole('status', { name: '載入食譜建議' })).toBeNull();
    expect(screen.getByText(/保持冷藏/)).toBeTruthy();
    expect(screen.queryByText(/徹底翻熱至滾燙/)).toBeNull();
    view.rerender(<RecipeDetailContent recipe={summary} isLoading={false} />);
    expect(screen.getByText(/徹底翻熱至滾燙/)).toBeTruthy();
  });
  it('renders the same specific guidance in server HTML and the deferred modal content', () => {
    const recipe = { ...a, meal_role: 'protein_main', method: 'steamed', cooking_tips: ['蛋液過篩後才倒進淺碟。', '碟面蓋耐熱碟，避免倒汗水滴入。'],
      pairing_suggestions: ['配清炒菜心，按需要加飯。'], editorial_sources: [{ title: 'Cooking reference', url: 'https://www.cfs.gov.hk/' }] };
    const html = renderToString(<RecipeDetailContent recipe={recipe} deferHeavySections={false} />);
    expect(html).toContain(recipe.cooking_tips[0]);
    expect(html).toContain(generatePairingSuggestions(recipe)[0]);
    expect(html).not.toContain(recipe.pairing_suggestions[0]);
    render(<RecipeDetailContent recipe={recipe} />);
    expect(screen.getByText(recipe.cooking_tips[0])).toBeTruthy();
    expect(screen.getByText(generatePairingSuggestions(recipe)[0])).toBeTruthy();
    expect(screen.queryByText(recipe.pairing_suggestions[0])).toBeNull();
    expect(screen.queryByText(/水滾後才放入食材/)).toBeNull();
    const source = screen.getByRole('link', { name: 'Cooking reference' });
    expect(source.getAttribute('href')).toBe('https://www.cfs.gov.hk/');
    expect(source.getAttribute('rel')).toBe('noopener noreferrer');
  });
  it('shows exact cooking fractions, optional markers and preparation notes', () => {
    render(<RecipeDetailContent recipe={{ ...a, ingredients: [
      { name: '洋蔥', quantity: 0.125, unit: 'pc', prep_note: '切幼絲' },
      { name: '雞蛋', quantity: 0.5, unit: 'egg', is_optional: true, prep_note: '03-01：打勻備用' },
    ] }} />);
    flushFrame();
    expect(screen.getByText(/^1\/8 /)).toBeTruthy();
    expect(screen.getByText(/^1\/2 /)).toBeTruthy();
    expect(screen.getAllByText('選配')).toHaveLength(1);
    expect(screen.getByText('切幼絲')).toBeTruthy();
    expect(screen.getByText('打勻備用')).toBeTruthy();
    expect(screen.queryByText(/03-01/)).toBeNull();
  });
  it.each(['g', { code: 'g' }, { code: 'g', name: 'gram' }])('renders a meaningful localized unit for %j', unit => {
    render(<RecipeDetailContent recipe={{ ...a, ingredients: [{ name: '食材', quantity: 150, unit }] }} />);
    flushFrame();
    expect(screen.getByText('150 克')).toBeTruthy();
  });
  it('shows servings, estimate, sources and allergens in the shared detail content', () => {
    render(<RecipeDetailContent recipe={{ ...a, base_servings: 2, nutrition_is_estimate: true,
      nutrition_notes: ['品牌有所不同'], allergens: ['crustaceans', 'soy'], allergen_note: '請核對包裝',
      source_attribution: { website: 'Just One Cookbook', author: '作者', url: 'https://www.justonecookbook.com/', note: '家常改編' },
    }} />);
    flushFrame();
    expect(screen.getByText('原方 2 人份')).toBeTruthy();
    expect(screen.getByText('🥬 食材（2 人份總量）')).toBeTruthy();
    expect(screen.getByText('📊 營養資料（每人份）')).toBeTruthy();
    expect(screen.getByText('營養數值為估算，僅供參考。')).toBeTruthy();
    expect(screen.queryByText('品牌有所不同')).toBeNull();
    expect(screen.getByRole('link', { name: 'Just One Cookbook' }).getAttribute('href')).toBe('https://www.justonecookbook.com/');
    expect(screen.getByText('材料涉及：甲殼類、黃豆')).toBeTruthy();
    expect(screen.getByText('家常改編')).toBeTruthy();
  });

  it('renders canonical method, role and food safety guidance in the actual detail view', () => {
    render(<RecipeDetailContent recipe={{ ...a, method: 'steamed', meal_role: 'veg_side' }} />);
    flushFrame();
    expect(screen.getByText(/水滾後才放入食材/)).toBeTruthy();
    expect(screen.getByText(/可搭配豆腐、蛋、魚或肉類主菜/)).toBeTruthy();
    expect(screen.getByText(/兩小時內放進攝氏4度或以下/)).toBeTruthy();
    expect(screen.getByText(/只翻熱一次/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '參考：食物安全中心剩食處理指引' }).getAttribute('href')).toContain('cfs.gov.hk');
    expect(screen.queryByText(/自然冷卻|等油出煙/)).toBeNull();
  });

  it('shows actual incomplete recipe data clearly without inventing attribution', () => {
    render(<RecipeDetailContent recipe={{ ...a, data_quality_notes: ['材料表缺主材料，份量待核。'] }} />);
    flushFrame();
    expect(screen.getByText('烹調前須知')).toBeTruthy();
    expect(screen.getByText('材料表缺主材料，份量待核。')).toBeTruthy();
    expect(screen.queryByText('食譜來源')).toBeNull();
  });
  it('empty → recipe renders without React hook-order errors', () => {
    const view = render(<RecipeDetailContent recipe={null} />);
    expect(view.container.textContent).toBe('');
    expect(frames.size).toBe(0);
    view.rerender(<RecipeDetailContent recipe={a} />);
    flushFrame();
    expect(screen.getByRole('heading', { name: a.name })).toBeTruthy();
    expect(screen.getByText('Ingredient A')).toBeTruthy();
    expect(screen.getByText('Cook A')).toBeTruthy();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('recipe → empty → another recipe keeps the same hook order', () => {
    const view = render(<RecipeDetailContent recipe={a} />);
    flushFrame();
    view.rerender(<RecipeDetailContent recipe={null} />);
    expect(view.container.textContent).toBe('');
    view.rerender(<RecipeDetailContent recipe={b} />);
    flushFrame();
    expect(screen.queryByText('Ingredient A')).toBeNull();
    expect(screen.getByText('Ingredient B')).toBeTruthy();
    expect(screen.getByText('Cook B')).toBeTruthy();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('clearing the recipe cancels its pending frame and schedules no empty frame', () => {
    const view = render(<RecipeDetailContent recipe={a} />);
    expect(frames.size).toBe(1);
    view.rerender(<RecipeDetailContent recipe={null} />);
    expect(frames.size).toBe(0);
    expect(cancel).toHaveBeenCalledWith(1);
    flushFrame();
    expect(view.container.textContent).toBe('');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('rapid A → B cancels the A frame and renders only B sections', () => {
    const view = render(<RecipeDetailContent recipe={a} />);
    view.rerender(<RecipeDetailContent recipe={b} />);
    expect(cancel).toHaveBeenCalledWith(1);
    expect(frames.size).toBe(1);
    flushFrame();
    expect(screen.queryByText('Cook A')).toBeNull();
    expect(screen.getByText('Cook B')).toBeTruthy();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('loading skeleton changes to full detail without changing the recipe ID', () => {
    const view = render(<RecipeDetailContent recipe={a} isLoading />);
    flushFrame();
    expect(screen.queryByText('Ingredient A')).toBeNull();
    view.rerender(<RecipeDetailContent recipe={a} isLoading={false} />);
    expect(screen.getByText('Ingredient A')).toBeTruthy();
    expect(screen.getByText('Cook A')).toBeTruthy();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('Strict Mode empty → recipe leaves one active frame and cleans up on unmount', () => {
    const view = render(<RecipeDetailContent recipe={null} />, { reactStrictMode: true });
    expect(frames.size).toBe(0);
    view.rerender(<RecipeDetailContent recipe={a} />);
    expect(frames.size).toBe(1);
    view.unmount();
    expect(frames.size).toBe(0);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('favorite action still works after an empty-to-recipe transition', () => {
    const favorite = vi.fn();
    const view = render(<RecipeDetailContent recipe={null} onFavoriteClick={favorite} />);
    view.rerender(<RecipeDetailContent recipe={a} onFavoriteClick={favorite} />);
    flushFrame();
    fireEvent.click(screen.getByRole('button'));
    expect(favorite).toHaveBeenCalledTimes(1);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('reopening the same recipe still defers heavy sections until its new frame', () => {
    const view = render(<RecipeDetailContent recipe={a} />);
    flushFrame();
    view.rerender(<RecipeDetailContent recipe={null} />);
    view.rerender(<RecipeDetailContent recipe={a} />);
    expect(screen.queryByText('Ingredient A')).toBeNull();
    expect(frames.size).toBe(1);
    flushFrame();
    expect(screen.getByText('Ingredient A')).toBeTruthy();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('a cancelled stale frame cannot hide the current recipe sections', () => {
    const view = render(<RecipeDetailContent recipe={a} />);
    const oldCallback = frames.get(1)!;
    view.rerender(<RecipeDetailContent recipe={b} />);
    flushFrame();
    act(() => oldCallback(0));
    expect(screen.getByText('Ingredient B')).toBeTruthy();
    expect(screen.getByText('Cook B')).toBeTruthy();
    expect(screen.queryByText('Ingredient A')).toBeNull();
    expect(console.error).not.toHaveBeenCalled();
  });
});

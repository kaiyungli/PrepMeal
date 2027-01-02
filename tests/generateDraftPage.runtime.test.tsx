import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import GeneratePage from '@/pages/generate';
import { renderToString } from 'react-dom/server';
import type { ReactNode } from 'react';
import { TRANSFER_KEY, draftKey, encodeDraft, parseDraft, type DraftSnapshot } from '@/features/generate/draftStore';

const state = vi.hoisted(() => ({ mixed: false, user: { id: 'A' } as { id: string } | null, loading: false, notice: vi.fn(), query: {} as Record<string, string>, save: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: state.user, loading: state.loading, isAuthenticated: !!state.user, getAccessToken: async () => 'test-token' }) }));
vi.mock('next/router', () => ({ useRouter: () => ({ isReady: true, query: state.query, replace: vi.fn().mockResolvedValue(true) }) }));
vi.mock('@/features/generate/services/saveGeneratedPlan', () => ({ saveGeneratedPlan: (...args: unknown[]) => state.save(...args) }));
vi.mock('next/head', () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/components/layout/Header', () => ({ default: () => null }));
vi.mock('@/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/features/layout/hooks/useHeaderController', () => ({ useHeaderController: () => ({}) }));
vi.mock('@/components/RecipeDetailModal', () => ({ default: () => null }));
vi.mock('@/components/ShoppingListModal', () => ({ default: () => null }));
vi.mock('@/components/ui/Toast', () => ({ default: () => null, useToast: () => ({ toast: null, showToast: state.notice }) }));
vi.mock('@/features/generate/services/fetchAvailableRecipes', () => ({ fetchAvailableRecipes: async () => [{
  id: 'a', name: '帳戶A晚餐', meal_role: 'complete_meal', is_complete_meal: true, cuisine: 'chinese',
  protein: ['chicken'], primary_protein: 'chicken', diet: [], flavor: [], total_time_minutes: 20,
}, ...(state.mixed ? [
  { id: 'side', name: '菜心', meal_role: 'veg_side', diet: ['vegetarian'], primary_protein: 'vegetarian' },
  { id: 'fish-side', name: '魚露炒椰菜', meal_role: 'veg_side', diet: [], primary_protein: 'fish' },
  { id: 'main', name: '蒸豆腐', meal_role: 'protein_main', diet: ['vegetarian'], primary_protein: 'tofu' },
] : [])] }));
const snapshot: DraftSnapshot = { weeklyPlan: { mon: ['a'] }, lockedSlots: { 'mon-0': true }, notices: [],
  preferences: { daysPerWeek: 3, dailyComposition: 'complete_meal', servings: 4, allowCompleteMeal: true,
    budget: 'normal', ingredientReuse: 'normal', exclusions: [], filters: { cuisine: [], dish_type: [], protein: [], method: [], speed: [], difficulty: [], diet: [], flavor: [] } } };
beforeEach(() => {
  state.mixed = false; localStorage.clear(); sessionStorage.clear(); state.user = { id: 'A' }; state.loading = false; state.query = {};
  state.save.mockReset().mockResolvedValue({ success: true });
  localStorage.setItem(draftKey('user:A'), encodeDraft('user:A', snapshot));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('real generate page draft integration', () => {
  it('clears meals and locks without losing exclusions, filters or household settings', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const preferences = { ...snapshot.preferences, exclusions: ['beef'],
      filters: { ...snapshot.preferences.filters, protein: ['chicken'] } };
    localStorage.setItem(draftKey('user:A'), encodeDraft('user:A', { ...snapshot, preferences }));
    render(<GeneratePage />);
    fireEvent.click(await screen.findByRole('button', { name: '清空餐單' }));
    await waitFor(() => {
      const stored = parseDraft(localStorage.getItem(draftKey('user:A')), 'user:A');
      if (stored.status !== 'ok') throw Error('missing draft');
      expect(stored.draft.snapshot.preferences).toMatchObject(preferences);
      expect(stored.draft.snapshot.lockedSlots).toEqual({});
      expect(Object.values(stored.draft.snapshot.weeklyPlan).flat().filter(Boolean)).toEqual([]);
    });
    expect((screen.getByRole('checkbox', { name: '唔食牛肉' }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '一鍵生成' }));
    expect(await screen.findByRole('heading', { name: '帳戶A晚餐' })).toBeTruthy();
  });

  it('requires explicit reset even after all recipes are hidden, and allows filter recovery', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<GeneratePage />);
    fireEvent.click(await screen.findByRole('button', { name: '修改設定' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '唔食牛肉' }));
    fireEvent.click(screen.getByText(/更多篩選/));
    fireEvent.click(screen.getByRole('button', { name: '素食' }));
    expect(screen.queryByText(/請重新生成餐單/)).toBeNull();
    expect(screen.getByRole('button', { name: '清空餐單' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '調整篩選條件' }));
    expect(document.activeElement).toBe(screen.getByRole('group', { name: '調整餐單篩選' }));
    const reset = screen.getByRole('button', { name: '重設所有設定' });
    fireEvent.click(reset);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('飲食限制'));
    expect((screen.getByRole('checkbox', { name: '唔食牛肉' }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(reset);
    expect((screen.getByRole('checkbox', { name: '唔食牛肉' }) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByRole('combobox', { name: '用餐人數' }) as HTMLSelectElement).value).toBe('2');
    expect(screen.queryByText('帳戶A晚餐')).toBeNull();
  });

  it('opens and focuses settings after accepting homepage preferences, retaining draft meals', async () => {
    state.query = { source: 'home', days: '5', servings: '1', intent: 'preferences' };
    render(<GeneratePage />);
    const apply = await screen.findByRole('button', { name: '套用人數及日數' });
    expect(screen.getByRole('button', { name: '修改設定' }).getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(apply);
    await waitFor(() => expect(screen.getByRole('button', { name: '收起設定' }).getAttribute('aria-expanded')).toBe('true'));
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '5天' }));
    expect((screen.getByRole('combobox', { name: '用餐人數' }) as HTMLSelectElement).value).toBe('1');
    expect(screen.getByRole('heading', { name: '帳戶A晚餐' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '收起設定' }));
    expect(screen.getByRole('button', { name: '修改設定' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps the default naming behavior for old drafts without a custom name', async () => {
    render(<GeneratePage />);
    await waitFor(() => expect((screen.getByRole('button', { name: /^保存$/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /^保存$/ }));
    expect((screen.getByRole('textbox', { name: '餐單名稱' }) as HTMLInputElement).value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: '保存餐單' }));
    await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
    expect(state.save.mock.calls[0][0].name).toMatch(/^4人 3日餐單 /);
  });

  it('keeps the entered name through guest login, dialog reopening and the saved request', async () => {
    state.user = null;
    localStorage.setItem(draftKey('guest'), encodeDraft('guest', snapshot));
    const guest = render(<GeneratePage />);
    await waitFor(() => expect((screen.getByRole('button', { name: /^保存$/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /^保存$/ }));
    fireEvent.change(screen.getByRole('textbox', { name: '餐單名稱' }), { target: { value: '下週五日晚餐' } });
    // Capture the real login handoff, stopping before jsdom navigation.
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      setItem.call(this, key, value);
      if (this === sessionStorage && key === TRANSFER_KEY) throw new Error('stop before navigation');
    });
    fireEvent.click(screen.getByRole('button', { name: '保存餐單' }));
    await waitFor(() => expect(sessionStorage.getItem(TRANSFER_KEY)).not.toBeNull());
    const transfer = JSON.parse(sessionStorage.getItem(TRANSFER_KEY)!);
    guest.unmount();
    vi.restoreAllMocks();
    state.user = { id: 'A' }; state.query = { resumeDraft: transfer.nonce };
    const signedIn = render(<GeneratePage />);
    await waitFor(() => expect(screen.getByText(/已接續登入前的草稿/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /^保存$/ }));
    expect((screen.getByRole('textbox', { name: '餐單名稱' }) as HTMLInputElement).value).toBe('下週五日晚餐');
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    fireEvent.click(screen.getByRole('button', { name: /^保存$/ }));
    expect((screen.getByRole('textbox', { name: '餐單名稱' }) as HTMLInputElement).value).toBe('下週五日晚餐');
    fireEvent.click(screen.getByRole('button', { name: '保存餐單' }));
    await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
    expect(state.save.mock.calls[0][0].name).toBe('下週五日晚餐');
    signedIn.unmount();
    render(<GeneratePage />);
    await waitFor(() => expect((screen.getByRole('button', { name: /^保存$/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /^保存$/ }));
    expect((screen.getByRole('textbox', { name: '餐單名稱' }) as HTMLInputElement).value).toBe('下週五日晚餐');
  });

  it('renders public purpose and steps on the server while auth is unresolved, without reading a private draft', () => {
    state.loading = true;
    const readStorage = vi.spyOn(Storage.prototype, 'getItem');
    const html = renderToString(<GeneratePage />);
    expect(html).toContain('先安排幾日晚餐，再集中一至兩次買餸');
    expect(html).toContain('揀日數同人數');
    expect(html).toContain('保存到帳戶需登入');
    expect(html).toContain('兩人晚餐點樣合併買餸？');
    expect(html).toContain('兩人份合計就是500克');
    expect(html).toContain('餐式組合點揀？');
    expect(html).toContain('由排餐到分兩次買餸');
    expect(html).toContain('href="/meal-plan-example"');
    expect(html).toContain('href="/7-day-dinner-plan"');
    expect(html).toContain('href="/hong-kong-market-shopping-guide"');
    expect(html).toContain('href="/recipes"');
    expect(html).toContain('不會改動你目前的餐單草稿');
    expect(html).toContain('<title>一週晚餐餐單生成器 | 今晚食乜</title>');
    expect(html).toContain('rel="canonical" href="https://eatwhathk.com/generate"');
    expect(html).toContain('name="description"');
    expect(html).not.toContain('noindex');
    expect(html).not.toContain('帳戶A晚餐');
    expect(html).not.toContain('一鍵生成');
    expect(readStorage).not.toHaveBeenCalled();
  });

  it('keeps public content visible and unmounts private controls while auth is checked again', async () => {
    const { rerender } = render(<GeneratePage />);
    await waitFor(() => expect(screen.getAllByText('帳戶A晚餐').length).toBeGreaterThan(0));
    state.loading = true;
    rerender(<GeneratePage />);
    expect(screen.getByRole('heading', { name: '一週餐單', level: 1 })).toBeTruthy();
    expect(screen.getByRole('list', { name: '安排餐單步驟' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '查看完整五晚餐單與兩次採購清單' })).toBeTruthy();
    expect(screen.queryByText('帳戶A晚餐')).toBeNull();
    expect(screen.queryByRole('button', { name: /^保存$/ })).toBeNull();
    state.user = null; state.loading = false;
    rerender(<GeneratePage />);
    await waitFor(() => expect(screen.getByText('已選擇 0 餐')).toBeTruthy());
    expect(screen.queryByText('帳戶A晚餐')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('rehydrates the real controller and page, including servings and lock', async () => {
    render(<GeneratePage />);
    await waitFor(() => expect(screen.getAllByText('帳戶A晚餐').length).toBeGreaterThan(0));
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('4');
    expect(screen.getByRole('button', { name: '解鎖' })).toBeTruthy();
    expect(screen.getByText(/已還原草稿/)).toBeTruthy();
    expect(screen.getByText(/除已鎖定菜式外，只有 0 道可用完整餐，不足以填滿 2 個完整餐位/)).toBeTruthy();
    expect(screen.getAllByText('欠一道完整餐')).toHaveLength(2);
  });

  it('fills just the selected gap and updates its persistent role label and supply warning', async () => {
    render(<GeneratePage />);
    await waitFor(() => expect(screen.getByRole('button', { name: '解鎖' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '第二天第1道：添加完整餐' }));
    expect(screen.getAllByText('帳戶A晚餐')).toHaveLength(2);
    expect(screen.getAllByText('欠一道完整餐')).toHaveLength(1);
    expect(screen.getByRole('button', { name: '解鎖' })).toBeTruthy();
    // Unlocking changes the next generation's demand without changing the plan.
    fireEvent.click(screen.getByRole('button', { name: '解鎖' }));
    expect(screen.getByText(/只有 1 道可用完整餐，不足以填滿 3 個完整餐位/)).toBeTruthy();
    expect(screen.getAllByText('帳戶A晚餐')).toHaveLength(2);
  });

  it('hides A data immediately when switching accounts or logging out', async () => {
    const { rerender } = render(<GeneratePage />);
    await waitFor(() => expect(screen.getAllByText('帳戶A晚餐').length).toBeGreaterThan(0));
    state.user = { id: 'B' }; rerender(<GeneratePage />);
    expect(screen.queryByText('帳戶A晚餐')).toBeNull();
    await waitFor(() => expect(screen.getByText('已選擇 0 餐')).toBeTruthy());
    state.user = null; rerender(<GeneratePage />);
    expect(screen.queryByText('帳戶A晚餐')).toBeNull();
  });

  it('requires confirmation before clearing and persists the confirmed empty draft', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<GeneratePage />);
    await waitFor(() => expect(screen.getAllByText('帳戶A晚餐').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: '清空餐單' }));
    expect(screen.getAllByText('帳戶A晚餐').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: '清空餐單' }));
    expect(confirm).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByText('帳戶A晚餐')).toBeNull());
    const stored = parseDraft(localStorage.getItem(draftKey('user:A')), 'user:A');
    expect(stored.status).toBe('ok');
    if (stored.status === 'ok') expect(Object.values(stored.draft.snapshot.weeklyPlan).flat().filter(Boolean)).toEqual([]);
  });

  it('blocks removing a locked slot in UI and adds newly selected recipes unlocked after unlock and remove', async () => {
    render(<GeneratePage />);
    await waitFor(() => expect(screen.getByRole('button', { name: '解鎖' })).toBeTruthy());

    expect((screen.getByRole('button', { name: '換一道' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('第一天第1道更多操作'));
    const removeWhileLocked = screen.getByRole('button', { name: '移除' }) as HTMLButtonElement;
    expect(removeWhileLocked.disabled).toBe(true);
    fireEvent.click(removeWhileLocked);
    expect(screen.getAllByText('欠一道完整餐')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '解鎖' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '解鎖' }));
    expect((screen.getByRole('button', { name: '換一道' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: '移除' }) as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: '移除' }));
    expect(screen.getAllByText('欠一道完整餐')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: '解鎖' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '第一天第1道：添加完整餐' }));
    expect(screen.getAllByText('欠一道完整餐')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '鎖定' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('button', { name: '解鎖' })).toBeNull();
  });
});

it('keeps a conflicting locked draft out of the grid, shopping and save on restore', async () => {
  const preferences = { ...snapshot.preferences, filters: { ...snapshot.preferences.filters, diet: ['vegetarian', 'high_protein'] } };
  localStorage.setItem(draftKey('user:A'), encodeDraft('user:A', { ...snapshot, preferences }));
  render(<GeneratePage />);
  expect(await screen.findByText(/已隱藏不符合飲食限制/)).toBeTruthy();
  expect(screen.queryByText('帳戶A晚餐')).toBeNull();
  for (const name of ['購物清單', '保存', '一鍵生成']) {
    expect((screen.getByRole('button', { name }) as HTMLButtonElement).disabled).toBe(true);
  }
  expect(screen.getByText(/系統不會自動放寬飲食限制/)).toBeTruthy();
});

it('preserves the no-beef choice in the saved shopping progress', async () => {
  const preferences = { ...snapshot.preferences, exclusions: ['beef'] };
  localStorage.setItem(draftKey('user:A'), encodeDraft('user:A', { ...snapshot, preferences }));
  render(<GeneratePage />);
  await waitFor(() => expect((screen.getByRole('button', { name: /^保存$/ }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole('button', { name: /^保存$/ }));
  fireEvent.click(screen.getByRole('button', { name: '保存餐單' }));
  await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
  expect(state.save.mock.calls[0][0].shopping_progress.excludeBeef).toBe(true);
});

it('blocks a restored side-only dinner even when a replacement main is available', async () => {
  state.mixed = true;
  const draft = { ...snapshot, weeklyPlan: { mon: ['a', 'side'] }, preferences: {
    ...snapshot.preferences, dailyComposition: 'meat_veg' as const,
    filters: { ...snapshot.preferences.filters, diet: ['vegetarian'] },
  } };
  localStorage.setItem(draftKey('user:A'), encodeDraft('user:A', draft));
  render(<GeneratePage />);
  await screen.findByRole('heading', { name: '菜心' });
  const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
  expect(button('一鍵生成').disabled).toBe(false);
  expect(button('購物清單').disabled).toBe(true);
  expect(button('保存').disabled).toBe(true);
  expect(screen.getByText(/第1天欠主菜或完整餐/)).toBeTruthy();
  fireEvent.click(button('一鍵生成'));
  await screen.findByRole('heading', { name: '蒸豆腐' });
  expect(button('購物清單').disabled).toBe(false);
  expect(button('保存').disabled).toBe(false);
});

it('shops and saves only the visible main when a side is restricted and no new recipes match', async () => {
  state.mixed = true;
  const draft = { ...snapshot, weeklyPlan: { mon: ['main', 'fish-side'] }, preferences: {
    ...snapshot.preferences, dailyComposition: 'meat_veg' as const,
    filters: { ...snapshot.preferences.filters, diet: ['vegetarian'] },
  } };
  localStorage.setItem(draftKey('user:A'), encodeDraft('user:A', draft));
  const http = vi.fn().mockResolvedValue({ ok: true, json: async () => ({
    pantry: [], toBuy: [], byRecipe: [], summary: { pantryCount: 0, toBuyCount: 0, sectionCount: 0 },
  }) });
  vi.stubGlobal('fetch', http);
  render(<GeneratePage />);
  await screen.findByRole('heading', { name: '蒸豆腐' });
  const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
  fireEvent.click(button('修改設定'));
  fireEvent.click(button('雞'));
  expect(screen.queryByText('魚露炒椰菜')).toBeNull();
  expect(button('一鍵生成').disabled).toBe(true);
  expect(button('購物清單').disabled).toBe(false);
  expect(button('保存').disabled).toBe(false);
  fireEvent.click(button('購物清單'));
  await waitFor(() => expect(http).toHaveBeenCalledWith('/api/shopping-list', expect.anything()));
  const request = http.mock.calls.find(([url]) => url === '/api/shopping-list');
  expect(JSON.parse(request?.[1].body).recipeIds).toEqual(['main']);
  fireEvent.click(button('保存'));
  fireEvent.click(button('保存餐單'));
  await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
  expect(state.save.mock.calls[0][0].items.map((item: { recipe_id: string }) => item.recipe_id)).toEqual(['main']);
});

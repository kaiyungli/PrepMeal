// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import WeeklyPlanGrid from '@/components/generate/WeeklyPlanGrid';

vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => createElement('img', { alt }) }));
vi.mock('@/features/recipes/services/recipeDetailClientCache', () => ({ prefetchRecipeDetail: vi.fn() }));
afterEach(cleanup);

function setup(locked = false) {
  const recipe = { id: 'recipe-1', name: '南瓜鮮菇雞絲飯', image_url: '/recipe.jpg' };
  const props = {
    weeklyPlan: { mon: [recipe] }, lockedSlots: { 'mon-0': locked }, daysPerWeek: 3,
    dishesPerDay: 1, dailyComposition: 'complete_meal', onRecipeClick: vi.fn(),
    onReplace: vi.fn(), onLock: vi.fn(), onUnlock: vi.fn(), onRemove: vi.fn(), onAddRandom: vi.fn(),
  };
  render(createElement(WeeklyPlanGrid, props));
  return { ...props, recipe };
}

describe('generated meal card interactions', () => {
  it('opens recipe details with the keyboard and replaces only the selected slot', () => {
    const props = setup();
    fireEvent.keyDown(screen.getByRole('button', { name: props.recipe.name }), { key: 'Enter' });
    expect(props.onRecipeClick).toHaveBeenCalledWith(props.recipe);
    fireEvent.click(screen.getByRole('button', { name: '換一道' }));
    expect(props.onReplace).toHaveBeenCalledWith('mon', 0);
  });
  it('keeps lock state explicit near the action bar, blocks replace and remove, and routes unlock to the selected slot', () => {
    const props = setup(true);
    const unlock = screen.getByRole('button', { name: '解鎖' });
    const replace = screen.getByRole('button', { name: '換一道' }) as HTMLButtonElement;
    expect(unlock.getAttribute('aria-pressed')).toBe('true');
    expect(unlock.className).toContain('bg-[#9B6035]');
    expect(screen.getByText('已鎖定・重新生成時會保留此菜式，解鎖後可更換或移除')).toBeTruthy();
    expect(replace.disabled).toBe(true);
    fireEvent.click(replace);
    expect(props.onReplace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('第一天第1道更多操作'));
    const remove = screen.getByRole('button', { name: '移除' }) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    fireEvent.click(remove);
    expect(props.onRemove).not.toHaveBeenCalled();
    fireEvent.click(unlock);
    expect(props.onUnlock).toHaveBeenCalledWith('mon', 0);
    expect(props.onLock).not.toHaveBeenCalled();
  });
  it('hides the locked hint and keeps replace, remove, and lock controls ready when unlocked', () => {
    const props = setup(false);
    const lock = screen.getByRole('button', { name: '鎖定' });
    const replace = screen.getByRole('button', { name: '換一道' }) as HTMLButtonElement;
    expect(lock.getAttribute('aria-pressed')).toBe('false');
    expect(lock.className).not.toContain('bg-[#9B6035]');
    expect(screen.queryByText('已鎖定・重新生成時會保留此菜式，解鎖後可更換或移除')).toBeNull();
    expect(replace.disabled).toBe(false);
    fireEvent.click(screen.getByLabelText('第一天第1道更多操作'));
    expect((screen.getByRole('button', { name: '移除' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(lock);
    expect(props.onLock).toHaveBeenCalledWith('mon', 0);
    expect(props.onUnlock).not.toHaveBeenCalled();
  });
  it('reveals removal through more actions and preserves the add-to-gap callback', () => {
    const props = setup();
    const more = screen.getByLabelText('第一天第1道更多操作');
    const disclosure = more.closest('details')!;
    expect(disclosure.open).toBe(false);
    fireEvent.click(more);
    expect(disclosure.open).toBe(true);
    // Menu overlays the card instead of taking a new flex row below the ellipsis.
    expect(disclosure.className).toContain('relative');
    const remove = screen.getByRole('button', { name: '移除' });
    expect(remove.parentElement?.className).toContain('absolute');
    expect(remove.parentElement?.className).toContain('bottom-full');
    expect(remove.parentElement?.className).toContain('right-0');
    fireEvent.click(remove);
    expect(props.onRemove).toHaveBeenCalledWith('mon', 0);
    fireEvent.click(screen.getByRole('button', { name: '第二天第1道：添加完整餐' }));
    expect(props.onAddRandom).toHaveBeenCalledWith('tue', 0);
  });
});

describe('relative meal days across calendar boundaries', () => {
  it.each([
    ['Sunday', '2026-11-01T12:00:00+08:00'],
    ['year end', '2026-12-31T12:00:00+08:00'],
    ['new year', '2027-01-01T12:00:00+08:00'],
  ])('keeps seven meal slots independent of the calendar on %s', (_label, instant) => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(instant));
      const callbacks = {
        onRecipeClick: vi.fn(), onReplace: vi.fn(), onLock: vi.fn(),
        onUnlock: vi.fn(), onRemove: vi.fn(), onAddRandom: vi.fn(),
      };
      render(createElement(WeeklyPlanGrid, {
        weeklyPlan: {}, lockedSlots: {}, daysPerWeek: 7, dishesPerDay: 1,
        dailyComposition: 'complete_meal', ...callbacks,
      }));
      for (let day = 1; day <= 7; day++) {
        expect(screen.getByText(['第一天', '第二天', '第三天', '第四天', '第五天', '第六天', '第七天'][day - 1])).toBeTruthy();
      }
      fireEvent.click(screen.getByRole('button', { name: '第七天第1道：添加完整餐' }));
      expect(callbacks.onAddRandom).toHaveBeenCalledWith('sun', 0);
      expect(callbacks.onAddRandom).toHaveBeenCalledTimes(1);
    } finally {
      cleanup();
      vi.useRealTimers();
    }
  });
});

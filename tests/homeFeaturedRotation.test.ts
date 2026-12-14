import { describe, expect, it } from 'vitest';
import { createHomeSelectionStore, type StorageLike } from '@/features/home/homeSelection';

function store(initial: Record<string, string> = {}, blocked = false): StorageLike {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => {
      if (blocked) throw Error('blocked');
      return data.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (blocked) throw Error('blocked');
      data.set(key, value);
    },
  };
}

function browser(session = store(), local = store(), navigation = 'navigate') {
  return createHomeSelectionStore({
    isBrowser: true,
    sessionStorage: session,
    localStorage: local,
    getNavigationType: () => navigation,
  });
}

const pool = Array.from({ length: 12 }, (_, i) => `recipe-${i}`);
const key = 'prepmeal:home-featured:v1';

describe('featured recipes have a document lifetime, not a render/focus lifetime', () => {
  it('adopts SSR default on cold first visit, then chooses a disjoint group on reload and in a new tab', () => {
    const session = store(), local = store();
    const first = browser(session, local).select('featured', pool);
    expect(first).toEqual(pool.slice(0, 3));
    const reload = browser(session, local, 'reload').select('featured', pool);
    expect(new Set(first).size).toBe(3);
    expect(new Set(reload).size).toBe(3);
    expect(reload.filter(slug => first.includes(slug))).toHaveLength(0);
    const newTab = browser(store({ [key]: JSON.stringify(reload) }), local).select('featured', pool);
    expect(newTab.filter(slug => reload.includes(slug))).toHaveLength(0);
    const freshTab = browser(store(), local).select('featured', pool);
    expect(freshTab.filter(slug => newTab.includes(slug))).toHaveLength(0);
  });

  it('keeps the same group on rerenders, client return, and browser back even if the pool order changes', () => {
    const session = store(), local = store();
    const b = browser(session, local);
    const first = b.select('featured', pool);
    const rotated = browser(session, local, 'reload');
    const chosen = rotated.select('featured', pool);
    for (let i = 0; i < 10; i++) {
      expect(rotated.select('featured', pool.slice().reverse())).toEqual(chosen);
      expect(rotated.getInitial('featured', pool.slice().reverse())).toEqual(chosen);
    }
    expect(browser(session, store(), 'back_forward').select('featured', pool)).toEqual(chosen);
    expect(chosen).not.toEqual(first);
  });

  it.each([0, 1, 2, 3, 4, 5])('handles %i candidates without duplicate cards or an impossible retry loop', count => {
    const session = store(), local = store(), small = pool.slice(0, count);
    const first = browser(session, local).select('featured', small);
    const second = browser(session, local, 'reload').select('featured', small);
    expect(new Set(second).size).toBe(Math.min(3, count));
    if (count > 3) expect(second.slice().sort()).not.toEqual(first.slice().sort());
  });

  it('recovers from corrupt/blocked storage and a vanished selected recipe, and rotates on reload even without storage', () => {
    const b = browser(store({}, true), store({}, true), 'reload');
    const first = b.select('featured', pool);
    expect(first).toHaveLength(3);
    expect(first.filter(slug => pool.slice(0, 3).includes(slug))).toHaveLength(0);
    expect(b.select('featured', pool)).toEqual(first);
    const replacement = b.select('featured', pool.filter(slug => slug !== first[0]));
    expect(replacement).toHaveLength(3);
    expect(replacement).not.toContain(first[0]);
    expect(browser(store({ [key]: 'invalid json' })).select('featured', pool)).toHaveLength(3);
  });

  it('always returns the SSR default for initial hydration before select runs in the browser', () => {
    const session = store({ [key]: JSON.stringify(['recipe-9', 'recipe-10', 'recipe-11']) });
    const b = browser(session, store(), 'back_forward');
    expect(b.getInitial('featured', pool)).toEqual(['recipe-0', 'recipe-1', 'recipe-2']);
    expect(b.select('featured', pool)).toEqual(['recipe-9', 'recipe-10', 'recipe-11']);
    expect(b.getInitial('featured', pool)).toEqual(['recipe-9', 'recipe-10', 'recipe-11']);
  });
});

describe('the shared picker has independent hero and featured lifetimes', () => {
  it('picks one hero on new documents, remembers returns, and does not touch the featured group', () => {
    const session = store(), local = store(), b = browser(session, local);
    const hero = b.select('hero', pool), featured = b.select('featured', pool);
    expect(hero).toEqual([pool[0]]);
    expect(b.select('hero', pool)).toEqual(hero);
    expect(b.select('featured', pool)).toEqual(featured);
    const reload = browser(session, local, 'reload');
    const nextHero = reload.select('hero', pool);
    expect(nextHero).not.toEqual(hero);
    expect(browser(session, local, 'back_forward').select('hero', pool)).toEqual(nextHero);
  });

  it('changes only the failed hero and stops cleanly when exhausted', () => {
    const b = browser();
    const first = b.select('hero', pool);
    const second = b.select('hero', pool, { excluded: first });
    expect(second).toHaveLength(1);
    expect(second).not.toEqual(first);
    expect(b.select('hero', pool, { excluded: pool })).toEqual([]);
  });

  it.each([0, 1, 2])('handles %i hero candidates with blocked storage and stable SPA returns', count => {
    const b = browser(store({}, true), store({}, true)), small = pool.slice(0, count);
    const first = b.select('hero', small);
    expect(first).toHaveLength(Math.min(1, count));
    expect(b.select('hero', small)).toEqual(first);
  });

  it("avoids this tab's previous hero even if another tab chose the other of two candidates", () => {
    const session = store({ 'prepmeal:home-hero:v1': JSON.stringify([pool[0]]) });
    const local = store({ 'prepmeal:home-hero:last:v1': JSON.stringify([pool[1]]) });
    expect(browser(session, local, 'reload').select('hero', pool.slice(0, 2))).toEqual([pool[1]]);
  });
});

describe('whole weekly samples share the picker without sharing other selections', () => {
  const menus = Array.from({ length: 7 }, (_, i) => `example-${i + 1}`);
  it('honors preferredId for cold SSR variants, rotates on reload, and preserves returns independently', () => {
    const session = store(), local = store(), b = browser(session, local);
    const hero = b.select('hero', pool), featured = b.select('featured', pool);
    const sample = b.select('sample', menus, { preferredId: 'example-3' });
    expect(sample).toEqual(['example-3']);
    for (let i = 0; i < 10; i++) expect(b.select('sample', menus, { preferredId: 'example-3' })).toEqual(sample);
    expect(b.select('hero', pool)).toEqual(hero);
    expect(b.select('featured', pool)).toEqual(featured);
    const next = browser(session, local, 'reload').select('sample', menus);
    expect(next).not.toEqual(sample);
    expect(browser(session, local, 'back_forward').select('sample', menus)).toEqual(next);
    expect(browser(store(), local).select('sample', menus)).not.toEqual(next);
  });

  it.each([0, 1, 2, 7])('handles %i complete candidates and blocked storage without loops', count => {
    const b = browser(store({}, true), store({}, true));
    const selected = b.select('sample', menus.slice(0, count));
    expect(selected).toHaveLength(Math.min(1, count));
    expect(b.select('sample', menus.slice(0, count))).toEqual(selected);
    if (count > 1) {
      expect(browser(store({}, true), store({}, true), 'reload').select('sample', menus.slice(0, count))).toHaveLength(1);
    }
  });
});

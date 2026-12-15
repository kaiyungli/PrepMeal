export type HomeSelectionChannel = 'hero' | 'sample' | 'featured';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface HomeSelectionEnv {
  sessionStorage?: StorageLike | null;
  localStorage?: StorageLike | null;
  getNavigationType?: () => string | undefined;
  randomUint32?: () => number;
  isBrowser?: boolean;
}

export interface HomeSelectOptions {
  excluded?: string[];
  preferredId?: string;
  forceFresh?: boolean;
}

function sameSet(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every(value => b.includes(value));
}

export function sameSelection(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function countForChannel(channel: HomeSelectionChannel): number {
  return channel === 'featured' ? 3 : 1;
}

function normalizeChannel(channel: string): HomeSelectionChannel {
  return channel === 'hero' || channel === 'sample' ? channel : 'featured';
}

function dedupePool(input: string[]): string[] {
  return Array.from(new Set(input.filter(value => typeof value === 'string' && value.length > 0)));
}

function defaultIds(eligible: string[], count: number, preferredId?: string): string[] {
  if (count <= 0) return [];
  if (preferredId && count === 1 && eligible.includes(preferredId)) return [preferredId];
  return eligible.slice(0, count);
}

function safeStorage(env: HomeSelectionEnv | undefined, name: 'sessionStorage' | 'localStorage'): StorageLike | null {
  try {
    if (env && Object.prototype.hasOwnProperty.call(env, name)) {
      return env[name] ?? null;
    }
    if (typeof window !== 'undefined') {
      return window[name] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

function readStore(store: StorageLike | null, key: string): string[] {
  if (!store) return [];
  try {
    const raw = store.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

function writeStore(store: StorageLike | null, key: string, value: string[]): void {
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    /* In-memory map still preserves SPA returns when storage is blocked. */
  }
}

function readNavigationType(env: HomeSelectionEnv | undefined): string | undefined {
  try {
    if (env?.getNavigationType) return env.getNavigationType();
    if (typeof window === 'undefined') return undefined;
    const entry = window.performance?.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
    return entry?.type;
  } catch {
    return undefined;
  }
}

function nextRandomFloat(env: HomeSelectionEnv | undefined): number {
  if (env?.randomUint32) return env.randomUint32() / 4294967296;
  try {
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      return window.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    }
  } catch {
    /* Fall through to Math.random(). */
  }
  return Math.random();
}

function shuffle(values: string[], env: HomeSelectionEnv | undefined): string[] {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandomFloat(env) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function choose(pool: string[], priors: string[][], count: number, env: HomeSelectionEnv | undefined): string[] {
  const shuffled = shuffle(pool, env);
  const previous = new Set(priors.flat());
  const ordered = shuffled.filter(slug => !previous.has(slug)).concat(shuffled.filter(slug => previous.has(slug)));
  const chosen = ordered.slice(0, count);

  if (pool.length > count && priors.some(prior => prior.length > 0 && sameSet(chosen, prior))) {
    for (const slug of shuffled.filter(value => !chosen.includes(value))) {
      for (let i = 0; i < chosen.length; i++) {
        const alternative = chosen.slice();
        alternative[i] = slug;
        if (!priors.some(prior => prior.length > 0 && sameSet(alternative, prior))) {
          return alternative;
        }
      }
    }
  }

  // If two tabs exhaust a tiny pool, prioritize avoiding this tab's own previous choice.
  if (pool.length > count && priors[0] && priors[0].length > 0 && sameSet(chosen, priors[0])) {
    const replacement = shuffled.find(slug => !chosen.includes(slug));
    if (replacement) chosen[0] = replacement;
  }

  return chosen;
}

export function createHomeSelectionStore(env?: HomeSelectionEnv) {
  const active = new Map<HomeSelectionChannel, string[]>();
  const settled = new Set<HomeSelectionChannel>();

  function isUsable(values: string[] | undefined, eligible: string[], count: number): values is string[] {
    return Boolean(
      values &&
      values.length === count &&
      new Set(values).size === count &&
      values.every(value => eligible.includes(value))
    );
  }

  function getInitial(channelInput: HomeSelectionChannel, input: string[], preferredId?: string): string[] {
    const channel = normalizeChannel(channelInput);
    const eligible = dedupePool(input);
    const count = Math.min(countForChannel(channel), eligible.length);
    const ssrDefault = defaultIds(eligible, count, preferredId);
    const inBrowser = env?.isBrowser ?? typeof window !== 'undefined';

    if (!inBrowser || !settled.has(channel)) {
      return ssrDefault;
    }

    const inMemory = active.get(channel);
    return isUsable(inMemory, eligible, count) ? inMemory.slice() : ssrDefault;
  }

  function select(channelInput: HomeSelectionChannel, input: string[], options: HomeSelectOptions = {}): string[] {
    const channel = normalizeChannel(channelInput);
    const excluded = options.excluded ?? [];
    const pool = dedupePool(input);
    const eligible = pool.filter(slug => !excluded.includes(slug));
    const count = Math.min(countForChannel(channel), eligible.length);
    const ssrDefault = defaultIds(eligible, count, options.preferredId);
    const inBrowser = env?.isBrowser ?? typeof window !== 'undefined';

    if (!inBrowser) {
      return ssrDefault;
    }

    const isFreshDocument = options.forceFresh ?? !settled.has(channel);
    settled.add(channel);

    const sessionKey = `prepmeal:home-${channel}:v1`;
    const previousKey = `prepmeal:home-${channel}:last:v1`;
    const session = safeStorage(env, 'sessionStorage');
    const local = safeStorage(env, 'localStorage');
    const saved = readStore(session, sessionKey);
    const previous = readStore(local, previousKey);
    const inMemory = active.get(channel);
    const navType = readNavigationType(env);

    let current: string[];
    if (count === 0) {
      current = [];
    } else if (!isFreshDocument) {
      if (isUsable(inMemory, eligible, count)) {
        current = inMemory.slice();
      } else if (excluded.length === 0 && isUsable(saved, eligible, count)) {
        current = saved.slice();
      } else {
        current = choose(eligible, [inMemory ?? [], saved, previous], count, env);
      }
    } else if (navType === 'back_forward' && isUsable(saved, eligible, count)) {
      current = saved.slice();
    } else if (navType !== 'reload' && saved.length === 0 && previous.length === 0) {
      // Cold first visit adopts the SSR-rendered selection so there is no post-paint swap.
      current = ssrDefault.slice();
    } else {
      const priors = [saved, previous];
      if (saved.length === 0 && previous.length === 0) {
        priors.push(ssrDefault);
      }
      current = choose(eligible, priors, count, env);
    }

    active.set(channel, current.slice());
    writeStore(session, sessionKey, current);
    writeStore(local, previousKey, current);
    return current.slice();
  }

  function reset(): void {
    active.clear();
    settled.clear();
  }

  return { getInitial, select, reset };
}

export const defaultHomeSelection = createHomeSelectionStore();

export function getInitialHomeSelection(
  channel: HomeSelectionChannel,
  input: string[],
  preferredId?: string
): string[] {
  return defaultHomeSelection.getInitial(channel, input, preferredId);
}

export function selectHomeChannel(
  channel: HomeSelectionChannel,
  input: string[],
  options?: HomeSelectOptions
): string[] {
  return defaultHomeSelection.select(channel, input, options);
}

export function resetHomeSelectionState(): void {
  defaultHomeSelection.reset();
}

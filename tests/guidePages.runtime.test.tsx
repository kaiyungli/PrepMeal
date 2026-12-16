import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { ReactNode } from 'react';

vi.mock('next/head', () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', asPath: '/', events: { on() {}, off() {} } }) }));

vi.mock('@/features/layout/hooks/useHeaderController', () => ({
  useHeaderController: () => ({ isAuthenticated: false, loading: false, loggingOut: false,
    navLinks: [], guideLinks: [], accountLinks: [], trustLinks: [], isActiveRoute: () => false, handleLogout() {} }),
}));

vi.mock('@/features/home/hooks/useHomeFeaturedFavorites', () => ({ useHomeFeaturedFavorites: () => ({ isFavorite: () => false, isPending: () => false, onFavoriteClick: vi.fn(), toast: null }) }));
import Home from '@/pages/index';
import MealPlanExample, { getStaticProps as getMealExampleProps } from '@/pages/meal-plan-example';
const { loadMealPlanExampleMock } = vi.hoisted(() => ({ loadMealPlanExampleMock: vi.fn() }));
vi.mock('@/features/guides/samplePlan.server', () => ({ loadMealPlanExample: loadMealPlanExampleMock }));
import HealthyDinnerGuide from '@/pages/healthy-dinner-guide';
import IngredientPairingGuide from '@/pages/ingredient-pairing-guide';
import QuickDinnerRecipes from '@/pages/30-minute-dinner-recipes';
import ClassicRecipes from '@/pages/50-classic-hk-recipes';
import MarketGuide from '@/pages/hong-kong-market-shopping-guide';
import SevenDayPlan from '@/pages/7-day-dinner-plan';
import SingleBurnerCookingOrderGuide from '@/pages/hk-single-burner-cooking-order';
import FrozenDefrostingGuide from '@/pages/frozen-meat-and-fish-defrosting-guide';
import LeafyGreensStorageAndStirFryGuide from '@/pages/hong-kong-leafy-greens-storage-and-stir-fry';
import PantryBasicsGuide from '@/pages/hk-home-cooking-pantry-basics';
import WorkweekLunchboxGuide from '@/pages/workweek-lunchbox-prep-guide';
import SteamedDishesGuide from '@/pages/steamed-dishes-temperature-and-timing-guide';
import About from '@/pages/about';
import HomeSamplePlan from '@/components/home/HomeSamplePlan';
import HomePlannerIntro from '@/components/home/HomePlannerIntro';
import type { SamplePlan } from '@/features/guides/samplePlan';

const dish = (slug: string) => ({ slug, name: `菜${slug}`, total_time_minutes: 15 });
const PLAN: SamplePlan = {
  servings: 2,
  days: [{ day: '第一天', note: '先蒸後炒', dishes: [dish('a'), dish('b')] }],
  sections: [{ key: 'vegetable', label: '蔬菜', items: [{ name: '蒜頭', quantityText: '6 瓣', dishCount: 2, category: 'vegetable' }] }],
  itemCount: 1,
  sharedItems: [{ name: '蒜頭', quantityText: '6 瓣', dishCount: 2, category: 'vegetable' }],
};
const recipe = (id: string, extra = {}) => ({ id, slug: `s${id}`, name: `菜${id}`, total_time_minutes: 10, calories_per_serving: 300, protein_g: 28, ...extra });

describe('guide pages render real content on the server', () => {
  it('About narrows provenance/nutrition claims to evidence while retaining estimates and AI image disclosure', () => {
    const html = renderToString(<About />);
    expect(html).not.toMatch(/試煮|實煮|已實測/);
    expect(html).toContain('時間同營養數字係參考估算');
    expect(html).toContain('AI圖片亦只係菜式示意');
    expect(html).toContain('相關晚餐配搭建議');
    expect(html).toContain('按批次持續覆核');
    expect(html).toContain('已記錄出處或外部參考');
    expect(html).toContain('href="/healthy-dinner-guide"');
    expect(html).toContain('不構成個人化營養目標');
  });
  it('homepage renders its form, complete sample, steps and links without interaction', () => {
    const html = renderToString(<Home sampleCandidates={[{ id: 'test', plan: PLAN }]} featuredRecipes={[]} />);
    expect(html).toContain('action="/generate"');
    expect(html).toContain('name="servings"');
    expect(html).toContain('name="days"');
    expect(html).toContain('蒜頭');
    expect(html).toContain('6 瓣');
    expect(html).toContain('href="/recipes/a"');
    expect(html).toContain('href="/recipes"');
    expect(html).toContain('href="/hong-kong-market-shopping-guide"');
    expect(html.indexOf('一週餐單示範')).toBeLessThan(html.indexOf('如何使用今晚食乜'));
    expect(html.indexOf('如何使用今晚食乜')).toBeLessThan(html.indexOf('精選食譜'));
    expect(html).not.toContain('點擊載入');
  });

  it('keeps collapsed materials in HTML and derives counts from the actual items', () => {
    const plan: SamplePlan = { ...PLAN, itemCount: 999, sections: [
      ...PLAN.sections,
      { key: 'seasoning', label: '調味料', items: [{ name: '鹽', quantityText: '2 茶匙', dishCount: 2, category: 'seasoning' }] },
      { key: 'pantry', label: '儲備', items: [{ name: '雞湯', quantityText: '600 毫升', dishCount: 2, category: 'pantry' }] },
    ] };
    const container = document.createElement('div');
    container.innerHTML = renderToString(<HomeSamplePlan plan={plan} />);
    const details = container.querySelector('details')!;
    expect(details.hasAttribute('open')).toBe(false);
    expect(details.querySelector('summary')?.textContent).toContain('查看全部 3 項材料');
    expect(details.textContent).toContain('共 2 項');
    expect(details.textContent).toContain('600 毫升');
    expect(details.textContent).toContain('2 茶匙');
    expect(container.querySelectorAll('.pm-ingredient-group li')).toHaveLength(3);
    expect(details.querySelectorAll('.pm-ingredient-group li')).toHaveLength(2);
    expect(container.textContent).not.toContain('999');
  });

  it('gives the main photo and name one link, with a separate side link and no nested anchors', () => {
    const main = { ...dish('prepmeal-batch3-16'), name: '薑蔥豉油蒸豆腐（簡易版）', image_url: 'https://images.unsplash.com/test.jpg' };
    const plan = { ...PLAN, days: [{ day: '第一天', note: '', dishes: [main, dish('b')] }] };
    const container = document.createElement('div');
    container.innerHTML = renderToString(<HomeSamplePlan plan={plan} />);
    const mainLink = container.querySelector('.pm-meal-main')!;
    expect(mainLink.getAttribute('href')).toBe('/recipes/prepmeal-batch3-16');
    expect(mainLink.querySelector('img')).toBeTruthy();
    expect(mainLink.textContent).toContain('薑蔥豉油蒸豆腐');
    expect(mainLink.textContent).not.toContain('簡易版');
    expect(mainLink.querySelector('.pm-meal-arrow')).toBeTruthy();
    expect(container.querySelector('.pm-meal-side')?.getAttribute('href')).toBe('/recipes/b');
    expect(container.querySelector('a a')).toBeNull();
    expect(main.name).toBe('薑蔥豉油蒸豆腐（簡易版）');
  });

  it('returns to the focusable original form without adding another submit form or demo parameters', () => {
    const container = document.createElement('div');
    const plan = { ...PLAN, sections: [{ key: 'meat', label: '肉類', items: [{ name: '雞肉', quantityText: '300 克', dishCount: 1, category: 'meat' }] }], days: [{ ...PLAN.days[0], dishes: [
      { ...dish('curry-chicken'), image_url: 'https://images.unsplash.com/test.jpg' }, dish('b'),
    ] }] };
    container.innerHTML = renderToString(<Home sampleCandidates={[{ id: 'test', plan }]} featuredRecipes={[{ id: 'featured', slug: 'featured', name: '精選菜式', total_time_minutes: 20 }]} />);
    expect(container.querySelectorAll('form')).toHaveLength(1);
    expect(container.querySelector('#home-plan-form')?.getAttribute('tabindex')).toBe('-1');
    expect(container.querySelector('.pm-example-action a')?.getAttribute('href')).toBe('#home-plan-form');
    expect(container.textContent).toContain('2人・1晚・家常易煮');
    expect(container.querySelector('.pm-example-action a')?.textContent).toContain('設定我的餐單');
    expect(container.textContent).not.toContain('固定示範');
    expect(container.textContent?.match(/1 人份/g)).toHaveLength(1);
    expect(container.querySelector('.pm-mini-list')).toBeNull(); // Missing per-recipe data stays hidden.
    expect(container.textContent).toContain('白飯另計');
    expect(container.textContent).toContain('生成後按所選人數計算材料');
    expect(container.textContent).toContain('毋須登入，即可生成');
    expect(container.textContent).toContain('加入口味偏好');
    const form = container.querySelector('#home-plan-form')!;
    const note = container.querySelector(`#${form.getAttribute('aria-describedby')}`)!;
    expect(note.textContent).toContain('生成後按所選人數計算材料');
    expect(note.parentElement?.className).toBe('pm-starter-links');
    expect(form.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(form.querySelector('label .pm-field-label')?.textContent).toBe('幾多人食');
    expect(form.querySelector('fieldset legend')?.textContent).toBe('安排幾日');
    expect(container.querySelector('.pm-example-heading h2 + .pm-fixed-example')?.textContent).toBe('2人・1晚・家常易煮');
    expect(container.querySelector('main')?.textContent).not.toContain('↗');
    expect(container.querySelector('.pm-example-action a')?.textContent).toContain('↑');
  });

  it('submits preferences with the same native form and previews real main ingredients', () => {
    const main = { name: '雞肉', quantityText: '300 克', dishCount: 1, category: 'meat' };
    const plan = { ...PLAN, days: [{ ...PLAN.days[0], dishes: [{ ...dish('a'), image_url: 'https://images.unsplash.com/test.jpg', ingredientExcerpt: [{ name: '雞肉', quantityText: '300 克' }, { name: '菠菜', quantityText: '180 克' }] }] }],
      sections: [{ key: 'seasoning', label: '調味料', items: [{ ...main, name: '鹽' }] },
        { key: 'meat', label: '肉類', items: [main] },
        { key: 'vegetable', label: '蔬菜', items: [{ ...main, name: '蒜頭' }, { ...main, name: '菠菜', quantityText: '680 克' }] }] };
    const container = document.createElement('div');
    container.innerHTML = renderToString(<HomePlannerIntro recipes={plan.days.map(day => ({ ...day.dishes[0], servings: 2 }))} />);
    const button = container.querySelector('button[name="intent"]') as HTMLButtonElement;
    expect(button.type).toBe('submit');
    expect(button.getAttribute('form')).toBe('home-plan-form');
    expect(button.value).toBe('preferences');
    expect(container.querySelectorAll('form')).toHaveLength(1);
    expect(container.querySelector('.pm-mini-items')?.textContent).toBe('雞肉300 克菠菜180 克');
    expect(container.querySelector('.pm-mini-items')?.textContent).not.toMatch(/蒜頭|鹽/);
    expect(container.querySelector('.pm-mini-head')?.textContent).toBe('呢道菜嘅材料節錄');
    expect(container.querySelector('.pm-mini-dish')?.textContent).toContain('菜a（2人份）');
    expect(container.querySelectorAll('.pm-mini-items input,.pm-mini-marker')).toHaveLength(0);
    expect(container.querySelectorAll('.pm-mini-items li')).toHaveLength(2);
  });

  it('sample plan page lists dishes as links and the merged list', () => {
    const html = renderToString(<MealPlanExample plan={PLAN} firstTrip={PLAN} secondTrip={PLAN} />);
    expect(html).toContain('href="/recipes/a"');
    expect(html).toContain('蒜頭');
    const content = document.createElement('div');
    content.innerHTML = html;
    expect(content.textContent).toContain('2道菜');
    expect(html).toContain('href="/generate"');
  });

  it('separates fresh shopping by trip and checks weekly pantry once before shopping', () => {
    const makeSection = (key: string, name: string, quantityText: string) => ({ key, label: key,
      items: [{ name, quantityText, category: key, dishCount: 1 }] });
    const pantry = makeSection('pantry', '全週食油', '80 毫升');
    const firstTrip = { ...PLAN, sections: [makeSection('meat', '第一批肉碎', '380 克'), pantry] };
    const secondTrip = { ...PLAN, sections: [makeSection('meat', '第二批雞肉', '300 克'), pantry] };
    const container = document.createElement('div');
    container.innerHTML = renderToString(<MealPlanExample plan={{ ...PLAN, sections: [...PLAN.sections, pantry] }} firstTrip={firstTrip} secondTrip={secondTrip} />);
    const first = container.querySelector('[data-testid="first-trip"]')!;
    const second = container.querySelector('[data-testid="second-trip"]')!;
    expect(first.textContent).toContain('第一批肉碎380 克');
    expect(first.textContent).not.toMatch(/第二批雞肉|全週食油/);
    expect(second.textContent).toContain('第二批雞肉300 克');
    expect(second.textContent).not.toMatch(/第一批肉碎|全週食油/);
    expect(container.querySelector('[data-testid="weekly-pantry"]')?.textContent).toContain('全週食油80 毫升');
    expect(container.textContent).not.toContain('待記錄');
    for (const link of container.querySelectorAll('a[href^="#"]')) {
      expect(container.querySelector(link.getAttribute('href')!)).not.toBeNull();
    }
  });

  it('calculates complete five-night and separate three/two-night lists using the same servings calculator', async () => {
    const firstTrip = { ...PLAN, itemCount: 12 };
    const secondTrip = { ...PLAN, itemCount: 8 };
    loadMealPlanExampleMock.mockReset().mockResolvedValueOnce({ plan: PLAN, firstTrip, secondTrip });
    const result = await getMealExampleProps();
    expect(loadMealPlanExampleMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ props: { plan: PLAN, firstTrip, secondTrip }, revalidate: 3600 });
  });

  it('keeps ISR from publishing partial shopping data when loading fails', async () => {
    loadMealPlanExampleMock.mockReset().mockResolvedValueOnce(null);
    await expect(getMealExampleProps()).rejects.toThrow('Unable to load the sample meal plan');
  });

  it('home sample section links to the full example', () => {
    const html = renderToString(<HomeSamplePlan plan={PLAN} />);
    expect(html).toContain('href="/meal-plan-example"');
    expect(html).toContain('href="/recipes/b"');
    expect(renderToString(<HomeSamplePlan plan={null} />)).toBe('');
  });

  it('healthy guide cites the DH pyramid and lists site recipes', () => {
    const html = renderToString(<HealthyDinnerGuide data={{ leanMains: [recipe('1')], vegSides: [], lighterMeals: [] }} />);
    expect(html).toContain('chp.gov.hk/files/her/exn_nutp_030bp.pdf');
    expect(html).toContain('href="/recipes/s1"');
    expect(html).toContain('目前未有符合條件嘅食譜');
  });

  it('ingredient guide shows notes and recipes per protein', () => {
    const empty = { chicken: [recipe('c')], pork: [], beef: [], fish: [], shrimp: [], tofu: [], egg: [] };
    const html = renderToString(<IngredientPairingGuide data={{ byProtein: empty, vegSides: [recipe('v')] }} />);
    expect(html).toContain('去骨雞腿肉');
    expect(html).toContain('href="/recipes/sc"');
    expect(html).toContain('href="/recipes/sv"');
  });

  it('7-day dinner plan covers Monday through Sunday, uses clean slugs, and states explicit CFS 2h/4h food safety rules', () => {
    const examples = [
      'garlic-chicken-pasta', 'tomato-tofu-rice', 'beef-onion-stir-fry', 'garlic-butter-shrimp-pasta',
      'vegetable-egg-fried-rice', 'black-bean-steamed-pork-ribs', 'poached-baby-napa',
      'potato-braised-chicken-wings', 'fuzzy-melon-pork-soup',
    ].map((slug, i) => ({
      id: `ex-${i}`, slug, url_slug: slug, name: `示範菜${slug}`,
      base_servings: 1, prep_time_minutes: 5, cook_time_minutes: 15, total_time_minutes: 20,
    }));
    const html = renderToString(<SevenDayPlan recipes={[recipe('m1')]} examples={examples} />);
    expect(html).toContain('星期一');
    expect(html).toContain('星期六');
    expect(html).toContain('星期日');
    expect(html).toContain('href="/recipes/beef-onion-stir-fry"');
    expect(html).toContain('href="/recipes/black-bean-steamed-pork-ribs"');
    expect(html).toContain('href="/recipes/fuzzy-melon-pork-soup"');
    expect(html).toContain('href="/meal-plan-example"');
    expect(html).toContain('2 小時／4 小時法則');
    expect(html).toContain('立即棄掉');
    expect(html).toContain('至少兩個冷源');
    expect(html).not.toContain('四小時內安全處理');
    expect(html).not.toMatch(/prepmeal-|-xhs/);
    expect(html).not.toMatch(/試煮|實煮|已實測/);
  });

  it('updated legacy guides link only clean replacement slugs with consistent quantities and no prepmeal-* links', () => {
    const examples = [
      'garlic-chicken-pasta', 'tomato-tofu-rice', 'beef-onion-stir-fry',
      'garlic-butter-shrimp-pasta', 'vegetable-egg-fried-rice',
      'onion-chicken-steak-stir-fry', 'poached-baby-napa', 'mapo-tofu', 'poached-spinach-broth',
    ].map((slug, i) => ({
      id: `ex-${i}`, slug, url_slug: slug, name: `示範菜${slug}`,
      base_servings: 1, prep_time_minutes: 8, cook_time_minutes: 10, total_time_minutes: 18,
    }));

    const quickHtml = renderToString(<QuickDinnerRecipes recipes={[recipe('q1')]} examples={examples} />);
    expect(quickHtml).toContain('href="/recipes/beef-onion-stir-fry"');
    expect(quickHtml).toContain('牛肉 240g、洋蔥 200g');
    expect(quickHtml).not.toMatch(/prepmeal-|-xhs|示例食譜暫未可用/);

    const classicHtml = renderToString(<ClassicRecipes recipes={[recipe('c1')]} examples={examples} />);
    expect(classicHtml).toContain('href="/recipes/onion-chicken-steak-stir-fry"');
    expect(classicHtml).toContain('href="/recipes/mapo-tofu"');
    expect(classicHtml).toContain('去骨雞腿肉 320g、洋蔥 160g、娃娃菜 360g');
    expect(classicHtml).toContain('豆腐 400g、豬肉碎 100g、菠菜 320g');
    expect(classicHtml).not.toMatch(/prepmeal-|-xhs|示例食譜暫未可用/);

    const marketHtml = renderToString(<MarketGuide recipes={[recipe('m1')]} examples={examples} />);
    expect(marketHtml).toContain('href="/recipes/beef-onion-stir-fry"');
    expect(marketHtml).toContain('100g＋200g＋80g＝380g');
    expect(marketHtml).toContain('星期三牛肉 240g');
    expect(marketHtml).not.toMatch(/prepmeal-|-xhs|示例食譜暫未可用/);
  });

  it('lunchbox and defrosting guides match CFS safety guidance accurately', () => {
    const lunchboxHtml = renderToString(<WorkweekLunchboxGuide />);
    expect(lunchboxHtml).toContain('4°C 或以下');
    expect(lunchboxHtml).toContain('至少兩個冷源');
    expect(lunchboxHtml).toContain('超過 4 小時應立即棄掉');
    expect(lunchboxHtml).not.toContain('超過 30 至 45 分鐘');

    const defrostHtml = renderToString(<FrozenDefrostingGuide />);
    expect(defrostHtml).toContain('持續流動嘅自來水下解凍');
    expect(defrostHtml).toContain('非雪櫃方式解凍嘅食材，解凍後應立即徹底煮熟食用');
    expect(defrostHtml).not.toContain('每 30 分鐘換凍水');
    expect(defrostHtml).not.toContain('冷水浸 20 分鐘');
  });

  it.each([
    ['hk-single-burner-cooking-order', SingleBurnerCookingOrderGuide, '/recipes/steamed-pork-patty'],
    ['frozen-meat-and-fish-defrosting-guide', FrozenDefrostingGuide, '/recipes/black-bean-steamed-fish-fillet'],
    ['hong-kong-leafy-greens-storage-and-stir-fry', LeafyGreensStorageAndStirFryGuide, '/recipes/garlic-spinach'],
    ['hk-home-cooking-pantry-basics', PantryBasicsGuide, '/recipes/minced-pork-vermicelli-pot'],
    ['workweek-lunchbox-prep-guide', WorkweekLunchboxGuide, '/recipes/curry-chicken'],
    ['steamed-dishes-temperature-and-timing-guide', SteamedDishesGuide, '/recipes/steamed-egg'],
  ] as const)('renders substantial original HK guide %s with Article schema and valid recipe links', (slug, Component, expectedRecipeHref) => {
    const html = renderToString(<Component />);
    const container = document.createElement('div');
    container.innerHTML = html;
    const mainText = (container.querySelector('main')?.textContent ?? '').replace(/\s+/g, '');
    expect(mainText.length).toBeGreaterThanOrEqual(800);
    expect(html).toContain(`"@type":"Article"`);
    expect(html).toContain(`https://eatwhathk.com/${slug}`);
    expect(html).toContain(`href="${expectedRecipeHref}"`);
    expect(html).not.toMatch(/試煮|實煮|已實測/);
    const hrefs = [...container.querySelectorAll('main a[href^="/recipes/"]')].map(a => a.getAttribute('href') || '');
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).not.toMatch(/prepmeal-|-xhs$/);
    }
  });
});

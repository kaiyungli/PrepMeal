// Dynamic sitemap with recipe URLs
import { createClient } from '@supabase/supabase-js';
import {
  CURATED_SITEMAP_RECIPE_FIELDS,
  filterVerifiedIndexableRecipes,
} from '@/features/recipes/mappers/curatedRecipeIndexing.server';

const BASE_URL = 'https://eatwhathk.com';
const PAGE_SIZE = 1000;

const STATIC_URLS = [
  { loc: '/', changefreq: 'daily', priority: 1.0 },
  { loc: '/generate', changefreq: 'weekly', priority: 0.9 },
  { loc: '/recipes', changefreq: 'daily', priority: 0.9 },
  { loc: '/contact', changefreq: 'monthly', priority: 0.6 },
  { loc: '/about', changefreq: 'monthly', priority: 0.6 },
  { loc: '/privacy', changefreq: 'monthly', priority: 0.5 },
  { loc: '/terms', changefreq: 'monthly', priority: 0.5 },
  { loc: '/faq', changefreq: 'monthly', priority: 0.6 },
  { loc: '/meal-plan-example', changefreq: 'weekly', priority: 0.8 },
  { loc: '/ingredient-pairing-guide', changefreq: 'weekly', priority: 0.8 },
  { loc: '/healthy-dinner-guide', changefreq: 'weekly', priority: 0.8 },
  { loc: '/30-minute-dinner-recipes', changefreq: 'weekly', priority: 0.8 },
  { loc: '/50-classic-hk-recipes', changefreq: 'weekly', priority: 0.8 },
  { loc: '/hong-kong-market-shopping-guide', changefreq: 'weekly', priority: 0.8 },
  { loc: '/7-day-dinner-plan', changefreq: 'weekly', priority: 0.8 },
  { loc: '/hk-single-burner-cooking-order', changefreq: 'weekly', priority: 0.8 },
  { loc: '/frozen-meat-and-fish-defrosting-guide', changefreq: 'weekly', priority: 0.8 },
  { loc: '/hong-kong-leafy-greens-storage-and-stir-fry', changefreq: 'weekly', priority: 0.8 },
  { loc: '/hk-home-cooking-pantry-basics', changefreq: 'weekly', priority: 0.8 },
  { loc: '/workweek-lunchbox-prep-guide', changefreq: 'weekly', priority: 0.8 },
  { loc: '/steamed-dishes-temperature-and-timing-guide', changefreq: 'weekly', priority: 0.8 },
];

function escapeXml(text) {
  if (!text) return '';
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function toAbsoluteUrl(loc) {
  if (!loc) return BASE_URL;
  if (loc.startsWith('http')) return loc;
  return `${BASE_URL}${loc.startsWith('/') ? loc : '/' + loc}`;
}

// W3C date (YYYY-MM-DD) from a database timestamp; omitted when unknown, since
// a guessed lastmod is worse than none.
export function toLastmod(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function generateUrlEntry(url) {
  const lastmod = toLastmod(url.lastmod);
  return `  <url>
    <loc>${escapeXml(toAbsoluteUrl(url.loc))}</loc>
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}    <changefreq>${escapeXml(url.changefreq)}</changefreq>
    <priority>${url.priority}</priority>
  </url>`;
}

export function generateSitemap(urls) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(generateUrlEntry).join('\n')}
</urlset>`;
}

async function fetchRecipeSlugs() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://hivnajhqqvaokthzhugx.supabase.co';
    // Use environment variables only
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY 
      || process.env.SUPABASE_SERVICE_KEY
      || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseKey) {
      console.error('[sitemap] no supabase key');
      return null;
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Page through every public recipe; a fixed limit would silently drop
    // recipes once the catalogue outgrows it.
    const rows = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from('recipes')
        .select(CURATED_SITEMAP_RECIPE_FIELDS)
        .eq('is_public', true)
        .order('slug', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (error || !data) {
        console.error('[sitemap] query failed');
        return null;
      }
      rows.push(...data);
      if (data.length < PAGE_SIZE) break;
    }

    const verified = await filterVerifiedIndexableRecipes(supabase, rows);
    if (!verified) {
      console.error('[sitemap] curated verification failed');
      return null;
    }
    return verified;
  } catch (err) {
    console.error('[sitemap] exception:', err.message);
    return null;
  }
}

export async function getServerSideProps({ res }) {
  const urls = [...STATIC_URLS];
  
  // Fetch recipe slugs
  const recipes = await fetchRecipeSlugs();
  // Never cache a partial sitemap as a valid replacement after a database outage.
  // A successful empty catalogue still publishes the static URLs below.
  if (!recipes) {
    res.statusCode = 503;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Sitemap temporarily unavailable');
    return { props: {} };
  }

  // Add curated indexable recipe URLs only (slug + guidance + fingerprint verified)
  if (recipes && recipes.length > 0) {
    for (const recipe of recipes) {
      if (recipe.slug) {
        urls.push({
          loc: `/recipes/${recipe.slug}`,
          lastmod: recipe.updated_at,
          changefreq: 'weekly',
          priority: 0.8,
        });
      }
    }
  }
  
  const sitemap = generateSitemap(urls);
  
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
  res.end(sitemap);
  
  return { props: {} };
}

export default function Sitemap() {
  return null;
}

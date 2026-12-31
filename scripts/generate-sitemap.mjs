#!/usr/bin/env node
/**
 * Regenerate public/sitemap.xml from the published articles in Supabase.
 *
 * Run automatically before every build via the "prebuild" script in
 * package.json, so a Vercel production deploy always ships a sitemap
 * that lists the articles currently published in Supabase — no
 * hand-editing of public/sitemap.xml is needed.
 *
 * Source of truth: the Supabase `articles` table (see src/lib/supabase.ts),
 * queried through the PostgREST API with VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY. An article is listed when it is published, or
 * when it is scheduled and its scheduled_at time has passed, and it has
 * not been soft-deleted (deleted_at is null). Article URLs use the
 * site's route format: /<category>/<id> (see src/App.tsx).
 *
 * Fallback: Vercel preview deployments do not have these env vars
 * (they are Production-only there), and Supabase may occasionally be
 * unreachable. In either case this script falls back to the seed
 * articles in src/data/articles.ts and still writes a valid sitemap.
 *
 * This script NEVER fails the build: even if both sources fail it
 * writes a sitemap containing just the main pages and exits 0.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchWithRetry, isProductionBuild, requireLiveData } from './live-data.mjs';
const BASE_URL = 'https://thenewsroomdaily.com';
const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = join(rootDir, 'public', 'sitemap.xml');
const seedPath = join(rootDir, 'src', 'data', 'articles.ts');

// lastmod is only emitted when it is accurate: the homepage uses the newest
// article date, a category page uses the newest article date in that
// category, and static pages omit lastmod instead of claiming today.
const MAIN_PAGES = [
  { path: '/', changefreq: 'daily', priority: '1.0', lastmodFrom: 'latest' },
  { path: '/category/gaming', changefreq: 'weekly', priority: '0.8', lastmodFrom: 'gaming' },
  { path: '/category/tech-how-to', changefreq: 'weekly', priority: '0.8', lastmodFrom: 'tech-how-to' },
  { path: '/category/money-finance', changefreq: 'weekly', priority: '0.8', lastmodFrom: 'money-finance' },
  { path: '/category/career-work', changefreq: 'weekly', priority: '0.8', lastmodFrom: 'career-work' },
  { path: '/category/everyday-guides', changefreq: 'weekly', priority: '0.8', lastmodFrom: 'everyday-guides' },
  { path: '/about', changefreq: 'monthly', priority: '0.5' },
  { path: '/tools', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/image-compressor', changefreq: 'monthly', priority: '0.5' },
  { path: '/contact', changefreq: 'monthly', priority: '0.5' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.5' },
  { path: '/editorial-policy', changefreq: 'monthly', priority: '0.5' },
  { path: '/corrections-policy', changefreq: 'monthly', priority: '0.5' },
  { path: '/advertising-policy', changefreq: 'monthly', priority: '0.5' },
  { path: '/tools/mortgage-calculator', changefreq: 'monthly', priority: '0.7' },
  { path: '/tools/student-loan-payoff-calculator', changefreq: 'monthly', priority: '0.5' },
  { path: '/tools/paycheck-calculator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/tip-calculator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/compound-interest-calculator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/car-loan-calculator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/bmi-calculator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/word-counter', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/age-calculator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/unit-converter', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/password-generator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/qr-code-generator', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/image-resizer', changefreq: 'monthly', priority: '0.6' },
  { path: '/tools/heic-to-jpg-converter', changefreq: 'monthly', priority: '0.6' },
];

function toDate(value, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString().slice(0, 10);
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Same published rule as isDuePublished() in src/lib/supabase.ts.
function isPublished(row, now) {
  if (!row || row.deleted_at) return false;
  if (row.status === 'published') return true;
  if (row.status === 'scheduled' && row.scheduled_at) {
    return new Date(row.scheduled_at) <= now;
  }
  return false;
}

async function fetchFromSupabase() {
  const url = process.env.VITE_SUPABASE_URL?.trim();
  const key = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) {
    console.warn(
      '[sitemap] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set; falling back to seed articles.',
    );
    return null;
  }
  const endpoint =
    `${url.replace(/\/+$/, '')}/rest/v1/articles` +
    '?select=id,category,published_at,scheduled_at,status,corrected_at,deleted_at' +
    '&deleted_at=is.null&order=published_at.desc&limit=1000';
  const response = await fetchWithRetry(endpoint, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  }, 'sitemap');
  if (!response.ok) {
    throw new Error(`Supabase request failed: ${response.status} ${response.statusText}`);
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Supabase returned unexpected data');
  const now = new Date();
  return rows
    .filter((row) => isPublished(row, now))
    .map((row) => ({
      id: Number(row.id),
      category: String(row.category),
      date: toDate(row.corrected_at || row.published_at || row.scheduled_at, null),
    }))
    .filter((article) => Number.isFinite(article.id) && article.category);
}

// The seed file is TypeScript, so parse it as text instead of importing it.
// Each seed article is an object starting with `id: <number>,` followed by
// `category: '<slug>'` and `date: 'YYYY-MM-DD'` in the same object.
function readSeedArticles() {
  const source = readFileSync(seedPath, 'utf8');
  const articles = [];
  const idPattern = /id:\s*(\d+),/g;
  const starts = [];
  let match;
  while ((match = idPattern.exec(source)) !== null) {
    starts.push({ id: Number(match[1]), index: match.index });
  }
  for (let i = 0; i < starts.length; i++) {
    const chunk = source.slice(starts[i].index, starts[i + 1]?.index);
    const category = chunk.match(/category:\s*['"]([^'"]+)['"]/);
    const date = chunk.match(/date:\s*['"]([^'"]+)['"]/);
    const status = chunk.match(/status:\s*['"]([^'"]+)['"]/);
    if (status && status[1] !== 'published') continue;
    if (category) {
      articles.push({
        id: starts[i].id,
        category: category[1],
        date: toDate(date?.[1], null),
      });
    }
  }
  return articles;
}

function buildSitemap(articles) {
  const seen = new Set();
  const unique = articles.filter((article) => {
    const key = `${article.category}/${article.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const latestDate = (list) =>
    list.reduce((max, article) => (article.date && article.date > (max || '') ? article.date : max), null);
  const urls = [
    ...MAIN_PAGES.map((page) => ({
      loc: `${BASE_URL}${page.path}`,
      lastmod:
        page.lastmodFrom === 'latest'
          ? latestDate(unique)
          : page.lastmodFrom
            ? latestDate(unique.filter((article) => article.category === page.lastmodFrom))
            : null,
      changefreq: page.changefreq,
      priority: page.priority,
    })),
    ...unique.map((article) => ({
      loc: `${BASE_URL}/${article.category}/${article.id}`,
      lastmod: article.date,
      changefreq: 'weekly',
      priority: '0.8',
    })),
  ];
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];
  for (const entry of urls) {
    lines.push('  <url>', `    <loc>${escapeXml(entry.loc)}</loc>`);
    if (entry.lastmod) lines.push(`    <lastmod>${entry.lastmod}</lastmod>`);
    lines.push(
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority}</priority>`,
      '  </url>',
    );
  }
  lines.push('</urlset>', '');
  return lines.join('\n');
}

function writeSitemap(articles) {
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, buildSitemap(articles), 'utf8');
}

try {
  let articles = null;
  let source = 'seed articles (src/data/articles.ts)';
  try {
    articles = await fetchFromSupabase();
    if (articles) source = 'Supabase';
  } catch (error) {
    requireLiveData('sitemap', error);
    articles = null;
  }
  if (!articles && isProductionBuild()) requireLiveData('sitemap', new Error('env vars missing'));
  if (!articles) articles = readSeedArticles();
  writeSitemap(articles);
  console.log(
    `[sitemap] Wrote ${outputPath} with ${articles.length} article URLs from ${source} (${articles.length + MAIN_PAGES.length} URLs total).`,
  );
} catch (error) {
  if (isProductionBuild()) { console.error('[sitemap] PRODUCTION BUILD ABORTED: ' + error.message); process.exit(1); }
  // Non-production only: fall back to a main-pages-only sitemap.
  console.warn(
    `[sitemap] Could not generate the article sitemap (${error.message}); writing main pages only so the build can continue.`,
  );
  try {
    writeSitemap([]);
    console.log(`[sitemap] Wrote ${outputPath} with main pages only (${MAIN_PAGES.length} URLs total).`);
  } catch {
    console.warn('[sitemap] Could not write a sitemap; continuing without failing the build.');
  }
}

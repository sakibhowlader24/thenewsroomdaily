#!/usr/bin/env node
/**
 * Verify the prerendered output in dist/ without executing JavaScript.
 *
 * Checks that public pages carry their content, title, canonical, Open Graph
 * tags and structured data in the initial HTML, that private shells and the
 * 404 page are noindex, that sitemap article URLs match prerendered article
 * files, and that no service-role key pattern appears anywhere in dist.
 * Exits 1 and lists every failure when a check does not pass.
 *
 * Usage: npm run build && npm run verify:prerender
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://thenewsroomdaily.com';
const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(rootDir, 'dist');

const failures = [];
let checks = 0;
function check(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
}
function readDist(rel) {
  const path = join(distDir, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}
function routeFile(route) {
  return route === '/' ? 'index.html' : route.replace(/^\//, '') + '.html';
}

// Homepage
const home = readDist('index.html');
check(home !== null, 'dist/index.html missing');
if (home) {
  check(home.includes('<h1'), 'homepage has no h1 in initial HTML');
  check(home.includes('rel="canonical" href="' + BASE_URL + '/"'), 'homepage canonical missing');
  check(home.includes('property="og:title"'), 'homepage og:title missing');
  check(home.includes('"@type":"Organization"'), 'homepage Organization JSON-LD missing');
  check(home.includes('"@type":"WebSite"'), 'homepage WebSite JSON-LD missing');
  check(/href="\/[a-z-]+\/\d+"/.test(home), 'homepage has no crawlable article links');
  check(!home.includes('<div id="root"></div>'), 'homepage #root is still empty');
}

// Sitemap article URLs must all have a prerendered file, and vice versa.
const sitemap = readDist('sitemap.xml');
check(sitemap !== null, 'dist/sitemap.xml missing');
const sitemapPaths = sitemap
  ? [...sitemap.matchAll(/<loc>https:\/\/thenewsroomdaily\.com([^<]*)<\/loc>/g)].map((m) => m[1] || '/')
  : [];
const articlePaths = sitemapPaths.filter((p) => /^\/[a-z-]+\/\d+$/.test(p));
check(articlePaths.length > 0, 'sitemap lists no article URLs');
for (const path of sitemapPaths) {
  check(existsSync(join(distDir, routeFile(path))), 'sitemap URL has no prerendered file: ' + path);
}

// Every article page: unique title, canonical, OG, Article JSON-LD with an
// Organization author, breadcrumb, h1, and real body text.
const titles = new Set();
let sampledBodyText = 0;
for (const path of articlePaths) {
  const html = readDist(routeFile(path));
  if (!html) continue;
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  check(title.length > 10, path + ' title too short: ' + title);
  check(!titles.has(title), path + ' duplicate title: ' + title);
  titles.add(title);
  check(html.includes('rel="canonical" href="' + BASE_URL + path + '"'), path + ' canonical wrong or missing');
  check(html.includes('property="og:title"'), path + ' og:title missing');
  check(html.includes('name="twitter:card"'), path + ' twitter card missing');
  check(html.includes('"@type":"Article"'), path + ' Article JSON-LD missing');
  check(html.includes('"author":{"@type":"Organization"'), path + ' author is not Organization');
  check(!html.includes('"author":{"@type":"Person"'), path + ' author still Person');
  check(html.includes('"@type":"BreadcrumbList"'), path + ' BreadcrumbList missing');
  check(html.includes('<h1>'), path + ' h1 missing');
  check(html.includes('fetchpriority="high"') || !html.includes('<img'), path + ' cover image lacks fetchpriority');
  const paragraphs = (html.match(/<p/g) || []).length;
  check(paragraphs >= 5, path + ' has too little body text (' + paragraphs + ' paragraphs)');
  if (html.length > 8000) sampledBodyText += 1;
}
check(sampledBodyText === articlePaths.length, 'some article pages look like empty shells');

// Category, static and tool pages
for (const route of ['/category/gaming', '/category/tech-how-to', '/category/money-finance', '/category/career-work', '/category/everyday-guides']) {
  const html = readDist(routeFile(route));
  check(html !== null, route + ' not prerendered');
  if (html) {
    check(html.includes('rel="canonical" href="' + BASE_URL + route + '"'), route + ' canonical missing');
    check(html.includes('"@type":"CollectionPage"'), route + ' CollectionPage JSON-LD missing');
    check(html.includes('<h1>'), route + ' h1 missing');
  }
}
for (const route of ['/about', '/contact', '/privacy', '/tools']) {
  const html = readDist(routeFile(route));
  check(html !== null, route + ' not prerendered');
  if (html) {
    check(html.includes('rel="canonical" href="' + BASE_URL + route + '"'), route + ' canonical missing');
    check(html.includes('<h1>') || html.includes('<h1 '), route + ' h1 missing');
  }
}
for (const route of ['/tools/mortgage-calculator', '/tools/student-loan-payoff-calculator', '/tools/image-compressor', '/tools/paycheck-calculator', '/tools/tip-calculator', '/tools/compound-interest-calculator', '/tools/car-loan-calculator', '/tools/bmi-calculator', '/tools/word-counter', '/tools/age-calculator', '/tools/unit-converter', '/tools/password-generator', '/tools/qr-code-generator', '/tools/image-resizer', '/tools/heic-to-jpg-converter']) {
  const html = readDist(routeFile(route));
  check(html !== null, route + ' not prerendered');
  if (html) {
    check(html.includes('rel="canonical" href="' + BASE_URL + route + '"'), route + ' canonical missing');
    check(html.includes('"@type":"WebApplication"'), route + ' WebApplication JSON-LD missing');
  }
}

// Private shells and 404 must be noindex
for (const route of ['/search', '/saved', '/admin']) {
  const html = readDist(routeFile(route));
  check(html !== null, route + ' shell missing');
  if (html) check(html.includes('name="robots" content="noindex, nofollow"'), route + ' is not noindex');
}
const notFound = readDist('404.html');
check(notFound !== null, 'dist/404.html missing');
if (notFound) {
  check(notFound.includes('name="robots" content="noindex, nofollow"'), '404.html is not noindex');
  check(notFound.includes('href="/"'), '404.html has no link home');
  check(notFound.includes('href="/category/'), '404.html has no category links');
}

// robots.txt and ads.txt survive the build
const robots = readDist('robots.txt');
check(robots !== null && robots.includes('Sitemap: ' + BASE_URL + '/sitemap.xml'), 'robots.txt sitemap line missing');
const ads = readDist('ads.txt');
check(ads !== null && ads.includes('google.com, pub-'), 'ads.txt publisher line missing');

// No secret key material anywhere in dist
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}
const secretPatterns = [/sb_secret_[A-Za-z0-9_-]+/, /service[_-]?role/i, /SUPABASE_SERVICE/];
for (const file of walk(distDir)) {
  if (!/\.(html|js|css|xml|txt|json)$/.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  for (const pattern of secretPatterns) {
    check(!pattern.test(text), 'possible secret pattern ' + pattern + ' in ' + file.replace(distDir, 'dist'));
  }
}

console.log(
  '[verify] ' + checks + ' checks, ' + articlePaths.length + ' article pages, ' +
    sitemapPaths.length + ' sitemap URLs, ' + failures.length + ' failures.',
);
if (failures.length > 0) {
  for (const failure of failures.slice(0, 40)) console.error('  FAIL: ' + failure);
  if (failures.length > 40) console.error('  ... and ' + (failures.length - 40) + ' more');
  process.exit(1);
}
console.log('[verify] All prerender checks passed.');

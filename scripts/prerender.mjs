#!/usr/bin/env node
/**
 * Build-time prerendering for The Newsroom Daily.
 *
 * Runs after `vite build` (see the "build" script in package.json). It reads
 * the built dist/index.html as a template, so every generated page keeps the
 * exact hashed JS/CSS asset tags Vite produced, then writes a real HTML file
 * for every public route with the page content inside #root. React replaces
 * that content when it loads, so readers see the same content crawlers see.
 * This is plain static generation, not crawler-only cloaking.
 *
 * Article data comes from Supabase REST with an explicit column list, using
 * VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (the public anon/publishable
 * key, never a service-role key). Only published articles, plus scheduled
 * articles whose time has passed, and never soft-deleted ones, are rendered.
 * If the env vars are missing (Vercel preview builds) or Supabase is
 * unreachable, it falls back to the seed articles in src/data/articles.ts and
 * warns loudly. A network problem never fails the build.
 *
 * Routes written (directory index.html files, served extensionless):
 *   /                         homepage with latest article links
 *   /<category>/<id>          every published article, full text
 *   /category/<slug>          category pages
 *   /about /contact /privacy  static pages, text mirrored from src/App.tsx
 *   /tools and the 3 tools    title/meta/h1 mirrored from their useSeo calls
 *   /search /saved /admin     app shells with robots noindex, nofollow
 *   /404.html                 genuine 404 page (no catch-all rewrite)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://thenewsroomdaily.com';
const SITE_NAME = 'The Newsroom Daily';
const LOGO_URL = BASE_URL + '/favicon.svg';
const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(rootDir, 'dist');
const templatePath = join(distDir, 'index.html');
const seedPath = join(rootDir, 'src', 'data', 'articles.ts');
const sitePath = join(rootDir, 'src', 'data', 'site.ts');

const ARTICLE_COLUMNS =
  'id,slug,title,category,excerpt,content,meta_description,published_at,' +
  'scheduled_at,status,cover_image,cover_alt,corrected_at,deleted_at,is_featured';

// ---------------------------------------------------------------- helpers
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatUsDate(value) {
  if (!value) return '';
  const parts = String(value).slice(0, 10).split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return '';
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function isoDate(value) {
  if (!value) return undefined;
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10) + 'T00:00:00Z';
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function articlePath(article) {
  return '/' + article.category + '/' + article.id;
}

// Categories are parsed from src/data/site.ts so this script never drifts
// from the names and descriptions the React app shows.
function readCategories() {
  const source = readFileSync(sitePath, 'utf8');
  const categories = [];
  const pattern = /\{\s*slug:\s*'([^']+)',\s*name:\s*'([^']+)',\s*description:\s*'([^']+)'\s*\}/g;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    categories.push({ slug: match[1], name: match[2], description: match[3] });
  }
  if (categories.length === 0) throw new Error('No categories parsed from src/data/site.ts');
  return categories;
}
const CATEGORIES = readCategories();
const categoryBySlug = (slug) => CATEGORIES.find((c) => c.slug === slug);

// ------------------------------------------------------------- data sources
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
      '[prerender] WARNING: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set. ' +
        'Falling back to seed articles, so this build will NOT contain the live articles. ' +
        'This is expected on Vercel preview builds, never in production.',
    );
    return null;
  }
  const endpoint =
    url.replace(/\/+$/, '') +
    '/rest/v1/articles?select=' +
    ARTICLE_COLUMNS +
    '&deleted_at=is.null&order=published_at.desc&limit=1000';
  const response = await fetch(endpoint, {
    headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error('Supabase request failed: ' + response.status + ' ' + response.statusText);
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Supabase returned unexpected data');
  const now = new Date();
  return rows.filter((row) => isPublished(row, now)).map(normalizeRow);
}

function normalizeRow(row) {
  return {
    id: Number(row.id),
    slug: String(row.slug || ''),
    title: String(row.title || ''),
    category: String(row.category || ''),
    excerpt: row.excerpt || '',
    description: row.meta_description || row.excerpt || '',
    content: row.content ? String(row.content).split(/\n\s*\n/).filter((b) => b.trim()) : [],
    cover: row.cover_image || undefined,
    coverAlt: row.cover_alt || undefined,
    publishedAt: row.published_at || row.scheduled_at || undefined,
    correctedAt: row.corrected_at || undefined,
    isFeatured: Boolean(row.is_featured),
  };
}

// Seed fallback: parse src/data/articles.ts as text (it is TypeScript).
function unquote(raw) {
  return raw
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\n/g, '\n')
    .replace(/\\\\/g, '\\');
}
function seedField(chunk, name) {
  const match = chunk.match(new RegExp(name + ":\\s*'((?:\\\\.|[^'\\\\])*)'"));
  return match ? unquote(match[1]) : undefined;
}
function readSeedArticles() {
  const source = readFileSync(seedPath, 'utf8');
  const starts = [];
  const idPattern = /\bid:\s*(\d+),/g;
  let match;
  while ((match = idPattern.exec(source)) !== null) {
    starts.push({ id: Number(match[1]), index: match.index });
  }
  const articles = [];
  for (let i = 0; i < starts.length; i++) {
    const chunk = source.slice(starts[i].index, starts[i + 1]?.index);
    const status = seedField(chunk, 'status');
    if (status && status !== 'published') continue;
    const contentMatch = chunk.match(/content:\s*\[([\s\S]*?)\n\s*\],/);
    const content = [];
    if (contentMatch) {
      const stringPattern = /'((?:\\.|[^'\\])*)'/g;
      let item;
      while ((item = stringPattern.exec(contentMatch[1])) !== null) {
        content.push(unquote(item[1]));
      }
    }
    const date = seedField(chunk, 'date');
    articles.push({
      id: starts[i].id,
      slug: seedField(chunk, 'slug') || '',
      title: seedField(chunk, 'title') || '',
      category: seedField(chunk, 'category') || '',
      excerpt: seedField(chunk, 'excerpt') || '',
      description: seedField(chunk, 'description') || seedField(chunk, 'excerpt') || '',
      content,
      cover: seedField(chunk, 'cover'),
      coverAlt: undefined,
      publishedAt: date ? isoDate(date) : undefined,
      correctedAt: undefined,
      isFeatured: false,
    });
  }
  return articles.filter((a) => a.title && a.category);
}

// ------------------------------------------------------------- rich text
// Mirrors renderRichText in src/lib/reader.tsx: markdown links, legacy
// "(link to URL)" notes and bare URLs become links, and the old
// thenewsroomdaily.vercel.app host is rewritten to the canonical domain.
const LEGACY_HOST = 'thenewsroomdaily.vercel.app';
function richText(block) {
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\(link to (https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s)]+)/g;
  let html = '';
  let last = 0;
  let match;
  while ((match = pattern.exec(block)) !== null) {
    html += esc(block.slice(last, match.index));
    let url = (match[2] || match[3] || match[4] || '').replace(LEGACY_HOST, 'thenewsroomdaily.com');
    const label = (match[1] || url).replace(LEGACY_HOST, 'thenewsroomdaily.com');
    let trail = '';
    const trailMatch = url.match(/[.,;:!?]+$/);
    if (trailMatch && !match[1]) {
      trail = trailMatch[0];
      url = url.slice(0, -trail.length);
    }
    const href = url.startsWith(BASE_URL) ? url.slice(BASE_URL.length) || '/' : url;
    const external = href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '';
    html += '<a href="' + esc(href) + '"' + external + '>' + esc(label) + '</a>' + esc(trail);
    last = match.index + match[0].length;
  }
  html += esc(block.slice(last));
  return html;
}

function blockAnchorId(content, index) {
  if (content[index].startsWith('## ')) return 'section-' + index;
  return 'para-' + content.slice(0, index + 1).filter((b) => !b.startsWith('## ')).length;
}

// Article blocks: "## " is an h2 and "### " an h3, exactly as the React
// reader renders headings. A block whose every line is a list item becomes
// a real list; anything else is a paragraph, matching the visible page.
function renderBlocks(content) {
  return content
    .map((block, i) => {
      const id = blockAnchorId(content, i);
      if (block.startsWith('### ')) return '<h3 id="' + id + '">' + richText(block.slice(4).trim()) + '</h3>';
      if (block.startsWith('## ')) return '<h2 id="' + id + '">' + richText(block.slice(3).trim()) + '</h2>';
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length > 1 && lines.every((l) => /^[-*]\s+/.test(l))) {
        return '<ul>' + lines.map((l) => '<li>' + richText(l.replace(/^[-*]\s+/, '')) + '</li>').join('') + '</ul>';
      }
      if (lines.length > 1 && lines.every((l) => /^\d+[.)]\s+/.test(l))) {
        return '<ol>' + lines.map((l) => '<li>' + richText(l.replace(/^\d+[.)]\s+/, '')) + '</li>').join('') + '</ol>';
      }
      return '<p id="' + id + '">' + richText(block.trim()) + '</p>';
    })
    .join('\n');
}

// Pexels covers accept width parameters, so they get a real srcset at no
// cost. Supabase Storage image transforms are a paid add-on, so Supabase
// covers keep their original URL until an owner-approved alternative exists.
function coverImg(article, { priority = false, width = 1200, height = 675 } = {}) {
  if (!article.cover) return '';
  const alt = esc(article.coverAlt || article.title);
  let srcset = '';
  if (article.cover.includes('images.pexels.com')) {
    const variant = (w) => {
      const url = new URL(article.cover);
      url.searchParams.set('w', String(w));
      url.searchParams.delete('h');
      return url.toString();
    };
    srcset =
      ' srcset="' + esc(variant(480)) + ' 480w, ' + esc(variant(768)) + ' 768w, ' + esc(variant(1200)) + ' 1200w"' +
      ' sizes="(max-width: 768px) 100vw, 930px"';
  }
  const loading = priority ? ' fetchpriority="high"' : ' loading="lazy"';
  return (
    '<img src="' + esc(article.cover) + '"' + srcset + ' alt="' + alt + '" width="' + width +
    '" height="' + height + '"' + loading + ' decoding="async" style="width:100%;height:auto" />'
  );
}

// ------------------------------------------------------------- page shell
const ORGANIZATION_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': BASE_URL + '/#organization',
  name: SITE_NAME,
  url: BASE_URL,
  logo: LOGO_URL,
  sameAs: ['https://www.facebook.com/profile.php?id=61596209297932'],
};
const WEBSITE_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': BASE_URL + '/#website',
  name: SITE_NAME,
  url: BASE_URL,
  publisher: { '@id': BASE_URL + '/#organization' },
};

function jsonLdScript(id, data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return '<script type="application/ld+json" id="' + id + '">' + json + '</script>';
}

function breadcrumbLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

let template = '';
function renderPage({ title, description, canonical, ogType = 'website', ogImage, noindex = false, extraLd = [], body }) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(title) + '</title>');
  html = html.replace(
    /<meta name="description" content="[^"]*" \/>/,
    '<meta name="description" content="' + esc(description) + '" />',
  );
  const setProperty = (prop, value) => {
    const tag = '<meta property="' + prop + '" content="' + esc(value) + '" />';
    const pattern = new RegExp('<meta property="' + prop.replace(':', '\\:') + '" content="[^"]*" \\/>');
    html = pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', '    ' + tag + '\n  </head>');
  };
  setProperty('og:title', title);
  setProperty('og:description', description);
  setProperty('og:type', ogType);
  if (canonical) setProperty('og:url', canonical);
  if (ogImage) setProperty('og:image', ogImage);
  const headExtra = [
    canonical ? '<link rel="canonical" href="' + esc(canonical) + '" />' : '',
    noindex ? '<meta name="robots" content="noindex, nofollow" />' : '',
    '<meta name="twitter:title" content="' + esc(title) + '" />',
    '<meta name="twitter:description" content="' + esc(description) + '" />',
    ogImage ? '<meta name="twitter:image" content="' + esc(ogImage) + '" />' : '',
    jsonLdScript('seo-organization', ORGANIZATION_LD),
    jsonLdScript('seo-website', WEBSITE_LD),
    ...extraLd.map(([id, data]) => jsonLdScript(id, data)),
  ]
    .filter(Boolean)
    .join('\n    ');
  html = html.replace('</head>', '    ' + headExtra + '\n  </head>');
  html = html.replace('<div id="root"></div>', '<div id="root">' + body + '</div>');
  return html;
}

function navHtml() {
  const links = CATEGORIES.map((c) => '<a href="/category/' + c.slug + '">' + esc(c.name) + '</a>').join(' ');
  return (
    '<header><p><a href="/"><strong>The Newsroom Daily</strong></a></p>' +
    '<nav aria-label="Categories">' + links + ' <a href="/tools">Tools</a></nav></header>'
  );
}
function footerHtml() {
  return (
    '<footer><nav aria-label="Site">' +
    '<a href="/about">About</a> <a href="/contact">Contact</a> <a href="/privacy">Privacy</a> ' +
    '<a href="/tools">Tools</a></nav>' +
    '<p>' + SITE_NAME + ' | Clear, practical guides for everyday readers.</p></footer>'
  );
}
function pageBody(mainHtml) {
  return navHtml() + '<main style="max-width:64rem;margin:0 auto;padding:1.5rem 1rem">' + mainHtml + '</main>' + footerHtml();
}

function articleListItem(article) {
  const cat = categoryBySlug(article.category);
  return (
    '<article>' +
    (article.cover ? '<a href="' + articlePath(article) + '">' + coverImg(article, { width: 768, height: 432 }) + '</a>' : '') +
    '<p>' + esc(cat ? cat.name.toUpperCase() : article.category) + '</p>' +
    '<h3><a href="' + articlePath(article) + '">' + esc(article.title) + '</a></h3>' +
    '<p>' + esc(article.excerpt) + '</p>' +
    '<p>' + esc(formatUsDate(article.publishedAt)) + ' | ' + SITE_NAME + '</p></article>'
  );
}

function writeRoute(route, html) {
  const filePath =
    route === '/' ? join(distDir, 'index.html') : join(distDir, route.replace(/^\//, ''), 'index.html');
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, html, 'utf8');
}

// ------------------------------------------------------------- page builders
function buildHome(articles) {
  const latest = articles.find((a) => a.isFeatured) || articles[0];
  const description =
    'The Newsroom Daily brings clear, practical guides on gaming, tech how-to, money and finance, career and work, and everyday life.';
  let main = '';
  if (latest) {
    main +=
      '<section><p>LATEST ARTICLE</p>' + coverImg(latest, { priority: true }) +
      '<h1><a href="' + articlePath(latest) + '">' + esc(latest.title) + '</a></h1>' +
      '<p>' + esc(latest.excerpt) + '</p>' +
      '<p>' + esc(formatUsDate(latest.publishedAt)) + ' | ' + SITE_NAME + '</p></section>';
  } else {
    main += '<h1>' + SITE_NAME + '</h1><p>' + esc(description) + '</p>';
  }
  main += '<section><h2>Latest articles</h2>' + articles.slice(0, 6).map(articleListItem).join('\n') + '</section>';
  for (const cat of CATEGORIES) {
    const list = articles.filter((a) => a.category === cat.slug);
    main +=
      '<section><h2><a href="/category/' + cat.slug + '">' + esc(cat.name) + '</a></h2>' +
      '<p>' + esc(cat.description) + '</p>' +
      (list.length
        ? list.slice(0, 4).map(articleListItem).join('\n')
        : '<p>More guides in this category are coming soon.</p>') +
      '<p><a href="/category/' + cat.slug + '">View all ' + esc(cat.name) + ' guides</a></p></section>';
  }
  main +=
    '<section><h2>More guides</h2><ul>' +
    articles.map((a) => '<li><a href="' + articlePath(a) + '">' + esc(a.title) + '</a></li>').join('') +
    '</ul></section>';
  return renderPage({
    title: 'The Newsroom Daily | Gaming, Tech, Money, Career and Everyday Guides',
    description,
    canonical: BASE_URL + '/',
    ogType: 'website',
    ogImage: latest?.cover,
    body: pageBody(main),
  });
}

function buildArticle(article, articles) {
  const cat = categoryBySlug(article.category);
  const url = BASE_URL + articlePath(article);
  const published = isoDate(article.publishedAt);
  const modified = isoDate(article.correctedAt) || published;
  const related = articles.filter((a) => a.category === article.category && a.id !== article.id).slice(0, 4);
  const headings = article.content
    .map((block, i) => ({ block, i }))
    .filter(({ block }) => block.startsWith('## '));
  const toc = headings.length
    ? '<nav aria-label="Table of contents"><p><strong>On this page</strong></p><ul>' +
      headings.map(({ block, i }) => '<li><a href="#section-' + i + '">' + esc(block.slice(3).trim()) + '</a></li>').join('') +
      '</ul></nav>'
    : '';
  const main =
    '<article>' +
    '<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/category/' + article.category + '">' +
    esc(cat ? cat.name : article.category) + '</a></nav>' +
    '<p>' + esc(cat ? cat.name.toUpperCase() : article.category) + '</p>' +
    '<h1>' + esc(article.title) + '</h1>' +
    '<p>' + esc(formatUsDate(article.publishedAt)) + ' | By ' + SITE_NAME + ' (Editorial team)' +
    (article.correctedAt ? ' | Updated ' + esc(formatUsDate(article.correctedAt)) : '') + '</p>' +
    toc +
    (article.cover
      ? '<figure>' + coverImg(article, { priority: true }) + '<figcaption>Cover image, ' + SITE_NAME + '</figcaption></figure>'
      : '') +
    renderBlocks(article.content) +
    (article.correctedAt ? '<p>Corrected: ' + esc(formatUsDate(article.correctedAt)) + '</p>' : '') +
    (related.length
      ? '<section><h2>Related articles</h2>' + related.map(articleListItem).join('\n') + '</section>'
      : '') +
    '<p><a href="/category/' + article.category + '">More ' + esc(cat ? cat.name : article.category) + ' guides</a> | <a href="/">Back to home</a></p>' +
    '</article>';
  return renderPage({
    title: article.title + ' | ' + SITE_NAME,
    description: article.description || article.excerpt,
    canonical: url,
    ogType: 'article',
    ogImage: article.cover,
    extraLd: [
      [
        'seo-article',
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: article.title,
          description: article.description || article.excerpt,
          ...(article.cover ? { image: article.cover } : {}),
          author: { '@type': 'Organization', '@id': BASE_URL + '/#organization', name: SITE_NAME, url: BASE_URL },
          ...(published ? { datePublished: published } : {}),
          ...(modified ? { dateModified: modified } : {}),
          mainEntityOfPage: { '@type': 'WebPage', '@id': url },
          publisher: {
            '@type': 'Organization',
            '@id': BASE_URL + '/#organization',
            name: SITE_NAME,
            logo: { '@type': 'ImageObject', url: LOGO_URL },
          },
        },
      ],
      [
        'seo-breadcrumb',
        breadcrumbLd([
          { name: 'Home', url: BASE_URL + '/' },
          { name: cat ? cat.name : article.category, url: BASE_URL + '/category/' + article.category },
          { name: article.title, url },
        ]),
      ],
    ],
    body: pageBody(main),
  });
}

function buildCategory(cat, articles) {
  const list = articles.filter((a) => a.category === cat.slug);
  const url = BASE_URL + '/category/' + cat.slug;
  const main =
    '<h1>' + esc(cat.name) + '</h1><p>' + esc(cat.description) + '</p>' +
    (list.length ? list.map(articleListItem).join('\n') : '<p>No articles in this category yet.</p>');
  return renderPage({
    title: cat.name + ' | ' + SITE_NAME,
    description: cat.description,
    canonical: url,
    ogType: 'website',
    extraLd: [
      [
        'seo-collection',
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: cat.name,
          description: cat.description,
          url,
          isPartOf: { '@id': BASE_URL + '/#website' },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: list.map((a, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: a.title,
              url: BASE_URL + articlePath(a),
            })),
          },
        },
      ],
      ['seo-breadcrumb', breadcrumbLd([{ name: 'Home', url: BASE_URL + '/' }, { name: cat.name, url }])],
    ],
    body: pageBody(main),
  });
}

// Static page text mirrors src/App.tsx exactly. Do not edit the wording here
// without editing the React page too.
const STATIC_PAGES = [
  {
    route: '/about',
    title: 'About',
    description:
      'The Newsroom Daily is a clean, fast news site with clear, practical guides on gaming, tech, money, career and everyday life.',
    main:
      '<h1>About The Newsroom Daily</h1>' +
      '<p>The Newsroom Daily is a clean, fast news site. It covers GTA 6 gaming, tech how-to, money and finance, career and work, and everyday guides.</p>' +
      '<p>Every guide is written in plain US English, so you can follow it in a few minutes and get the answer you need.</p>',
  },
  {
    route: '/contact',
    title: 'Contact',
    description: 'Contact The Newsroom Daily with a question, a correction, or a story idea.',
    main:
      '<h1>Contact</h1>' +
      '<p>Questions, corrections, or story ideas? Write to us and we will get back to you.</p>' +
      '<p>Email: <a href="mailto:rtvsakib@gmail.com">rtvsakib@gmail.com</a></p>',
  },
  {
    route: '/privacy',
    title: 'Privacy Policy',
    description:
      'How The Newsroom Daily handles reader data: bookmarks stay in your browser, and the newsletter only stores the email you choose to share.',
    main:
      '<h1>Privacy Policy</h1><p>Last updated: November 25, 2026</p>' +
      '<p>The Newsroom Daily collects as little as possible. Bookmarks are stored only in your browser, and reading progress is not sent to us.</p>' +
      '<p>If you subscribe to the newsletter, we store only the email address you enter, and only to send you our guides. We do not sell or share it.</p>' +
      '<p>If you vote on whether an article was helpful, we store only your answer and the article, with no name or email attached.</p>' +
      '<p>If you report a correction, we store the wrong line, the suggested correction, the source link, and the name and email you choose to share, only so we can review the report.</p>' +
      '<p>Contact us at <a href="mailto:rtvsakib@gmail.com">rtvsakib@gmail.com</a> with any privacy question.</p>',
  },
];

// Tool titles and descriptions mirror the useSeo calls in src/pages/Tools.tsx,
// src/pages/ImageCompressor.tsx, src/pages/StudentLoanCalculator.tsx and the
// MortgageCalculatorPage in src/App.tsx.
const TOOL_PAGES = [
  {
    route: '/tools/student-loan-payoff-calculator',
    name: 'Student Loan Payoff Calculator',
    description:
      'Find out when your student loan will be paid off. Enter your balance, interest rate, and monthly payment to see your payoff date and total interest.',
    intro:
      'See exactly when your student loan will be paid off, how much interest you will pay, and how much an extra monthly payment can save you. All math happens in your browser. Nothing you type is sent anywhere.',
    category: 'FinanceApplication',
  },
  {
    route: '/tools/mortgage-calculator',
    name: 'Mortgage Calculator',
    description:
      'Free mortgage calculator: estimate your monthly payment with principal, interest, taxes, insurance, HOA and PMI, plus total interest and payoff date.',
    intro:
      'Work out your monthly mortgage payment, total interest, and payoff date. Enter your numbers below and the results update instantly. Everything runs in your browser, nothing is sent anywhere.',
    category: 'FinanceApplication',
  },
  {
    route: '/tools/image-compressor',
    name: 'Image Compressor',
    description:
      'Compress JPG, PNG, and WebP images free in your browser. Shrink file sizes, resize, and convert formats. No uploads needed, your files never leave your device.',
    intro:
      'Shrink your JPG, PNG, and WebP images to smaller files without uploading them anywhere. Pick a quality, set a maximum size, and download the result.',
    category: 'UtilitiesApplication',
  },
];

function buildToolsIndex() {
  const url = BASE_URL + '/tools';
  const cards = [
    ['Student Loan Payoff Calculator', '/tools/student-loan-payoff-calculator', 'See your debt-free date and total interest, and how much extra monthly payments can save you.'],
    ['Mortgage Calculator', '/tools/mortgage-calculator', 'Estimate your monthly payment with taxes, insurance, HOA and PMI, plus total interest and payoff date.'],
    ['Image Compressor', '/tools/image-compressor', 'Shrink JPG, PNG and WebP images right in your browser. Your files never leave your device.'],
  ]
    .map(([name, path, text]) => '<section><h2><a href="' + path + '">' + name + '</a></h2><p>' + text + '</p><p><a href="' + path + '">Use the tool</a></p></section>')
    .join('\n');
  return renderPage({
    title: 'Free Tools | ' + SITE_NAME,
    description:
      'Free tools from The Newsroom Daily: pay off student loans faster, estimate a mortgage payment, and compress images in your browser.',
    canonical: url,
    ogType: 'website',
    extraLd: [
      [
        'seo-collection',
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Free Tools',
          url,
          isPartOf: { '@id': BASE_URL + '/#website' },
        },
      ],
      ['seo-breadcrumb', breadcrumbLd([{ name: 'Home', url: BASE_URL + '/' }, { name: 'Tools', url }])],
    ],
    body: pageBody(
      '<h1>Free Tools</h1><p>Simple, free tools that run entirely in your browser. No sign-up, no downloads.</p>' + cards,
    ),
  });
}

function buildTool(tool) {
  const url = BASE_URL + tool.route;
  return renderPage({
    title: tool.name + ' | ' + SITE_NAME,
    description: tool.description,
    canonical: url,
    ogType: 'website',
    extraLd: [
      [
        'seo-webapplication',
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: tool.name,
          description: tool.description,
          url,
          applicationCategory: tool.category,
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          publisher: { '@id': BASE_URL + '/#organization' },
        },
      ],
      [
        'seo-breadcrumb',
        breadcrumbLd([
          { name: 'Home', url: BASE_URL + '/' },
          { name: 'Tools', url: BASE_URL + '/tools' },
          { name: tool.name, url },
        ]),
      ],
    ],
    body: pageBody(
      '<h1>' + esc(tool.name) + '</h1><p>' + esc(tool.intro) + '</p>' +
        '<p><a href="/tools">All free tools</a> | <a href="/">Back to home</a></p>',
    ),
  });
}

function buildShell(route, title, heading, text) {
  return renderPage({
    title: title + ' | ' + SITE_NAME,
    description: text,
    canonical: BASE_URL + route,
    ogType: 'website',
    noindex: true,
    body: pageBody('<h1>' + esc(heading) + '</h1><p>' + esc(text) + '</p>'),
  });
}

function build404() {
  const links = CATEGORIES.map((c) => '<li><a href="/category/' + c.slug + '">' + esc(c.name) + '</a></li>').join('');
  return renderPage({
    title: 'Page Not Found | ' + SITE_NAME,
    description: 'The page you are looking for could not be found on The Newsroom Daily.',
    ogType: 'website',
    noindex: true,
    body: pageBody(
      '<h1>Page not found</h1>' +
        '<p>The page you are looking for may have moved or no longer exists.</p>' +
        '<p><a href="/">Go to the homepage</a> or browse a category:</p><ul>' + links + '</ul>' +
        '<p><a href="/tools">Free tools</a></p>',
    ),
  });
}

// ------------------------------------------------------------------- main
async function main() {
  if (!existsSync(templatePath)) {
    console.error('[prerender] dist/index.html not found. Run vite build first.');
    process.exit(1);
  }
  template = readFileSync(templatePath, 'utf8');
  if (!template.includes('<div id="root"></div>')) {
    console.error('[prerender] dist/index.html has no empty #root to inject into. Aborting prerender.');
    process.exit(1);
  }

  let articles = null;
  let source = 'Supabase';
  try {
    articles = await fetchFromSupabase();
  } catch (error) {
    console.warn(
      '[prerender] WARNING: Supabase unavailable (' + error.message + '). ' +
        'Falling back to seed articles so the build can continue.',
    );
    articles = null;
  }
  if (!articles) {
    articles = readSeedArticles();
    source = 'seed articles (src/data/articles.ts)';
  }
  articles = articles
    .filter((a) => Number.isFinite(a.id) && a.category && a.title)
    .sort((x, y) => String(y.publishedAt || '').localeCompare(String(x.publishedAt || '')));

  writeRoute('/', buildHome(articles));
  for (const article of articles) writeRoute(articlePath(article), buildArticle(article, articles));
  for (const cat of CATEGORIES) writeRoute('/category/' + cat.slug, buildCategory(cat, articles));
  for (const page of STATIC_PAGES) {
    writeRoute(
      page.route,
      renderPage({
        title: page.title + ' | ' + SITE_NAME,
        description: page.description,
        canonical: BASE_URL + page.route,
        ogType: 'website',
        body: pageBody(page.main),
      }),
    );
  }
  writeRoute('/tools', buildToolsIndex());
  for (const tool of TOOL_PAGES) writeRoute(tool.route, buildTool(tool));
  writeRoute('/search', buildShell('/search', 'Search', 'Search', 'Search guides on The Newsroom Daily.'));
  writeRoute('/saved', buildShell('/saved', 'Saved', 'Saved articles', 'Your saved articles on The Newsroom Daily.'));
  writeRoute('/admin', buildShell('/admin', 'Admin', 'Admin', 'The Newsroom Daily admin sign in.'));
  writeFileSync(join(distDir, '404.html'), build404(), 'utf8');

  const total = 1 + articles.length + CATEGORIES.length + STATIC_PAGES.length + 1 + TOOL_PAGES.length + 3 + 1;
  console.log(
    '[prerender] Wrote ' + total + ' HTML pages (' + articles.length + ' articles from ' + source + ').',
  );
}

await main();

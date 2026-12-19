import { createClient } from '@supabase/supabase-js'
import { ARTICLES, type Article } from '../data/articles'
import { CATEGORIES, SITE_NAME } from '../data/site'

// Free Supabase project: create a project, then set these two env vars in Vercel.
// SQL for the articles table (id bigint generated always as identity primary key, slug text unique not null, title text not null, category text not null, excerpt text, content text not null, meta_description text, published_at timestamptz, cover_image text, status text not null default 'published');
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabase = url && anonKey ? createClient(url, anonKey) : null
export const supabaseConfigured = Boolean(supabase)

// Slugs of the five homepage pillars, used as the default homepage category set.
export const ALL_CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug)

// Row shape of the public.articles table.
export interface ArticleRow {
  id: number
  slug: string
  title: string
  category: string
  excerpt: string | null
  content: string
  meta_description: string | null
  published_at: string | null
  cover_image: string | null
  status: string | null
  is_featured: boolean | null
  views: number | null
  deleted_at: string | null
  scheduled_at: string | null
  cover_alt: string | null; corrected_at: string | null
}

// Public article shape: the seed Article plus the Phase 2 fields the site shows.
export type PublicArticle = Article & {
  id?: number
  is_featured: boolean
  views: number
  scheduled_at?: string
  deleted_at?: string | null
  cover_alt?: string; corrected_at?: string
}

// An article is visible on the public site when it is Published, or Scheduled
// with a publish time that has already passed. The site is static + Supabase
// REST, so this check runs on every public read instead of relying on a cron.
export function isDuePublished(
  status: string | null | undefined,
  scheduledAt: string | null | undefined,
  now = new Date(),
): boolean {
  if (status === 'published') return true
  if (status === 'scheduled' && scheduledAt) return new Date(scheduledAt).getTime() <= now.getTime()
  return false
}

// Article dates are shown in US format, e.g. "November 25, 2026". Only the
// date part of published_at is used, so a midnight UTC timestamp never shifts
// to the previous day for readers in US time zones.
export function formatUsDate(value: string | null | undefined): string {
  if (!value) return ''
  const parts = value.slice(0, 10).split('-')
  const year = Number(parts[0])
  const month = Number(parts[1])
  const day = Number(parts[2])
  if (!year || !month || !day) return ''
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

// Convert a display date ("November 25, 2026") or an ISO date ("2026-11-25")
// back to the ISO date the articles table stores, so the Admin editor and
// articleToRow never write a display date to Supabase.
export function displayDateToIso(date: string): string {
  if (!date) return ''
  if (/^\d{4}-\d{2}-\d{2}/.test(date)) return date.slice(0, 10)
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return ''
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return parsed.getFullYear() + '-' + month + '-' + day
}

// Full published_at value to store for an article date.
export function toStoredPublishedAt(date: string): string | null {
  const isoDate = displayDateToIso(date)
  return isoDate ? isoDate + 'T00:00:00Z' : null
}

export function rowToArticle(row: ArticleRow): PublicArticle {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.meta_description || row.excerpt || '',
    category: row.category,
    date: formatUsDate(row.published_at),
    author: SITE_NAME,
    excerpt: row.excerpt || '',
    content: row.content ? row.content.split(/\n\s*\n/).filter(Boolean) : [],
    cover: row.cover_image || undefined,
    status: row.status || 'published',
    is_featured: row.is_featured ?? false,
    views: row.views ?? 0,
    scheduled_at: row.scheduled_at || undefined,
    deleted_at: row.deleted_at,
    cover_alt: row.cover_alt || undefined,
    corrected_at: row.corrected_at || undefined,
  }
}

export function articleToRow(a: PublicArticle): Omit<ArticleRow, 'id' | 'corrected_at'> & { corrected_at?: string | null } {
  return {
    slug: a.slug,
    title: a.title,
    category: a.category,
    excerpt: a.excerpt,
    content: a.content.join('\n\n'),
    meta_description: a.description,
    published_at: toStoredPublishedAt(a.date),
    cover_image: a.cover || null,
    status: a.status || 'published',
    is_featured: a.is_featured ?? false,
    views: a.views ?? 0,
    deleted_at: a.deleted_at ?? null,
    scheduled_at: a.scheduled_at ?? null,
    cover_alt: a.cover_alt ?? null,
    ...(a.corrected_at ? { corrected_at: a.corrected_at } : {}),
  }
}

export const HOMEPAGE_ARTICLES_CACHE_KEY = 'newsroom-homepage-articles-v1';
export function loadCachedPublishedArticles(): PublicArticle[] | null {
    try { const raw = localStorage.getItem(HOMEPAGE_ARTICLES_CACHE_KEY); if (!raw) return null; const parsed: unknown = JSON.parse(raw); if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { articles?: unknown }).articles)) return null; const articles = (parsed as { articles: PublicArticle[] }).articles; return articles.length ? articles : null; } catch 
    
    { return null; } } export function saveCachedPublishedArticles(articles: PublicArticle[]): void { try { localStorage.setItem(HOMEPAGE_ARTICLES_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), articles })); } catch { /* ignore: storage must never break the homepage */ } } // Public read: visible articles (Published, or Scheduled and due), newest first,
// featured articles pinned at the top. Falls back to the local seed data when
// Supabase cannot be reached. Trashed articles are never returned.
export async function fetchPublishedArticles(): Promise<PublicArticle[]> {
  if (!supabase) return ARTICLES as PublicArticle[]
  const { data, error } = await supabase
    .from('articles')
    .select('id, slug, title, excerpt, meta_description, cover_image, cover_alt, category, published_at, scheduled_at, status, is_featured, views')
    .is('deleted_at', null)
    .order('published_at', { ascending: false })
    .limit(200)
  if (error || !data) return ARTICLES as PublicArticle[]
  const visible = (data as ArticleRow[]).filter((r) => isDuePublished(r.status, r.scheduled_at))
  visible.sort(
    (x, y) =>
      Number(y.is_featured ?? false) - Number(x.is_featured ?? false) ||
      (y.published_at ?? '').localeCompare(x.published_at ?? ''),
  )
  return visible.map(rowToArticle)
}

// Session cache for full articles: a hover/touch prefetch and the click that
// follows share one request, and re-opening an article in the same visit is
// instant. Failed or empty results are evicted so a later click can retry.
const articleCache = new Map<string, Promise<PublicArticle | null>>()
function cachedArticle(key: string, load: () => Promise<PublicArticle | null>): Promise<PublicArticle | null> {
  const hit = articleCache.get(key)
  if (hit) return hit
  const pending = load().then((article) => {
    if (!article) articleCache.delete(key)
    else {
      if (article.id != null) articleCache.set('id:' + article.id, Promise.resolve(article))
      if (article.slug) articleCache.set('slug:' + article.slug, Promise.resolve(article))
    }
    return article
  }).catch(() => { articleCache.delete(key); return null })
  articleCache.set(key, pending)
  return pending
}
export async function fetchArticleBySlug(slug: string): Promise<PublicArticle | null> {
  return cachedArticle('slug:' + slug, async () => {
    if (!supabase) return (ARTICLES.find((a) => a.slug === slug) as PublicArticle | undefined) ?? null
    const { data, error } = await supabase.from('articles').select('id, slug, title, category, excerpt, content, meta_description, published_at, cover_image, status, is_featured, views, deleted_at, scheduled_at, cover_alt, corrected_at').eq('slug', slug).is('deleted_at', null).maybeSingle()
    if (error || !data) return null
    return rowToArticle(data as ArticleRow)
  })
}
export async function fetchArticleById(id: number): Promise<PublicArticle | null> {
  return cachedArticle('id:' + id, async () => {
    if (!supabase) return (ARTICLES.find((a) => a.id === id) as PublicArticle | undefined) ?? null
    const { data, error } = await supabase.from('articles').select('id, slug, title, category, excerpt, content, meta_description, published_at, cover_image, status, is_featured, views, deleted_at, scheduled_at, cover_alt, corrected_at').eq('id', id).is('deleted_at', null).maybeSingle()
    if (error || !data) return null
    return rowToArticle(data as ArticleRow)
  })
}
// Warm the cache before the click lands. Fire and forget by design.
export function prefetchArticleById(id: number): void { void fetchArticleById(id) }
export function prefetchArticleBySlug(slug: string): void { void fetchArticleBySlug(slug) }

// Related articles for an article page: only the light fields ArticleCard needs, at most 4.
export async function fetchRelatedArticles(category: string, excludeSlug: string): Promise<PublicArticle[]> { const seed = (ARTICLES as PublicArticle[]).filter((a) => a.category === category && a.slug !== excludeSlug).slice(0, 4); if (!supabase) return seed; const { data, error } = await supabase.from('articles').select('id, slug, title, cover_image, category, published_at').eq('category', category).neq('slug', excludeSlug).eq('status', 'published').is('deleted_at', null).order('published_at', { ascending: false }).limit(4); if (error || !data) return seed; return (data as { id: number; slug: string; title: string; cover_image: string | null; category: string; published_at: string | null }[]).map((r) => ({ id: r.id, slug: r.slug, title: r.title, description: '', category: r.category, date: formatUsDate(r.published_at), author: SITE_NAME, excerpt: '', content: [], cover: r.cover_image || undefined, status: 'published', is_featured: false, views: 0 })) } // Admin read: every article row (including Drafts, Scheduled and trashed ones).
export async function fetchAllArticles(): Promise<ArticleRow[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('articles').select('*').order('published_at', { ascending: false })
  if (error || !data) return []
  return data as ArticleRow[]
}

// Views: increments once per browser tab session (the article page guards with
// sessionStorage). Runs through a SECURITY DEFINER function so the public anon
// key can count a view without being allowed to update articles directly.
export async function incrementArticleViews(slug: string): Promise<void> {
  if (!supabase) return
  await supabase.rpc('increment_article_views', { article_slug: slug })
}

// ---- Revision history (Phase 2) ----
export interface ArticleRevision {
  id: number
  article_id: number | null
  article_slug: string | null
  title: string | null
  excerpt: string | null
  meta_description: string | null
  content: string | null
  created_at: string
}

export async function fetchRevisions(articleId: number): Promise<ArticleRevision[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('article_revisions')
    .select('*')
    .eq('article_id', articleId)
    .order('created_at', { ascending: false })
    .limit(20)
  if (error || !data) return []
  return data as ArticleRevision[]
}

export interface RevisionSnapshot {
  article_slug: string
  title: string
  excerpt: string
  meta_description: string
  content: string
}

// Saves a snapshot and keeps at most 20 revisions per article (oldest pruned).
export async function saveRevision(articleId: number, snap: RevisionSnapshot): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('article_revisions').insert({ article_id: articleId, ...snap })
  if (error) return
  const { data } = await supabase
    .from('article_revisions')
    .select('id')
    .eq('article_id', articleId)
    .order('created_at', { ascending: false })
  if (!data || data.length <= 20) return
  const staleIds = (data as { id: number }[]).slice(20).map((r) => r.id)
  await supabase.from('article_revisions').delete().in('id', staleIds)
}

// ---- Homepage settings (Phase 2) ----
export async function fetchHomepageCategories(): Promise<string[]> {
  if (!supabase) return ALL_CATEGORY_SLUGS
  const { data, error } = await supabase.from('site_settings').select('value').eq('key', 'homepage_categories').maybeSingle()
  if (error || !data) return ALL_CATEGORY_SLUGS
  try {
    const parsed = JSON.parse((data as { value: string }).value) as unknown
    if (Array.isArray(parsed)) {
      const slugs = parsed.filter((s): s is string => typeof s === 'string' && ALL_CATEGORY_SLUGS.includes(s))
      if (slugs.length > 0) return slugs
    }
  } catch {
    // fall through to the default
  }
  return ALL_CATEGORY_SLUGS
}

export async function saveHomepageCategories(slugs: string[]): Promise<void> {
  if (!supabase) return
  await supabase
    .from('site_settings')
    .upsert({ key: 'homepage_categories', value: JSON.stringify(slugs) }, { onConflict: 'key' })
}


// Canonical public URL: /<category>/<numeric-id>. Falls back to /article/<slug> when no id is known.
export function articleUrl(a: { category: string; id?: number | null; slug: string }): string {
  return a.id != null ? '/' + a.category + '/' + a.id : '/article/' + a.slug
}

// ---- Newsletter and article feedback (reader features) ----
export async function subscribeNewsletter(email: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Newsletter signup is not available right now.' }
  const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim().toLowerCase() })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
} /* Newsletter subscribers, admin-only read: the SECURITY DEFINER function list_newsletter_subscribers() returns the list newest first. The table has no SELECT policy, so there is no direct-table fallback. */ export interface NewsletterSubscriber { email: string; created_at: string } export async function fetchNewsletterSubscribers(): Promise<NewsletterSubscriber[]> { if (!supabase) return []; const { data, error } = await supabase.rpc('list_newsletter_subscribers'); if (error || !data) return []; return [...(data as NewsletterSubscriber[])].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')) }

export async function submitArticleFeedback(articleId: number, helpful: boolean): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase.from('article_feedback').insert({ article_id: articleId, helpful })
  return !error
}

export async function fetchArticleFeedbackCounts(articleId: number): Promise<{ helpful: number; notHelpful: number }> {
  if (!supabase) return { helpful: 0, notHelpful: 0 }
  const { data, error } = await supabase.rpc('article_feedback_counts', { p_article_id: articleId })
  if (error || !data) return { helpful: 0, notHelpful: 0 }
  const row = Array.isArray(data) ? data[0] : data
  return { helpful: Number(row?.helpful_count ?? 0), notHelpful: Number(row?.not_helpful_count ?? 0) }
}

export async function fetchMostReadArticles(limit = 5): Promise<PublicArticle[]> {
  const list = await fetchPublishedArticles()
  return [...list].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, limit)
}

// ---- Article corrections (moderated) ----
// Readers can only suggest a correction. Nothing they submit changes an
// article directly; the owner reviews every suggestion in /admin.
export interface ArticleCorrection {
  id: number
  article_id: number
  wrong_text: string
  correction: string
  source_url: string
  name: string | null
  email: string | null
  status: string
  created_at: string
}
export interface CorrectionInput {
  article_id: number
  wrong_text: string
  correction: string
  source_url: string
  name?: string
  email?: string
}
export async function submitArticleCorrection(input: CorrectionInput): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Correction reports are not available right now.' }
  const { error } = await supabase.from('article_corrections').insert({ article_id: input.article_id, wrong_text: input.wrong_text.trim(), correction: input.correction.trim(), source_url: input.source_url.trim(), name: input.name?.trim() || null, email: input.email?.trim() || null })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
export async function fetchArticleCorrections(): Promise<ArticleCorrection[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('list_article_corrections')
  if (!error && data) return data as ArticleCorrection[]
  const fallback = await supabase.from('article_corrections').select('*').order('created_at', { ascending: false })
  if (fallback.error || !fallback.data) return []
  const list = fallback.data as ArticleCorrection[]
  return [...list].sort((x, y) => (x.status === 'pending' ? 0 : 1) - (y.status === 'pending' ? 0 : 1) || (y.created_at || '').localeCompare(x.created_at || ''))
}
export async function reviewArticleCorrection(correction: ArticleCorrection, status: 'approved' | 'rejected'): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase.rpc('review_article_correction', { p_id: correction.id, p_status: status })
  if (!error) return true
  const { error: updateError } = await supabase.from('article_corrections').update({ status }).eq('id', correction.id)
  if (updateError) return false
  if (status === 'approved') {
    const today = new Date().toISOString().slice(0, 10)
    await supabase.from('articles').update({ corrected_at: today }).eq('id', correction.article_id)
  }
  return true
}
export async function deleteArticleCorrection(id: number): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase.from('article_corrections').delete().eq('id', id)
  return !error
}

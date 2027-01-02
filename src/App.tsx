import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Link, useParams, Navigate, useSearchParams, useLocation } from 'react-router-dom'
import { ARTICLES } from './data/articles'
import policyPages from './data/policy-pages.json'
import { CATEGORIES, SITE_LOGO_URL, SITE_NAME, SITE_URL, categoryBySlug } from './data/site'
import {
  fetchPublishedArticles, loadCachedPublishedArticles, saveCachedPublishedArticles, fetchArticleBySlug, fetchRelatedArticles, isDuePublished,
  fetchArticleById, articleUrl, prefetchArticleById, prefetchArticleBySlug,
  incrementArticleViews,
  fetchHomepageCategories,
  formatUsDate,
  toStoredPublishedAt,
  ALL_CATEGORY_SLUGS,
  type PublicArticle,
} from './lib/supabase'; import { CookieConsent } from './lib/CookieConsent.tsx'
import { AppShell } from './pages/appShell'
import { SearchBox, ShareButtons, ReadingProgressBar, BookmarkButton, useBookmarks, buildToc, blockAnchorId, searchArticles, renderRichText } from './lib/reader'
import { FontSizeControl, ListenControl, PrintButton, ArticleFeedback, ReportCorrectionForm, NewsletterForm, MostReadList, getSavedFontSize, ARTICLE_FONT_SIZE_PX, FONT_SIZE_KEY, type ArticleFontSize } from './lib/reader-features'
const Admin = lazy(() => import('./pages/Admin'))
const ImageCompressor = lazy(() => import('./pages/ImageCompressor'))
const StudentLoanCalculator = lazy(() => import('./pages/StudentLoanCalculator'))
const Tools = lazy(() => import('./pages/Tools'))
const PaycheckCalculator = lazy(() => import('./pages/MoneyTools').then((m) => ({ default: m.PaycheckCalculator })))
const TipCalculator = lazy(() => import('./pages/MoneyTools').then((m) => ({ default: m.TipCalculator })))
const CompoundInterestCalculator = lazy(() => import('./pages/MoneyTools').then((m) => ({ default: m.CompoundInterestCalculator })))
const CarLoanCalculator = lazy(() => import('./pages/MoneyTools').then((m) => ({ default: m.CarLoanCalculator })))
const BmiCalculator = lazy(() => import('./pages/MoneyTools').then((m) => ({ default: m.BmiCalculator })))
const WordCounter = lazy(() => import('./pages/EverydayTools').then((m) => ({ default: m.WordCounter })))
const AgeCalculator = lazy(() => import('./pages/EverydayTools').then((m) => ({ default: m.AgeCalculator })))
const UnitConverter = lazy(() => import('./pages/EverydayTools').then((m) => ({ default: m.UnitConverter })))
const PasswordGenerator = lazy(() => import('./pages/EverydayTools').then((m) => ({ default: m.PasswordGenerator })))
const QrCodeGenerator = lazy(() => import('./pages/EverydayTools').then((m) => ({ default: m.QrCodeGenerator })))
const ImageResizer = lazy(() => import('./pages/EverydayTools').then((m) => ({ default: m.ImageResizer })))
const HeicToJpgConverter = lazy(() => import('./pages/EverydayTools').then((m) => ({ default: m.HeicToJpgConverter })))
const THEME_KEY = 'newsroom-theme'
type Theme = 'light' | 'dark'

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  if (document.documentElement.classList.contains('dark')) return 'dark'
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch { /* ignore */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export interface SeoArticle {
  headline: string
  description: string
  image?: string
  author: string
  datePublished?: string
  dateModified?: string
  url: string
}

export interface SeoBreadcrumbItem {
  name: string
  url: string
}

export interface SeoOptions {
  canonical?: string
  noindex?: boolean
  ogType?: string
  ogUrl?: string
  ogImage?: string
  twitterTitle?: string
  twitterDescription?: string
  twitterImage?: string
  article?: SeoArticle
  breadcrumbs?: SeoBreadcrumbItem[]
}

const ORGANIZATION_ID = SITE_URL + '/#organization'

function setMetaProperty(prop: string, val?: string) {
  const t = document.querySelector('meta[property="' + prop + '"]')
  if (val === undefined) { t?.remove(); return }
  let el = t
  if (!el) { el = document.createElement('meta'); el.setAttribute('property', prop); document.head.appendChild(el) }
  el.setAttribute('content', val)
}

function setMetaName(name: string, val?: string) {
  const t = document.querySelector('meta[name="' + name + '"]')
  if (val === undefined) { t?.remove(); return }
  let el = t
  if (!el) { el = document.createElement('meta'); el.setAttribute('name', name); document.head.appendChild(el) }
  el.setAttribute('content', val)
}

function setCanonical(href?: string) {
  const t = document.querySelector('link[rel="canonical"]')
  if (href === undefined) { t?.remove(); return }
  let el = t
  if (!el) { el = document.createElement('link'); el.setAttribute('rel', 'canonical'); document.head.appendChild(el) }
  el.setAttribute('href', href)
}

function setJsonLd(id: string, data: unknown) {
  let el = document.getElementById(id) as HTMLScriptElement | null
  if (data === undefined) { el?.remove(); return }
  if (!el) { el = document.createElement('script'); el.id = id; el.type = 'application/ld+json'; document.head.appendChild(el) }
  el.textContent = JSON.stringify(data)
}

// Site-wide Organization + WebSite structured data, set once per page load.
// sameAs: official Facebook Page (The Newsroom).
export function useSiteJsonLd() {
  useEffect(() => {
    setJsonLd('seo-organization', {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: SITE_NAME,
      url: SITE_URL,
      logo: SITE_LOGO_URL,
      sameAs: ['https://www.facebook.com/profile.php?id=61596209297932', 'https://www.youtube.com/@TheNewsroomDailyUS'],
    })
    setJsonLd('seo-website', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': SITE_URL + '/#website',
      name: SITE_NAME,
      url: SITE_URL,
      publisher: { '@id': ORGANIZATION_ID },
    })
  }, [])
}

export function useSeo(title: string, description: string, options: SeoOptions = {}) {
  const optionsKey = JSON.stringify(options)
  useEffect(() => {
    document.title = title + ' | ' + SITE_NAME
    let m = document.querySelector('meta[name="description"]')
    if (m) m.setAttribute('content', description)
    setMetaProperty('og:title', title)
    setMetaProperty('og:description', description)
    setMetaProperty('og:type', options.ogType ?? 'article')
    setMetaProperty('og:url', options.ogUrl)
    setMetaProperty('og:image', options.ogImage)
    setMetaName('twitter:title', options.twitterTitle)
    setMetaName('twitter:description', options.twitterDescription)
    setMetaName('twitter:image', options.twitterImage)
    setMetaName('robots', options.noindex ? 'noindex, nofollow' : undefined)
    setCanonical(options.canonical)
    const article = options.article
    setJsonLd('seo-article', article ? {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.headline,
      description: article.description,
      ...(article.image ? { image: article.image } : {}),
      author: article.author === SITE_NAME
        ? { '@type': 'Organization', '@id': ORGANIZATION_ID, name: SITE_NAME, url: SITE_URL }
        : { '@type': 'Person', name: article.author },
      ...(article.datePublished ? { datePublished: article.datePublished } : {}),
      ...(article.dateModified ? { dateModified: article.dateModified } : {}),
      mainEntityOfPage: { '@type': 'WebPage', '@id': article.url },
      publisher: {
        '@type': 'Organization',
        '@id': ORGANIZATION_ID,
        name: SITE_NAME,
        logo: { '@type': 'ImageObject', url: SITE_LOGO_URL },
      },
    } : undefined)
    const breadcrumbs = options.breadcrumbs
    setJsonLd('seo-breadcrumb', breadcrumbs && breadcrumbs.length > 0 ? {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        item: item.url,
      })),
    } : undefined)
    // The effect depends on the serialised options (optionsKey) below, not
    // on the options object itself, which is recreated on every render.
  }, [title, description, optionsKey])
}

function useArticles(): { articles: PublicArticle[]; loading: boolean } {
  const [articles, setArticles] = useState<PublicArticle[]>(() => loadCachedPublishedArticles() ?? (ARTICLES as PublicArticle[]))
  const [loading, setLoading] = useState(() => loadCachedPublishedArticles() === null)
  useEffect(() => {
    let live = true
    fetchPublishedArticles().then((list) => { if (live) { setArticles(list); saveCachedPublishedArticles(list) } }).catch(() => {}).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])
  return { articles, loading }
}

export function countWords(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean)
  return text.trim() ? words.length : 0
}

const relativeDay = (s: string): string => { const d = new Date(s); if (Number.isNaN(d.getTime())) return s; const n = new Date(); const days = Math.floor((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000); return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days + ' days ago'; }; function ArticleCard({ a }: { a: PublicArticle }) {
  const cat = categoryBySlug(a.category)
  const { isSaved, toggleSaved } = useBookmarks()
  const articleId = a.id
  const saved = articleId != null && isSaved(articleId)
  return (
    <article className="flex h-full flex-col pb-6 border-b border-gray-200 dark:border-[#24405E]">
      {a.cover && (
        <Link to={articleUrl(a)} aria-label={a.title}>
          <img src={a.cover} alt={a.cover_alt || a.title} loading="lazy" decoding="async" width={768} height={432} className="w-full aspect-video object-cover" />
        </Link>
  )}
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-xs font-bold tracking-wide text-[#C8102E]">{cat?.name.toUpperCase()}</p>
        <h3 className="text-[22px] font-bold mt-2 leading-snug">
          <Link to={articleUrl(a)} className="hover:text-[#C8102E] hover:underline">{a.title}</Link>
        </h3>
        <p className="text-[#4B5563] mt-2 line-clamp-2">{a.excerpt}</p>
        <span className="mt-auto flex items-center justify-between gap-3 pt-3">
          <p className="text-sm text-[#4B5563]">{relativeDay(a.date)} | The Newsroom Daily</p>
          <button onClick={() => { if (articleId != null) toggleSaved(articleId) }} disabled={articleId == null} className="inline-flex min-h-[44px] shrink-0 items-center border rounded-full px-4 text-xs font-bold hover:border-[#C8102E] hover:text-[#C8102E]">{saved ? 'Saved' : 'Save'}</button>
        </span>
      </div>
    </article>
  )
}

function RelatedArticles({ a }: { a: PublicArticle }) {
  const [related, setRelated] = useState<PublicArticle[]>([])
  useEffect(() => {
    let live = true
    fetchRelatedArticles(a.category, a.slug).then((list) => { if (live) setRelated(list) }).catch(() => {})
    return () => { live = false }
  }, [a.category, a.slug])
  if (related.length === 0) return null
  return (
    <section className="mt-8 print-hidden">
      <h2 className="text-2xl font-bold">Related articles</h2>
      <div className="grid gap-6 md:grid-cols-2 mt-6">
        {related.map((r) => (<ArticleCard key={r.slug} a={r} />))}
      </div>
    </section>
  )
}


  function Layout({ children }: { children: ReactNode }) { const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false); const location = useLocation()

  useSiteJsonLd()
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* ignore */ }
  }, [theme])
  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [location.pathname, location.search])
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-[#0F2A44] text-white dark:bg-[#081524] dark:text-slate-100 print:hidden">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center justify-between gap-2">
            <button className="md:hidden w-11 h-11 shrink-0 flex items-center justify-center -ml-1" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => { setMenuOpen(!menuOpen); setSearchOpen(false) }}>
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <Link to="/" className="site-header-logo text-center py-3 md:py-4 hover:opacity-90 min-w-0" aria-label="The Newsroom Daily home">
              <span className="site-header-logo-main block font-serif font-black text-4xl md:text-5xl leading-none tracking-tight text-white">The Newsroom</span>
              <span className="mt-1 site-header-logo-daily flex items-center justify-center gap-2 text-[#C8102E] font-black tracking-[0.35em] md:tracking-[0.45em] text-xs md:text-sm">DAILY <span className="inline-block w-3 h-3 bg-[#C8102E]" aria-hidden="true" /></span>
            </Link>
            <span className="flex items-center gap-1.5 shrink-0">
              <button type="button" className="w-11 h-11 flex items-center justify-center rounded-full border border-white/50 text-white hover:border-[#C8102E] hover:text-[#C8102E] dark:border-[#24405E] dark:hover:border-[#C8102E]" aria-label={searchOpen ? 'Close search' : 'Open search'} aria-expanded={searchOpen} onClick={() => { setSearchOpen(!searchOpen); setMenuOpen(false) }}>
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
              </button>
              <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="w-11 h-11 flex items-center justify-center rounded-full border border-gray-300 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-[#24405E] dark:hover:border-[#C8102E]">{theme === 'dark' ? '\u2600\uFE0F' : '\uD83C\uDF19'}</button>
            </span>
          </div>
          <nav className="hidden md:flex flex-wrap items-center justify-center gap-6 md:gap-8 pb-3 md:pb-4 text-xs font-bold uppercase tracking-[0.25em] text-white">
            {/* */}
            {CATEGORIES.map((c) => (<Link key={c.slug} to={'/category/' + c.slug} className="menu-link">{c.name}</Link>))}
            <Link to="/tools" className="menu-link">Tools</Link>
            {/* */}
            {/* */}
            {/* */}
          </nav>
          {searchOpen && (<form className="hidden md:flex gap-0 pb-4" role="search" action="/search" method="get">
            <SearchBox />
          
          </form>)}
          {searchOpen && (
            <div className="md:hidden pb-4">
              <SearchBox />
            </div>
          )}
          {menuOpen && (
            <nav className="md:hidden pb-4 flex flex-col gap-1 text-sm font-bold" aria-label="Mobile menu">
              <Link to="/" className="menu-link" onClick={() => setMenuOpen(false)}>Home</Link>
              {CATEGORIES.map((c) => (<Link key={c.slug} to={'/category/' + c.slug} className="menu-link" onClick={() => setMenuOpen(false)}>{c.name}</Link>))}
              <Link to="/tools" className="menu-link" onClick={() => setMenuOpen(false)}>Tools</Link>
              <Link to="/saved" className="menu-link" onClick={() => setMenuOpen(false)}>Saved</Link>
              <Link to="/about" className="menu-link" onClick={() => setMenuOpen(false)}>About</Link>
              <Link to="/contact" className="menu-link" onClick={() => setMenuOpen(false)}>Contact</Link>
              <Link to="/privacy" className="menu-link" onClick={() => setMenuOpen(false)}>Privacy</Link>
            </nav>
          )}
        </div>
      </header>
      <div className="border-t-2 border-[#C8102E]" />
      <main className="max-w-5xl mx-auto px-4 py-6 md:py-8">{children}</main>
      <footer className="bg-[#0F2A44] text-gray-300 dark:bg-[#081524] dark:text-slate-300 print:hidden"><div className="max-w-5xl mx-auto px-4 py-6 md:py-8"><div className="grid gap-6 md:grid-cols-3"><div><p className="font-serif text-lg font-bold text-white">Categories</p><ul className="mt-1 text-sm">{CATEGORIES.map((c) => (<li key={c.slug}><Link to={'/category/' + c.slug} className="inline-flex min-h-[44px] items-center hover:text-white">{c.name}</Link></li>))}</ul></div><div><p className="font-serif text-lg font-bold text-white">About</p><ul className="mt-1 text-sm"><li><Link to="/about" className="inline-flex min-h-[44px] items-center hover:text-white">About</Link></li><li><Link to="/contact" className="inline-flex min-h-[44px] items-center hover:text-white">Contact</Link></li><li><Link to="/privacy" className="inline-flex min-h-[44px] items-center hover:text-white">Privacy</Link></li><li><Link to="/editorial-policy" className="inline-flex min-h-[44px] items-center hover:text-white">Editorial Policy</Link></li><li><Link to="/corrections-policy" className="inline-flex min-h-[44px] items-center hover:text-white">Corrections Policy</Link></li><li><Link to="/advertising-policy" className="inline-flex min-h-[44px] items-center hover:text-white">Advertising Policy</Link></li>
        <li><Link to="/tools/image-compressor" className="inline-flex min-h-[44px] items-center hover:text-white">Image Compressor</Link></li><li><Link to="/tools/student-loan-payoff-calculator" className="inline-flex min-h-[44px] items-center hover:text-white">Student Loan Payoff Calculator</Link></li><li><Link to="/tools/mortgage-calculator" className="inline-flex min-h-[44px] items-center hover:text-white">Mortgage Calculator</Link></li></ul></div><div><p className="font-serif text-lg font-bold text-white">Follow</p><p className="mt-3 flex gap-3"> <a href="https://www.facebook.com/profile.php?id=61596209297932" target="_blank" rel="noopener noreferrer" title="The Newsroom on Facebook" aria-label="The Newsroom on Facebook" className="w-11 h-11 flex items-center justify-center rounded-full border border-white/40 text-white"><svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg></a><a href="https://www.youtube.com/@TheNewsroomDailyUS" target="_blank" rel="noopener noreferrer" title="The Newsroom Daily on YouTube" aria-label="The Newsroom Daily on YouTube" className="w-11 h-11 flex items-center justify-center rounded-full border border-white/40 text-white"><svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg></a></p></div></div><p className="mt-6 pt-4 border-t border-white/15 text-xs text-slate-400">© {new Date().getFullYear()} {SITE_NAME} | Clear, practical guides for everyday readers.</p></div></footer><CookieConsent />
    </div>
  )
}

function Home() {
  const { articles, loading } = useArticles()
  const [homeCategories, setHomeCategories] = useState<string[]>(ALL_CATEGORY_SLUGS)
  useEffect(() => {
    let live = true
    fetchHomepageCategories().then((list) => { if (live) setHomeCategories(list) }).catch(() => {})
    return () => { live = false }
  }, [])
  useSeo('Home', 'The Newsroom Daily brings clear, practical guides on gaming, tech how-to, money and finance, career and work, and everyday life.', { canonical: SITE_URL + '/', ogUrl: SITE_URL + '/', ogType: 'website' })
  const featured = articles.find((a) => a.is_featured)
  const latest = featured ?? articles[0]
  const visible = articles.filter((a) => isDuePublished(a.status, a.scheduled_at)); const featureExclusions = visible.filter((a) => a.slug !== latest?.slug).slice(0, 2); const feature = visible.find((a) => a.slug !== latest?.slug && a.cover && !featureExclusions.some((n) => n.slug === a.slug))
  const shownCategories = CATEGORIES.filter((c) => homeCategories.includes(c.slug))
  return (
    <div>
      {loading && <p className="text-[#4B5563]">Loading articles...</p>}
      {latest && (
        <section className="bbc-mobile-hero mb-12 md:mb-16 pb-8 md:pb-10 border-b border-gray-200 dark:border-[#24405E]">
          <div className="grid gap-8 md:grid-cols-5 md:gap-6"><div className="home-hero-feature md:col-span-3">{latest.cover && (<img src={latest.cover} alt={latest.cover_alt || latest.title} fetchPriority="high" decoding="async" width={1200} height={675} className="hero-cover w-full aspect-video md:aspect-auto md:h-[440px] object-cover" />)}
          <div className="pt-5">
            <p className="text-xs font-bold tracking-widest text-[#C8102E]">LATEST ARTICLE</p>
            <h1 className="text-4xl md:text-[40px] font-black mt-2 leading-tight"><Link to={articleUrl(latest)} className="hover:text-[#C8102E] hover:underline">{latest.title}</Link></h1>
            <p className="home-hero-excerpt text-[#4B5563] mt-3 line-clamp-2">{latest.excerpt}</p>
            <p className="home-hero-date text-sm text-[#4B5563] mt-3">{latest.date} | The Newsroom Daily</p>
            <Link to={articleUrl(latest)} className="home-hero-cta inline-flex min-h-[44px] items-center mt-4 bg-[#C8102E] text-white font-bold px-5 rounded hover:bg-[#A50D26]">Read the guide &rarr;</Link></div></div><div className="home-most-read md:col-span-2 flex flex-col md:border-l md:border-gray-200 md:dark:border-[#24405E] md:pl-6"><MostReadList articles={visible} compact /></div></div></section>
      )}
      
      <section className="home-latest"><div className="mb-4"><h2 className="text-lg font-bold uppercase tracking-wide text-[#0F2A44] dark:text-slate-100">Latest articles</h2><div className="mt-2 h-[3px] w-10 bg-[#C8102E]" /></div>
      <div className="bbc-mobile-rows grid gap-6 md:grid-cols-3 mb-12 md:mb-16">
        {visible.slice(0, 6).map((a) => (<ArticleCard key={a.slug} a={a} />))}
      </div></section>{feature && (<section className="bbc-mobile-feature mb-12 md:mb-16 pb-8 md:pb-10 border-b border-gray-200 dark:border-[#24405E]"><div className="grid gap-6 md:grid-cols-3 md:gap-8 items-center"><div className="order-2 md:order-1 md:col-span-1"><p className="text-xs font-bold tracking-widest text-[#C8102E]">FEATURED GUIDE</p><h2 className="feature-headline font-serif text-3xl md:text-4xl font-black leading-tight mt-2"><Link to={articleUrl(feature)} className="hover:underline">{feature.title}</Link></h2><p className="text-[#4B5563] mt-3 line-clamp-3">{feature.excerpt}</p><p className="mt-4"><span className="inline-flex min-h-[32px] items-center rounded-full border border-[#C8102E] text-[#C8102E] text-xs font-bold px-3">{(categoryBySlug(feature.category)?.name ?? feature.category).toUpperCase()}</span></p><Link to={articleUrl(feature)} className="inline-flex min-h-[44px] items-center mt-2 text-sm font-bold uppercase tracking-wide text-[#C8102E] hover:underline">Read more &rarr;</Link></div><div className="order-1 md:order-2 md:col-span-2">{feature.cover && (<Link to={articleUrl(feature)}><img src={feature.cover} alt={feature.cover_alt || feature.title} loading="lazy" decoding="async" width={1200} height={675} className="w-full aspect-video object-cover" /></Link>)}</div></div></section>)}<section className="home-newsletter mb-12 md:mb-16 bg-[#0F2A44] dark:bg-[#081524] text-white px-6 py-8 md:px-10 md:py-10"><h2 className="newsletter-title font-serif text-2xl md:text-3xl font-black">Get one useful guide a week</h2><p className="mt-2 text-slate-300">One clear, practical guide in your inbox every week. No spam.</p><NewsletterForm tone="light" /></section>{shownCategories.map((c) => {
        const list = visible.filter((a) => a.category === c.slug)
        if (list.length === 0) {
          return (
            <section key={c.slug} className="bbc-mobile-category mb-12 md:mb-16">
              <div className="flex items-end justify-between gap-4 mb-4"><div><h2 className="text-lg font-bold uppercase tracking-wide text-[#0F2A44] dark:text-slate-100"><Link to={'/category/' + c.slug} className="hover:text-[#C8102E] hover:underline">{c.name}</Link></h2><div className="mt-2 h-[3px] w-10 bg-[#C8102E]" /></div><Link to={'/category/' + c.slug} className="inline-flex min-h-[44px] shrink-0 items-center text-sm font-bold text-[#C8102E] hover:underline">View all &rarr;</Link></div>
              <p className="text-[#4B5563] mt-2">{c.description}</p>
              <p className="text-[#4B5563] mt-2">More guides in this category are coming soon.</p>
            </section>
          )
        }
        return (
          <section key={c.slug} className="bbc-mobile-category mb-12 md:mb-16">
            <div className="flex items-end justify-between gap-4 mb-4"><div><h2 className="text-lg font-bold uppercase tracking-wide text-[#0F2A44] dark:text-slate-100"><Link to={'/category/' + c.slug} className="hover:text-[#C8102E] hover:underline">{c.name}</Link></h2><div className="mt-2 h-[3px] w-10 bg-[#C8102E]" /></div><Link to={'/category/' + c.slug} className="inline-flex min-h-[44px] shrink-0 items-center text-sm font-bold text-[#C8102E] hover:underline">View all &rarr;</Link></div>
            <p className="text-[#4B5563] mt-2">{c.description}</p>
            <div className="grid gap-6 md:grid-cols-2 mt-6">
              {list.slice(0, 4).map((a) => (<ArticleCard key={a.slug} a={a} />))}
            </div>
          </section>
        )
      })}<section className="home-more-guides mb-12 md:mb-16"><div className="mb-4"><h2 className="text-lg font-bold uppercase tracking-wide text-[#0F2A44] dark:text-slate-100">More guides</h2><div className="mt-2 h-[3px] w-10 bg-[#C8102E]" /></div><div className="border-t border-gray-200 dark:border-[#24405E]">{visible.slice(6).map((a) => (<article key={a.slug} className="flex flex-col gap-1 border-b border-gray-200 dark:border-[#24405E] py-4"><h3 className="text-[18px] font-bold leading-snug"><Link to={articleUrl(a)} className="hover:text-[#C8102E] hover:underline">{a.title}</Link></h3><p className="text-sm text-[#4B5563] line-clamp-1">{a.excerpt}</p><p className="text-xs text-[#4B5563]">{relativeDay(a.date)}</p></article>))}</div></section>
      
    </div>
  )
}

function CategoryPage() {
  const { slug } = useParams()
  const cat = slug ? categoryBySlug(slug) : undefined
  const { articles, loading } = useArticles()
  useSeo(cat ? cat.name : 'Category', cat ? cat.description : 'Browse articles by category on The Newsroom Daily.', cat ? { canonical: SITE_URL + '/category/' + cat.slug, ogUrl: SITE_URL + '/category/' + cat.slug, ogType: 'website' } : { noindex: true })
  const list = articles.filter((a) => a.category === slug && isDuePublished(a.status, a.scheduled_at))
  if (!cat) return <p>Category not found. <Link to="/" className="text-[#C8102E] underline">Go home</Link></p>
  return (
    <div>
      <h1 className="text-3xl font-black">{cat.name}</h1>
      <p className="text-[#4B5563] mt-2">{cat.description}</p>
      {loading && <p className="text-[#4B5563] mt-4">Loading articles...</p>}
      {list.length === 0 ? (<p className="text-[#4B5563] mt-4">No articles in this category yet.</p>) : (
        <div className="grid gap-4 md:grid-cols-2 mt-6">
          {list.map((a) => (<ArticleCard key={a.slug} a={a} />))}
        </div>
      )}
    </div>
  )
}

function SearchPage() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const { articles, loading } = useArticles()
  useSeo('Search: ' + q, 'Search results for "' + q + '" on The Newsroom Daily.', { noindex: true })
  const results = searchArticles(articles, q)
  return (
    <div>
      <h1 className="text-3xl font-black">Search results for &ldquo;{q}&rdquo;</h1>
      {loading && <p className="text-[#4B5563] mt-4">Loading articles...</p>}
      {results.length === 0 ? (<p className="text-[#4B5563] mt-4">No articles matched your search.</p>) : (
        <div className="grid gap-4 md:grid-cols-2 mt-6">
          {results.map((a) => (<ArticleCard key={a.slug} a={a} />))}
        </div>
      )}
    </div>
  )
}

function SavedPage() {
  const { articles, loading } = useArticles()
  const { savedIds } = useBookmarks()
  useSeo('Saved', 'Your saved articles on The Newsroom Daily.', { noindex: true })
  const list = articles.filter((a) => a.id != null && savedIds.includes(a.id))
  return (
    <div>
      <h1 className="text-3xl font-black">Saved articles</h1>
      {loading && <p className="text-[#4B5563] mt-4">Loading articles...</p>}
      {list.length === 0 ? (<p className="text-[#4B5563] mt-4">No saved articles yet. Use the Save button on an article to keep it here.</p>) : (
        <div className="grid gap-4 md:grid-cols-2 mt-6">
          {list.map((a) => (<ArticleCard key={a.slug} a={a} />))}
        </div>
      )}
    </div>
  )
}

// Sources are stored as one content block ("Sources: url - url"). Render
// a clean link list labelled by domain only; titles are never invented.
function SourcesBlock({ block }: { block: string }) {
  const urls = block.match(/https?:\/\/[^\s)]+/g) ?? []
  if (urls.length === 0) return <p>{renderRichText(block)}</p>
  return (
    <div className="scroll-mt-24">
      <h2 className="text-2xl font-bold mt-2">Sources</h2>
      <ul className="mt-3 space-y-1">
        {urls.map((raw) => {
          const url = raw.replace(/[.,;:!?]+$/, '')
          let label = url
          try { label = new URL(url).hostname.replace(/^www\./, '') } catch { /* keep url */ }
          return (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-[#C8102E] underline">{label}</a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ArticlePage() {
  const { slug, category, id } = useParams()
  const [a, setA] = useState<PublicArticle | null>(null)
  const [loading, setLoading] = useState(true)
  const [fontSize, setFontSize] = useState<ArticleFontSize>(getSavedFontSize)
  const [tocOpen, setTocOpen] = useState(false)
  const toc = buildToc(a?.content ?? [])
  useEffect(() => {
    try { localStorage.setItem(FONT_SIZE_KEY, fontSize) } catch { /* ignore */ }
  }, [fontSize])
  useEffect(() => {
    let live = true
    setLoading(true)
    const run = async () => {
      const article = id ? await fetchArticleById(Number(id)) : slug ? await fetchArticleBySlug(slug) : null
      if (!live) return
      setA(article)
      setLoading(false)
      if (article) {
        const key = 'newsroom-viewed-' + article.slug
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1')
          void incrementArticleViews(article.slug)
        }
      }
    }
    run().catch(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, slug])
  const articleUrlValue = a ? SITE_URL + articleUrl(a) : undefined
  const publishedAt = a ? toStoredPublishedAt(a.date) ?? undefined : undefined
  useSeo(a ? a.title : 'Article', a ? a.description : 'Read a guide on The Newsroom Daily.', a && articleUrlValue ? {
    canonical: articleUrlValue,
    ogUrl: articleUrlValue,
    ogImage: a.cover,
    twitterTitle: a.title,
    twitterDescription: a.description,
    twitterImage: a.cover,
    article: {
      headline: a.title,
      description: a.description,
      image: a.cover,
      author: a.author || SITE_NAME,
      datePublished: publishedAt,
      dateModified: a.corrected_at ?? publishedAt,
      url: articleUrlValue,
    },
    breadcrumbs: [
      { name: 'Home', url: SITE_URL + '/' },
      { name: categoryBySlug(a.category)?.name ?? a.category, url: SITE_URL + '/category/' + a.category },
      { name: a.title, url: articleUrlValue },
    ],
  } : undefined)
  if (loading) return <p className="text-[#4B5563]">Loading article...</p>
  if (!a) return <p>Article not found. <Link to="/" className="text-[#C8102E] underline">Go home</Link></p>
  if (category && a.category !== category) return <Navigate to={articleUrl(a)} replace />
  const words = countWords(a.content.join(' '))
  const minutes = Math.max(1, Math.ceil(words / 200))
  return (
    <article className="bbc-article-page w-full">
      <ReadingProgressBar />
      <header className="bbc-article-headline-block mx-auto w-full max-w-[728px] text-left"><p className="text-xs font-bold tracking-wide text-[#C8102E]">{categoryBySlug(a.category)?.name.toUpperCase()}</p>
      <h1 className="bbc-article-headline font-serif text-3xl md:text-4xl lg:text-[42px] lg:leading-[48px] font-black mt-2 leading-tight">{a.title}</h1>
      <p className="text-sm text-[#4B5563] mt-3">{a.date} | The Newsroom Daily | {minutes} min read</p>
      <div className="mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto print-hidden" data-testid="reader-controls" aria-label="Article toolbar">
        <FontSizeControl size={fontSize} onChange={setFontSize} />
        <ListenControl text={a.content.join(' ')} title={a.title} />
        <PrintButton />
        <span className="mx-0.5 h-6 w-px shrink-0 bg-[#0F2A44]/15 dark:bg-[#24405E]" aria-hidden="true" />
        <ShareButtons article={a} />
        <BookmarkButton article={a} />
      </div>
      <div className="mt-5 flex items-center gap-3"><span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F2A44] text-base font-bold text-white dark:bg-[#24405E]">{a.author ? a.author.charAt(0).toUpperCase() : 'N'}</span><span><span className="block text-[15px] font-bold leading-tight text-[#0F2A44] dark:text-white">{a.author}</span><span className="block text-sm leading-tight text-[#4B5563] dark:text-slate-400">{a.author === 'The Newsroom Daily' ? 'Editorial team' : SITE_NAME}</span></span></div>{toc.length > 0 && (
        <nav aria-label="Table of contents" className="mt-6 w-full max-w-full box-border overflow-hidden bg-white border rounded-lg p-5 shadow-sm dark:bg-[#122840] dark:border-[#24405E] print-hidden">
          <button type="button" data-testid="toc-toggle" aria-expanded={tocOpen} aria-controls="toc-list" onClick={() => setTocOpen(!tocOpen)} className="flex w-full items-center justify-between gap-2 text-left font-bold text-[#0F2A44] dark:text-slate-100">
            <span>On this page</span>
            <svg className={tocOpen ? 'h-4 w-4 shrink-0 rotate-180 transition-transform' : 'h-4 w-4 shrink-0 transition-transform'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {tocOpen && (
            <ul id="toc-list" className="mt-2 space-y-1">
              {toc.map((t) => (<li key={t.id}><a href={'#' + t.id} onClick={() => setTocOpen(false)} className="text-[#C8102E] hover:underline break-words">{t.label}</a></li>))}
            </ul>
          )}
        </nav>
      )}
      </header>{a.cover && (<figure className="bbc-article-hero mx-auto mt-8 w-full max-w-[930px]"><img src={a.cover} alt={a.cover_alt || a.title} fetchPriority="high" decoding="async" width={1200} height={675} className="w-full rounded-lg print:hidden" /><figcaption className="mx-auto mt-2 w-full max-w-[728px] text-sm text-[#4B5563] dark:text-slate-400">Cover image &middot; {SITE_NAME}</figcaption></figure>)}
      <div className="bbc-article-body mx-auto w-full max-w-[728px]"><div data-testid="article-body" data-font-size={fontSize} style={{ fontSize: ARTICLE_FONT_SIZE_PX[fontSize] }} className="bbc-article-body-text mt-6 space-y-4 leading-relaxed bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E] lg:space-y-0 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:dark:bg-transparent">
        {a.content.map((block, i) => {
          if (block.startsWith('## ')) return <h2 key={i} id={blockAnchorId(a.content, i)} className="text-2xl font-bold mt-2 scroll-mt-24">{block.slice(3)}</h2>
          if (/^\s*sources?\s*:/i.test(block)) return <SourcesBlock key={i} block={block} />
          return <p key={i} id={blockAnchorId(a.content, i)} className="scroll-mt-24">{renderRichText(block)}</p>
        })}
      </div>
      {a.corrected_at && <p data-testid="article-corrected" className="mt-3 text-sm text-[#4B5563] dark:text-slate-400">Corrected: {formatUsDate(a.corrected_at)}</p>}
      {a.id != null && <ArticleFeedback articleId={a.id} />}
      {a.id != null && <ReportCorrectionForm articleId={a.id} />}
      <div className="mt-6 print-hidden">
        <ShareButtons article={a} />
      </div>
      </div><div className="mx-auto w-full max-w-[930px]"><RelatedArticles a={a} />
      <p className="mt-8 print-hidden"><Link to="/" className="text-[#C8102E] underline">&larr; Back to home</Link></p></div>
    </article>
  )
}

// Policy and trust pages share one content source with the prerender
// script (src/data/policy-pages.json) so the static HTML and the app
// can never drift apart. Publication identity only, no personal details.
interface PolicyPageData {
  route: string
  title: string
  heading: string
  description: string
  updated: string
  sections: { h: string; p: string[] }[]
}

function PolicyPage({ route }: { route: string }) {
  const page = (policyPages as PolicyPageData[]).find((entry) => entry.route === route)
  useSeo(page ? page.title : 'Page', page ? page.description : '', page ? { canonical: SITE_URL + page.route, ogUrl: SITE_URL + page.route, ogType: 'website' } : { noindex: true })
  if (!page) return null
  return (
    <div>
      <h1 className="text-3xl font-black">{page.heading}</h1>
      <p className="text-sm text-[#4B5563] mt-2">Last updated: {page.updated}</p>
      <div className="mt-4 space-y-4 leading-relaxed bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
        {page.sections.map((section) => (
          <section key={section.h}>
            <h2 className="text-xl font-black">{section.h}</h2>
            {section.p.map((paragraph) => (
              <p key={paragraph} className="mt-2">{paragraph}</p>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}

// Admin must never be indexed. The wrapper sets robots noindex for the
// /admin route only; useSeo on reader pages clears it again on navigation.
function AdminNoIndex() {
  useEffect(() => {
    setMetaName('robots', 'noindex, nofollow')
    setCanonical(undefined)
  }, [])
  return <Admin />
}

function MoneyField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">{label}</span>
      <span className="mt-1 flex items-center rounded border border-gray-300 bg-white px-3 dark:border-[#24405E] dark:bg-[#0B1E33]">
        <span className="text-[#4B5563]" aria-hidden="true">$</span>
        <input type="number" min="0" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-transparent px-2 py-2 outline-none dark:text-slate-100" />
      </span>
      {hint && <span className="mt-1 block text-xs text-[#4B5563] dark:text-slate-400">{hint}</span>}
    </label>
  )
}

function MortgageCalculatorPage() {
  useSeo('Mortgage Calculator', 'Free mortgage calculator: estimate your monthly payment with principal, interest, taxes, insurance, HOA and PMI, plus total interest and payoff date.', {
    canonical: SITE_URL + '/tools/mortgage-calculator',
    ogUrl: SITE_URL + '/tools/mortgage-calculator',
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', url: SITE_URL + '/' },
      { name: 'Mortgage Calculator', url: SITE_URL + '/tools/mortgage-calculator' },
    ],
  })
  const [homePrice, setHomePrice] = useState('400000')
  const [downPayment, setDownPayment] = useState('80000')
  const [downMode, setDownMode] = useState<'amount' | 'percent'>('amount')
  const [rate, setRate] = useState('6.5')
  const [term, setTerm] = useState('30')
  const [tax, setTax] = useState('4800')
  const [insurance, setInsurance] = useState('1800')
  const [hoa, setHoa] = useState('0')
  const [pmi, setPmi] = useState('0')

  const price = Math.max(0, parseFloat(homePrice) || 0)
  const downRaw = Math.max(0, parseFloat(downPayment) || 0)
  const down = downMode === 'percent' ? (price * downRaw) / 100 : downRaw
  const downPct = price > 0 ? (down / price) * 100 : 0
  const apr = Math.max(0, parseFloat(rate) || 0)
  const years = Math.max(0, parseInt(term, 10) || 0)
  const months = years * 12
  const annualTax = Math.max(0, parseFloat(tax) || 0)
  const annualInsurance = Math.max(0, parseFloat(insurance) || 0)
  const monthlyHoa = Math.max(0, parseFloat(hoa) || 0)
  const annualPmi = Math.max(0, parseFloat(pmi) || 0)

  const loan = Math.max(0, price - down)
  const monthlyRate = apr / 100 / 12
  const principalInterest = loan > 0 && months > 0
    ? monthlyRate === 0 ? loan / months : (loan * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months))
    : 0
  const monthlyTax = annualTax / 12
  const monthlyInsurance = annualInsurance / 12
  const monthlyPmi = annualPmi / 12
  const totalMonthly = principalInterest + monthlyTax + monthlyInsurance + monthlyHoa + monthlyPmi
  const totalInterest = principalInterest * months - loan
  const totalPaid = totalMonthly * months
  const valid = price > 0 && down < price && months > 0
  const payoff = new Date()
  payoff.setMonth(payoff.getMonth() + months)
  const payoffLabel = payoff.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const schedule: { year: number; interest: number; principal: number; balance: number }[] = []
  if (valid && loan > 0) {
    let balance = loan
    for (let y = 1; y <= years; y++) {
      let yInterest = 0
      let yPrincipal = 0
      for (let m = 0; m < 12; m++) {
        const interest = balance * monthlyRate
        const principal = Math.min(balance, principalInterest - interest)
        yInterest += interest
        yPrincipal += principal
        balance -= principal
      }
      schedule.push({ year: y, interest: yInterest, principal: yPrincipal, balance: Math.max(0, balance) })
    }
  }

  const usd = (n: number, digits = 0) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits })
  const parts = [
    { label: 'Principal and interest', amount: principalInterest, color: '#0F2A44' },
    { label: 'Property tax', amount: monthlyTax, color: '#C8102E' },
    { label: 'Homeowners insurance', amount: monthlyInsurance, color: '#4B5563' },
    { label: 'HOA dues', amount: monthlyHoa, color: '#9CA3AF' },
    { label: 'PMI', amount: monthlyPmi, color: '#D97706' },
  ]

  return (
    <AppShell
      name="Mortgage Calculator"
      intro="Work out your monthly mortgage payment, total interest, and payoff date. Enter your numbers below and the results update instantly. Everything runs in your browser, nothing is sent anywhere."
      howTo={[
        'Enter the home price and your down payment, as an amount or a percentage.',
        'Enter the interest rate and loan term.',
        'Add property tax, homeowners insurance, HOA dues, and PMI if they apply.',
        'Your monthly payment, total interest, payoff date, and year-by-year breakdown update instantly.',
      ]}
      related={[
        { name: 'Car Loan Calculator', path: '/tools/car-loan-calculator', description: 'Estimate your monthly car payment, total interest, and total cost.' },
        { name: 'Paycheck Calculator', path: '/tools/paycheck-calculator', description: 'Estimate your take-home pay after taxes, 401(k), and other deductions.' },
        { name: 'Student Loan Payoff Calculator', path: '/tools/student-loan-payoff-calculator', description: 'See your debt-free date and how extra payments can save you interest.' },
      ]}
      disclaimer="This is an estimate, not financial advice. Property tax, insurance, HOA dues and PMI can change over time, and your lender's actual payment may differ."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
          <MoneyField label="Home price" value={homePrice} onChange={setHomePrice} />
          <div>
            <span className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">Down payment</span>
            <span className="mt-1 flex items-center gap-2">
              <span className="flex flex-1 items-center rounded border border-gray-300 bg-white px-3 dark:border-[#24405E] dark:bg-[#0B1E33]">
                <span className="text-[#4B5563]" aria-hidden="true">{downMode === 'percent' ? '%' : '$'}</span>
                <input type="number" min="0" inputMode="decimal" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} className="w-full bg-transparent px-2 py-2 outline-none dark:text-slate-100" />
              </span>
              <span className="flex rounded border border-gray-300 overflow-hidden dark:border-[#24405E]" role="group" aria-label="Down payment type">
                <button type="button" aria-pressed={downMode === 'amount'} onClick={() => { if (downMode === 'percent') { setDownPayment(String(Math.round(down))); setDownMode('amount') } }} className={downMode === 'amount' ? 'bg-[#0F2A44] px-3 py-2 text-sm font-bold text-white' : 'px-3 py-2 text-sm font-bold text-[#0F2A44] dark:text-slate-100'}>$</button>
                <button type="button" aria-pressed={downMode === 'percent'} onClick={() => { if (downMode === 'amount') { setDownPayment(downPct > 0 ? String(Math.round(downPct * 10) / 10) : '20'); setDownMode('percent') } }} className={downMode === 'percent' ? 'bg-[#0F2A44] px-3 py-2 text-sm font-bold text-white' : 'px-3 py-2 text-sm font-bold text-[#0F2A44] dark:text-slate-100'}>%</button>
              </span>
            </span>
            <span className="mt-1 block text-xs text-[#4B5563] dark:text-slate-400">Down payment: {usd(down)} ({downPct.toFixed(1)}% of the home price). Loan amount: {usd(loan)}.</span>
          </div>
          <label className="block">
            <span className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">Interest rate (APR %)</span>
            <span className="mt-1 flex items-center rounded border border-gray-300 bg-white px-3 dark:border-[#24405E] dark:bg-[#0B1E33]">
              <input type="number" min="0" step="0.01" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} className="w-full bg-transparent px-2 py-2 outline-none dark:text-slate-100" />
              <span className="text-[#4B5563]" aria-hidden="true">%</span>
            </span>
          </label>
          <label className="block">
            <span className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">Loan term</span>
            <select value={term} onChange={(e) => setTerm(e.target.value)} className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 outline-none dark:border-[#24405E] dark:bg-[#0B1E33] dark:text-slate-100">
              <option value="30">30 years</option>
              <option value="20">20 years</option>
              <option value="15">15 years</option>
            </select>
          </label>
          <MoneyField label="Property tax (per year)" value={tax} onChange={setTax} />
          <MoneyField label="Homeowners insurance (per year)" value={insurance} onChange={setInsurance} />
          <MoneyField label="HOA dues (per month)" value={hoa} onChange={setHoa} />
          <MoneyField label="PMI (per year)" value={pmi} onChange={setPmi} hint={downPct > 0 && downPct < 20 ? 'Your down payment is under 20%, so most lenders require PMI. It is often 0.5% to 1% of the loan amount per year.' : 'PMI is usually only required when the down payment is under 20%. Enter 0 if it does not apply.'} />
        </div>
        <div>
          {!valid ? (
            <div className="bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
              <p className="font-bold text-[#C8102E]">Check your numbers</p>
              <p className="text-[#4B5563] mt-2">Enter a home price above zero, a down payment smaller than the home price, and a loan term.</p>
            </div>
          ) : (
            <div className="bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
              <p className="text-sm font-bold tracking-wide text-[#C8102E]">MONTHLY PAYMENT</p>
              <p className="font-serif text-4xl font-black mt-1">{usd(totalMonthly, 2)}<span className="text-lg font-bold text-[#4B5563]"> /mo</span></p>
              <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full" aria-hidden="true">
                {parts.filter((p) => p.amount > 0).map((p) => (
                  <span key={p.label} style={{ width: (p.amount / totalMonthly) * 100 + '%', backgroundColor: p.color }} />
                ))}
              </div>
              <ul className="mt-4 space-y-2">
                {parts.map((p) => (
                  <li key={p.label} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.label}</span>
                    <span className="font-bold">{usd(p.amount, 2)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-6 space-y-2 border-t border-gray-200 pt-4 text-sm dark:border-[#24405E]">
                <div className="flex justify-between gap-3"><dt className="text-[#4B5563]">Loan amount</dt><dd className="font-bold">{usd(loan)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#4B5563]">Total interest paid</dt><dd className="font-bold">{usd(totalInterest)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#4B5563]">Total of all payments</dt><dd className="font-bold">{usd(totalPaid)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#4B5563]">Payoff date</dt><dd className="font-bold">{payoffLabel}</dd></div>
              </dl>
              <p className="mt-4 text-xs text-[#4B5563] dark:text-slate-400">This is an estimate, not financial advice. Property tax, insurance, HOA dues and PMI can change over time, and your lender&rsquo;s actual payment may differ.</p>
            </div>
          )}
        </div>
      </div>
      {valid && schedule.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold">Year-by-year breakdown</h2>
          <p className="text-[#4B5563] mt-2">How much of each year&rsquo;s payments goes to interest and how much pays down the loan.</p>
          <div className="mt-4 overflow-x-auto bg-white border rounded-lg shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left dark:border-[#24405E]">
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3 text-right">Interest paid</th>
                  <th className="px-4 py-3 text-right">Principal paid</th>
                  <th className="px-4 py-3 text-right">Remaining balance</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((row) => (
                  <tr key={row.year} className="border-b border-gray-100 dark:border-[#24405E]/50">
                    <td className="px-4 py-2 font-bold">{row.year}</td>
                    <td className="px-4 py-2 text-right">{usd(row.interest)}</td>
                    <td className="px-4 py-2 text-right">{usd(row.principal)}</td>
                    <td className="px-4 py-2 text-right">{usd(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppShell>
  )
}


function NotFoundPage() {
  useSeo('Page Not Found', 'The page you are looking for could not be found on The Newsroom Daily.', { noindex: true })
  return (
    <div>
      <h1 className="text-3xl font-black">404: Page Not Found</h1>
      <p className="mt-4 leading-relaxed">Sorry, the page you are looking for does not exist or may have moved.</p>
      <p className="mt-4"><Link to="/" className="text-[#C8102E] underline">Back to home</Link></p>
      <ul className="mt-4 space-y-2">
        {CATEGORIES.map((c) => (
          <li key={c.slug}><Link to={'/category/' + c.slug} className="text-[#C8102E] underline">{c.name}</Link></li>
        ))}
      </ul>
    </div>
  )
}

// Article links fetch the full article from Supabase on click, which readers
// feel as a slow load. Prefetch on hover, keyboard focus, or first touch so
// the article is already in cache when the click lands. One delegated
// listener covers every article link (cards, hero, most-read, related)
// without changing any markup or design.
function useArticlePrefetch() {
  useEffect(() => {
    const onIntent = (e: Event) => {
      const anchor = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor || anchor.origin !== window.location.origin) return
      const parts = anchor.pathname.split('/').filter(Boolean)
      if (parts.length !== 2) return
      if (parts[0] === 'article') { prefetchArticleBySlug(decodeURIComponent(parts[1])); return }
      if (ALL_CATEGORY_SLUGS.includes(parts[0]) && /^\d+$/.test(parts[1])) prefetchArticleById(Number(parts[1]))
    }
    document.addEventListener('pointerover', onIntent, { passive: true })
    document.addEventListener('focusin', onIntent)
    document.addEventListener('touchstart', onIntent, { passive: true })
    return () => {
      document.removeEventListener('pointerover', onIntent)
      document.removeEventListener('focusin', onIntent)
      document.removeEventListener('touchstart', onIntent)
    }
  }, [])
}

export default function App() {
  useArticlePrefetch()
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-6 text-[#4B5563]">Loading...</p>}>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/article/:slug" element={<ArticlePage />} />
            <Route path="/:category/:id" element={<ArticlePage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/about" element={<PolicyPage route="/about" />} />
            <Route path="/tools" element={<Tools />} /> <Route path="/tools/image-compressor" element={<ImageCompressor />} />
            <Route path="/contact" element={<PolicyPage route="/contact" />} />
            <Route path="/privacy" element={<PolicyPage route="/privacy" />} />
            <Route path="/editorial-policy" element={<PolicyPage route="/editorial-policy" />} />
            <Route path="/corrections-policy" element={<PolicyPage route="/corrections-policy" />} />
            <Route path="/advertising-policy" element={<PolicyPage route="/advertising-policy" />} />
<Route path="/tools/mortgage-calculator" element={<MortgageCalculatorPage />} />
            <Route path="/tools/student-loan-payoff-calculator" element={<StudentLoanCalculator />} />
            <Route path="/tools/paycheck-calculator" element={<PaycheckCalculator />} />
            <Route path="/tools/tip-calculator" element={<TipCalculator />} />
            <Route path="/tools/compound-interest-calculator" element={<CompoundInterestCalculator />} />
            <Route path="/tools/car-loan-calculator" element={<CarLoanCalculator />} />
            <Route path="/tools/bmi-calculator" element={<BmiCalculator />} />
            <Route path="/tools/word-counter" element={<WordCounter />} />
            <Route path="/tools/age-calculator" element={<AgeCalculator />} />
            <Route path="/tools/unit-converter" element={<UnitConverter />} />
            <Route path="/tools/password-generator" element={<PasswordGenerator />} />
            <Route path="/tools/qr-code-generator" element={<QrCodeGenerator />} />
            <Route path="/tools/image-resizer" element={<ImageResizer />} />
            <Route path="/tools/heic-to-jpg-converter" element={<HeicToJpgConverter />} />
            <Route path="/admin" element={<AdminNoIndex />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </Suspense>
    </BrowserRouter>
  )
}

// Consent-gated Google Analytics 4 loader.
// The gtag script is only loaded after the visitor accepts cookies
// (localStorage "newsroom-cookie-consent" === "accepted").

declare global {
  interface Window {
    dataLayer: unknown[]
    gtag: (...args: unknown[]) => void
  }
}

const CONSENT_KEY = 'newsroom-cookie-consent'
const FALLBACK_MEASUREMENT_ID = 'G-8LXK6B2T80'

let loaded = false
let lastPath = ''

export function initAnalytics() {
  const measurementId =
    (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) ||
    FALLBACK_MEASUREMENT_ID
  if (!measurementId) return

  const sendPageView = () => {
    if (!loaded || typeof window.gtag !== 'function') return
    const path = window.location.pathname + window.location.search
    if (path === lastPath) return
    lastPath = path
    window.gtag('event', 'page_view', {
      page_location: window.location.href,
      page_path: path,
      page_title: document.title,
    })
  }

  const load = () => {
    if (loaded) return
    try {
      if (window.localStorage.getItem(CONSENT_KEY) !== 'accepted') return
    } catch {
      return
    }
    loaded = true
    window.dataLayer = window.dataLayer || []
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer.push(args)
    }
    window.gtag('js', new Date())
    window.gtag('config', measurementId, { send_page_view: false })
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
    document.head.appendChild(script)
    sendPageView()
  }

  window.addEventListener('newsroom-consent-accepted', load)

  // SPA route changes: history API + back/forward navigation.
  const schedulePageView = () => window.setTimeout(sendPageView, 0)
  const originalPushState = window.history.pushState.bind(window.history)
  const originalReplaceState = window.history.replaceState.bind(window.history)
  window.history.pushState = (...args: Parameters<History['pushState']>) => {
    originalPushState(...args)
    schedulePageView()
  }
  window.history.replaceState = (...args: Parameters<History['replaceState']>) => {
    originalReplaceState(...args)
    schedulePageView()
  }
  window.addEventListener('popstate', schedulePageView)

  load()
}

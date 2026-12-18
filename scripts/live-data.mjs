// Shared production build safety for sitemap + prerender.
// Production builds must use live Supabase data. Seed fallback is only
// for local/preview builds, or when ALLOW_SEED_FALLBACK=1 is explicit.
export function isProductionBuild() {
  if (process.env.ALLOW_SEED_FALLBACK === '1') return false;
  if (process.env.REQUIRE_LIVE_DATA === '1') return true;
  if (process.env.CF_PAGES === '1' && process.env.CF_PAGES_BRANCH === 'main') return true;
  if (process.env.VERCEL_ENV === 'production') return true;
  return false;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function fetchWithRetry(url, options, label) {
  const delays = [0, 2000, 5000, 10000];
  let lastError;
  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt]) await sleep(delays[attempt]);
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      lastError = new Error('Supabase request failed: ' + response.status + ' ' + response.statusText);
      if (response.status < 500 && response.status !== 429) break;
    } catch (error) { lastError = error; }
    console.warn('[' + label + '] Supabase fetch attempt ' + (attempt + 1) + ' failed: ' + lastError.message);
  }
  throw lastError;
}
export function requireLiveData(label, error) {
  if (isProductionBuild()) {
    console.error('[' + label + '] PRODUCTION BUILD ABORTED: live Supabase data unavailable (' + error.message + '). Seed fallback is forbidden in production; last successful deployment stays live.');
    process.exit(1);
  }
  console.warn('[' + label + '] Supabase unavailable (' + error.message + '); seed fallback allowed for non-production build.');
}

import apiClient from './apiClient.js';

/**
 * Shared reads of public data that several parts of one page need at the same time
 * (categories for the menu, footer and page; brands; shop settings; homepage banners).
 *
 * - One request per address: components asking at the same moment share the answer.
 * - Answers are reused for one minute, then read again.
 * - Any change made through the API (an admin save, delete, login…) clears the cache, so edits show at once.
 * - The first answer may come from the early requests started in index.html (window.__SIVA_PREFETCH__)
 *   while the app code was still downloading. If such a request failed, the normal API call is made instead.
 *
 * Only public, read-only data goes through here – never account, admin or stock figures.
 */
const TTL_MS = 60_000;
const SAFE_METHODS = ['get', 'head', 'options'];
const cache = new Map(); // path → { promise, time, value? }

apiClient.interceptors.response.use((response) => {
  const method = (response.config?.method ?? 'get').toLowerCase();
  if (!SAFE_METHODS.includes(method)) cache.clear();
  return response;
});

function takePrefetched(path) {
  const store = typeof window === 'undefined' ? null : window.__SIVA_PREFETCH__;
  const early = store?.[path];
  if (!early) return null;
  delete store[path]; // used once; later reads go through the cache / API
  return early;
}

/** GET `path` (relative to the API base, e.g. "/public/categories") and return its JSON body. */
export function cachedGet(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.time < TTL_MS) return hit.promise;

  const fromApi = () => apiClient.get(path).then((r) => r.data);
  const early = takePrefetched(path);
  const promise = early ? early.catch(fromApi) : fromApi();
  const entry = { promise, time: Date.now() };
  cache.set(path, entry);
  promise.then((value) => {
    entry.value = value;
  }, () => {});
  // A failed read is not kept, so "Try again" asks the server again.
  promise.catch(() => {
    if (cache.get(path) === entry) cache.delete(path);
  });
  return promise;
}

/** The answer for `path` if it has already arrived (used for the first render), otherwise undefined. */
export function peekCached(path) {
  return cache.get(path)?.value;
}

/** Empties the cache (tests; also done automatically after any change made through the API). */
export function clearPublicCache() {
  cache.clear();
}

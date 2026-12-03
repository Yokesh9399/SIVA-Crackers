// Phase 7 (performance): shared public reads – one request per address, early answers from index.html,
// fallback when an early request fails, and fresh data after any change made through the API.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { get, interceptors } = vi.hoisted(() => {
  const handlers = [];
  return {
    get: vi.fn(),
    interceptors: { handlers, response: { use: (ok) => handlers.push(ok) } },
  };
});
vi.mock('./apiClient.js', () => ({ default: { get, interceptors } }));

const { cachedGet, clearPublicCache, peekCached } = await import('./publicCache.js');
const afterResponse = (method) => interceptors.handlers.forEach((h) => h({ config: { method } }));

beforeEach(() => {
  clearPublicCache();
  get.mockReset();
  delete window.__SIVA_PREFETCH__;
});

describe('cachedGet', () => {
  it('asks the server once when several parts of the page need the same data', async () => {
    get.mockResolvedValue({ data: [{ id: 1, name: 'Sparklers' }] });
    const [a, b, c] = await Promise.all([1, 2, 3].map(() => cachedGet('/public/categories')));
    expect(get).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(c).toEqual([{ id: 1, name: 'Sparklers' }]);
    expect(peekCached('/public/categories')).toBe(a);
  });

  it('uses the request started in index.html, only once', async () => {
    window.__SIVA_PREFETCH__ = { '/public/settings': Promise.resolve({ shopName: 'SIVA Crackers' }) };
    await expect(cachedGet('/public/settings')).resolves.toEqual({ shopName: 'SIVA Crackers' });
    expect(get).not.toHaveBeenCalled();
    expect(window.__SIVA_PREFETCH__['/public/settings']).toBeUndefined();
  });

  it('falls back to the normal API call when the early request failed', async () => {
    const failed = Promise.reject(new Error('HTTP 500'));
    failed.catch(() => {});
    window.__SIVA_PREFETCH__ = { '/public/brands': failed };
    get.mockResolvedValue({ data: [{ id: 2 }] });
    await expect(cachedGet('/public/brands')).resolves.toEqual([{ id: 2 }]);
    expect(get).toHaveBeenCalledWith('/public/brands');
  });

  it('does not keep a failed answer, so "Try again" asks the server again', async () => {
    get.mockRejectedValueOnce(new Error('Unable to reach the server.')).mockResolvedValueOnce({ data: ['ok'] });
    await expect(cachedGet('/public/banners')).rejects.toThrow('Unable to reach the server.');
    await Promise.resolve();
    await expect(cachedGet('/public/banners')).resolves.toEqual(['ok']);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('reads again after any change made through the API (e.g. an admin save)', async () => {
    get.mockResolvedValueOnce({ data: ['old'] }).mockResolvedValueOnce({ data: ['new'] });
    await expect(cachedGet('/public/categories')).resolves.toEqual(['old']);
    afterResponse('get'); // reads do not clear the cache
    await expect(cachedGet('/public/categories')).resolves.toEqual(['old']);
    afterResponse('put');
    expect(peekCached('/public/categories')).toBeUndefined();
    await expect(cachedGet('/public/categories')).resolves.toEqual(['new']);
  });
});

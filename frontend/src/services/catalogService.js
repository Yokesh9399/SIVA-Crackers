import { cachedGet, peekCached } from './publicCache.js';
import { USE_MOCKS } from '../config/env.js';
// Sample data is loaded only in mock mode, so it is left out of the real website build.
const mockApi = () => import('../mocks/mockApi.js');

// Categories and brands share the same simple read-only pattern.

export const categoryService = {
  getAll() {
    if (USE_MOCKS) return mockApi().then((m) => m.getCategories());
    return cachedGet('/public/categories'); // shared by menu, footer and page
  },
  /** Categories if they have already arrived, otherwise undefined (for the first render). */
  peekAll: () => peekCached('/public/categories'),
};

export const brandService = {
  getAll() {
    if (USE_MOCKS) return mockApi().then((m) => m.getBrands());
    return cachedGet('/public/brands');
  },
  peekAll: () => peekCached('/public/brands'),
};

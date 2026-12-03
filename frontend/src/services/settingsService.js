import { cachedGet, peekCached } from './publicCache.js';
import { USE_MOCKS } from '../config/env.js';
// Sample data is loaded only in mock mode, so it is left out of the real website build.
const mockApi = () => import('../mocks/mockApi.js');

// Business information, announcement, disclaimers and hero banners.
// Edited by the owner in the admin app from Phase 5.

export const settingsService = {
  get() {
    if (USE_MOCKS) return mockApi().then((m) => m.getSettings());
    return cachedGet('/public/settings');
  },

  getBanners() {
    if (USE_MOCKS) return mockApi().then((m) => m.getBanners());
    return cachedGet('/public/banners');
  },
  /** Banners if they have already arrived, otherwise undefined (for the first render). */
  peekBanners: () => peekCached('/public/banners'),
};

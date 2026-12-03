import { useEffect } from 'react';
import HeroCarousel from '../components/home/HeroCarousel.jsx';
import QuickTiles from '../components/home/QuickTiles.jsx';
import CategoryGrid from '../components/home/CategoryGrid.jsx';
import ProductRow from '../components/home/ProductRow.jsx';
import BrandStrip from '../components/home/BrandStrip.jsx';
import AboutBlock from '../components/home/AboutBlock.jsx';
import SafetyBlock from '../components/home/SafetyBlock.jsx';
import ContactBlock from '../components/home/ContactBlock.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useSettings } from '../hooks/useSettings.js';
import { productService } from '../services/productService.js';
import { brandService, categoryService } from '../services/catalogService.js';
import { settingsService } from '../services/settingsService.js';

export default function HomePage() {
  const { settings } = useSettings();
  // Structured data uses only details saved in Business Settings – nothing is invented.
  useDocumentTitle('', {
    jsonLd: settings
      ? {
          '@context': 'https://schema.org',
          '@type': 'Store',
          name: settings.shopName || 'SIVA Crackers',
          url: window.location.origin,
          address: {
            '@type': 'PostalAddress',
            ...(settings.addressLine1 && { streetAddress: settings.addressLine1 }),
            ...(settings.area && { addressLocality: [settings.area, settings.city].filter(Boolean).join(', ') }),
            ...(settings.state && { addressRegion: settings.state }),
            ...(settings.pincode && { postalCode: settings.pincode }),
            addressCountry: 'IN',
          },
          ...(settings.phone && { telephone: `+91${settings.phone}` }),
          ...(settings.email && { email: settings.email }),
        }
      : undefined,
  });
  const banners = useAsync(() => settingsService.getBanners(), [], settingsService.peekBanners());
  const categories = useAsync(() => categoryService.getAll(), [], categoryService.peekAll());
  const featured = useAsync(() => productService.getFeatured(8), []);
  const newArrivals = useAsync(() => productService.getNewArrivals(8), []);
  const brands = useAsync(() => brandService.getAll(), [], brandService.peekAll());

  useEffect(() => {
    document.title = 'SIVA Crackers | Crackers shop in Eachanari, Coimbatore';
  }, []);

  return (
    <>
      <HeroCarousel banners={banners.data} loading={banners.loading} />
      <QuickTiles />

      {/* Sections below the first screen are drawn when they come near it (render-later, see index.css). */}
      <div className="render-later [--render-later-size:40rem]">
        <CategoryGrid
          categories={categories.data}
          loading={categories.loading}
          error={categories.error}
          onRetry={categories.retry}
        />
      </div>

      <div className="render-later [--render-later-size:36rem]">
        <ProductRow
          className="bg-white"
          eyebrow="Handpicked"
          title="Featured products"
          subtitle="Popular picks for this festive season."
          actionTo="/products"
          products={featured.data}
          loading={featured.loading}
          error={featured.error}
          onRetry={featured.retry}
        />
      </div>

      <div className="render-later [--render-later-size:36rem]">
        <ProductRow
          eyebrow="Just added"
          title="New arrivals"
          subtitle="The latest additions to our catalogue."
          actionTo="/products?sort=newest"
          products={newArrivals.data}
          loading={newArrivals.loading}
          error={newArrivals.error}
          onRetry={newArrivals.retry}
        />
      </div>

      {settings?.priceDisclaimer && (
        <p className="container-page -mt-8 pb-10 text-xs text-slate-500">
          <span className="text-orange-600">*</span> {settings.priceDisclaimer}
        </p>
      )}

      <div className="render-later [--render-later-size:14rem]">
        <BrandStrip brands={brands.data} loading={brands.loading} />
      </div>
      <div className="render-later">
        <AboutBlock />
      </div>
      <div className="render-later">
        <SafetyBlock />
      </div>
      <div className="render-later">
        <ContactBlock />
      </div>
    </>
  );
}

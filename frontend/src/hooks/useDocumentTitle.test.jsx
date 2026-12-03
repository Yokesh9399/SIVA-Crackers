// Phase 7: page metadata for search engines and link previews.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { useDocumentTitle, DEFAULT_DESCRIPTION } from './useDocumentTitle.js';

function Page({ title, options }) {
  useDocumentTitle(title, options);
  return null;
}

const meta = (sel) => document.head.querySelector(sel);

afterEach(() => document.head.querySelectorAll('[data-page-meta]').forEach((el) => el.remove()));

describe('useDocumentTitle (page metadata)', () => {
  it('updates the description from index.html instead of adding a second one', () => {
    const base = document.createElement('meta');
    base.name = 'description';
    base.content = 'site default';
    document.head.appendChild(base);
    render(<Page title="Safety" options={{ description: 'Safety tips.' }} />);
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(base.content).toBe('Safety tips.');
    base.remove();
  });

  it('never removes the noindex tag that the admin area adds itself', () => {
    const adminRobots = document.createElement('meta');
    adminRobots.name = 'robots';
    adminRobots.content = 'noindex, nofollow';
    document.head.appendChild(adminRobots);
    render(<Page title="Admin login" />);
    expect(adminRobots.isConnected).toBe(true);
    adminRobots.remove();
  });

  it('sets title, description, canonical and Open Graph tags', () => {
    window.history.replaceState({}, '', '/price-list?search=x');
    render(<Page title="Price List" options={{ description: 'Category-wise prices.' }} />);
    expect(document.title).toBe('Price List | SIVA Crackers');
    expect(meta('meta[name="description"]').content).toBe('Category-wise prices.');
    // canonical never carries query strings
    expect(meta('link[rel="canonical"]').href).toBe(`${window.location.origin}/price-list`);
    expect(meta('meta[property="og:title"]').content).toBe('Price List | SIVA Crackers');
    expect(meta('meta[property="og:url"]').content).toBe(`${window.location.origin}/price-list`);
    expect(meta('meta[name="robots"]')).toBeNull();
  });

  it('falls back to the site description and keeps metadata while a page is still loading', () => {
    render(<Page title="About Us" />);
    expect(meta('meta[name="description"]').content).toBe(DEFAULT_DESCRIPTION);
    document.title = 'previous';
    render(<Page title={undefined} />);
    expect(document.title).toBe('previous');
  });

  it('private pages are noindex and have no canonical; the robots tag is removed when leaving', () => {
    const { unmount } = render(<Page title="My Estimate List" options={{ noindex: true }} />);
    expect(meta('meta[name="robots"]').content).toBe('noindex, follow');
    expect(meta('link[rel="canonical"]')).toBeNull();
    unmount();
    expect(meta('meta[name="robots"]')).toBeNull();
  });

  it('adds structured data as JSON-LD and removes it with the page', () => {
    const { unmount } = render(<Page title="" options={{ jsonLd: { '@type': 'Store', name: 'SIVA Crackers' } }} />);
    const ld = meta('script[type="application/ld+json"]');
    expect(JSON.parse(ld.textContent)).toEqual({ '@type': 'Store', name: 'SIVA Crackers' });
    expect(document.title).toBe('SIVA Crackers | Eachanari, Coimbatore');
    unmount();
    expect(meta('script[type="application/ld+json"]')).toBeNull();
  });
});

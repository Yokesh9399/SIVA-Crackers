import { useEffect } from 'react';

export const SITE_NAME = 'SIVA Crackers';
export const DEFAULT_DESCRIPTION =
  'SIVA Crackers, Eachanari, Coimbatore – browse our fireworks catalogue and indicative prices. Purchases are made in person at our shop.';

/** Public address for canonical / social links; set VITE_SITE_URL in production, otherwise the current origin. */
function siteUrl() {
  const configured = (import.meta.env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^\s/]+$/.test(configured) ? configured : window.location.origin;
}

/**
 * Creates or updates a <meta>/<link> tag. An existing tag (e.g. the description in index.html) is reused, so there is
 * never more than one of each; tags are marked data-page-meta.
 */
function setTag(tag, keyAttr, key, valueAttr, value, ownedOnly = false) {
  // ownedOnly: never touch a tag someone else added (the admin's own "noindex, nofollow")
  let el = document.head.querySelector(`${tag}[${keyAttr}="${key}"]${ownedOnly ? '[data-page-meta]' : ''}`);
  if (value == null || value === '') {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement(tag);
    el.setAttribute(keyAttr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('data-page-meta', '');
  el.setAttribute(valueAttr, value);
}

/**
 * Page metadata for search engines and link previews.
 *   useDocumentTitle('Price List', { description: '…' })
 * Options: description, noindex (login/account/estimate/404 pages), image (absolute or site path),
 * jsonLd (structured data object, only with verified facts). Titles are "<title> | SIVA Crackers".
 */
export function useDocumentTitle(title, { description, noindex = false, image, jsonLd } = {}) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    if (title === undefined) return undefined; // still loading: keep the previous metadata
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Eachanari, Coimbatore`;
    const desc = description || DEFAULT_DESCRIPTION;
    const base = siteUrl();
    const url = `${base}${window.location.pathname}`;
    const img = image ? (image.startsWith('http') ? image : `${base}${image}`) : `${base}/favicon.svg`;

    document.title = fullTitle;
    setTag('meta', 'name', 'description', 'content', desc);
    setTag('link', 'rel', 'canonical', 'href', noindex ? null : url);
    setTag('meta', 'name', 'robots', 'content', noindex ? 'noindex, follow' : null, true);
    setTag('meta', 'property', 'og:site_name', 'content', SITE_NAME);
    setTag('meta', 'property', 'og:type', 'content', 'website');
    setTag('meta', 'property', 'og:title', 'content', fullTitle);
    setTag('meta', 'property', 'og:description', 'content', desc);
    setTag('meta', 'property', 'og:url', 'content', url);
    setTag('meta', 'property', 'og:image', 'content', img);
    setTag('meta', 'name', 'twitter:card', 'content', 'summary');

    let script = null;
    if (ld) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-page-meta', '');
      script.textContent = ld;
      document.head.appendChild(script);
    }
    return () => {
      script?.remove();
      if (noindex) document.head.querySelector('meta[name="robots"][data-page-meta]')?.remove();
    };
  }, [title, description, noindex, image, ld]);
}

/** Alias with a clearer name for new code. */
export const usePageMeta = useDocumentTitle;

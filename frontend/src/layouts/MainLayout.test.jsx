// Phase 7 (layout shift): while a page's code downloads, the site header and footer stay on screen and only the
// page area shows a full-height spinner – nothing jumps when the page arrives.
import { lazy } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import MainLayout from './MainLayout.jsx';

vi.mock('../components/layout/AnnouncementBar.jsx', () => ({ default: () => null }));
vi.mock('../components/layout/DemoDataNotice.jsx', () => ({ default: () => null }));
vi.mock('../components/layout/LegalNotice.jsx', () => ({ default: () => null }));
vi.mock('../components/layout/Header.jsx', () => ({ default: () => <header>Site header</header> }));
vi.mock('../components/layout/Footer.jsx', () => ({ default: () => <footer>Site footer</footer> }));

const NeverLoads = lazy(() => new Promise(() => {}));

describe('MainLayout while a page is loading', () => {
  it('keeps header and footer and shows a full-height spinner inside <main>', () => {
    render(
      <MemoryRouter initialEntries={['/slow']}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="slow" element={<NeverLoads />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('banner')).toHaveTextContent('Site header');
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer');
    const loader = screen.getByRole('status', { name: 'Loading' });
    expect(screen.getByRole('main')).toContainElement(loader);
    expect(loader).toHaveClass('min-h-screen'); // footer starts below the fold
  });
});

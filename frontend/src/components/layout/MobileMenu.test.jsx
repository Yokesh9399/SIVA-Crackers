// Phase 7 accessibility: the phone menu takes keyboard focus, keeps it inside and gives it back.
import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MobileMenu from './MobileMenu.jsx';

vi.mock('../../services/catalogService.js', () => ({
  categoryService: { getAll: vi.fn().mockResolvedValue([]), peekAll: () => undefined },
  brandService: { getAll: vi.fn().mockResolvedValue([]), peekAll: () => undefined },
}));

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <MemoryRouter>
      <button type="button" onClick={() => setOpen(true)}>Open menu</button>
      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </MemoryRouter>
  );
}

describe('MobileMenu keyboard behaviour', () => {
  it('moves focus into the menu, keeps Tab inside, closes on Escape and returns focus', async () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open menu' });
    await userEvent.click(opener);
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveFocus();

    // Shift+Tab from the first item wraps to the last item inside the menu, never to the page behind
    const dialog = screen.getByRole('dialog', { name: 'Site menu' });
    await userEvent.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement);
    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement);

    await userEvent.keyboard('{Escape}');
    expect(opener).toHaveFocus();
  });
});

describe('FilterSheet keyboard behaviour', () => {
  it('moves focus into the sheet and returns it to the Filters button on Escape', async () => {
    const { default: FilterSheet } = await import('../catalogue/FilterSheet.jsx');
    function SheetHarness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Filters</button>
          <FilterSheet open={open} onClose={() => setOpen(false)} onClearAll={() => {}} resultCount={4} activeCount={0}>
            <label>Brand <input type="checkbox" /></label>
          </FilterSheet>
        </>
      );
    }
    render(<SheetHarness />);
    const opener = screen.getByRole('button', { name: 'Filters' });
    await userEvent.click(opener);
    expect(screen.getByRole('button', { name: 'Close filters' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('dialog', { name: 'Filter products' })).toContainElement(document.activeElement);
    await userEvent.keyboard('{Escape}');
    expect(opener).toHaveFocus();
  });
});

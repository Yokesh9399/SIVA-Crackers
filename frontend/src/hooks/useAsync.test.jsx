// Phase 7 (performance): data that has already arrived is shown on the first render (no loading flash),
// and the normal behaviour without it is unchanged.
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useAsync } from './useAsync.js';

describe('useAsync', () => {
  it('shows a loading state first when no data is available yet', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.resolve(['a']), []));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual(['a']));
    expect(result.current.loading).toBe(false);
  });

  it('renders data that has already arrived at once, and keeps it when the call returns the same answer', async () => {
    const data = ['already here'];
    const fn = vi.fn(() => Promise.resolve(data));
    const { result } = renderHook(() => useAsync(fn, [], data));
    expect(result.current).toMatchObject({ loading: false, data });
    await act(async () => {});
    expect(fn).toHaveBeenCalledTimes(1);
    expect(result.current.data).toBe(data);
  });

  it('updates the page when the call returns something newer', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.resolve(['fresh']), [], ['early']));
    expect(result.current.data).toEqual(['early']);
    await waitFor(() => expect(result.current.data).toEqual(['fresh']));
  });
});

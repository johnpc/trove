import { describe, it, expect } from 'vitest';
import { loadStatus } from './load';

describe('loadStatus', () => {
  it('ranks loading > error > empty > ready', () => {
    expect(loadStatus({ isLoading: true, isError: true, isEmpty: true })).toBe('loading');
    expect(loadStatus({ isLoading: false, isError: true, isEmpty: true })).toBe('error');
    expect(loadStatus({ isLoading: false, isError: false, isEmpty: true })).toBe('empty');
    expect(loadStatus({ isLoading: false, isError: false, isEmpty: false })).toBe('ready');
  });
});

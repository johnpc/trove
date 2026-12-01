import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SelectBar } from './SelectBar';
import type { Selection } from './useSelection';

const selection = (over: Partial<Selection> = {}): Selection =>
  ({
    active: true,
    count: 0,
    title: 'Select messages',
    has: () => false,
    allChosen: false,
    edit: vi.fn(),
    done: vi.fn(),
    toggle: vi.fn(),
    all: vi.fn(),
    archive: vi.fn(),
    keep: vi.fn(),
    unread: vi.fn(),
    ...over,
  }) as Selection;

describe('SelectBar', () => {
  it('offers nothing until a row is picked', () => {
    render(<SelectBar selection={selection()} />);
    // Ionic reflects `disabled` as the attribute on the custom element in jsdom.
    // Ionic's `disabled` is a property on the custom element; the aria state
    // is what a screen reader hears, so that is what is asserted.
    for (const id of ['select-keep', 'select-unread', 'select-archive'])
      expect(screen.getByTestId(id)).toHaveAttribute('aria-disabled', 'true');
  });

  it('each verb acts on what is picked', () => {
    const keep = vi.fn();
    const unread = vi.fn();
    const archive = vi.fn();
    render(<SelectBar selection={selection({ count: 2, keep, unread, archive })} />);
    fireEvent.click(screen.getByTestId('select-keep'));
    fireEvent.click(screen.getByTestId('select-unread'));
    fireEvent.click(screen.getByTestId('select-archive'));
    expect([keep, unread, archive].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
  });
});

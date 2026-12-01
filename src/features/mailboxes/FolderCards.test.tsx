import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { SidebarItem } from '../shell/sidebarItems';
import { FolderCards } from './FolderCards';

const box: SidebarItem = {
  kind: 'mailbox',
  label: 'Personal',
  to: '/inbox?mailbox=mb1',
  testId: 'side-mailbox-mb1',
  active: false,
};
const folder = (name: string): SidebarItem => ({
  kind: 'folder',
  label: name,
  to: `/folder/mb1/${name}`,
  testId: `side-folder-mb1-${name}`,
  active: false,
});
const mount = (collapsed: boolean, onToggle = vi.fn()) => {
  render(
    <MemoryRouter>
      <FolderCards
        box={box}
        folders={[folder('Receipts'), folder('Travel')]}
        collapsed={collapsed}
        onToggle={onToggle}
      />
    </MemoryRouter>,
  );
  return onToggle;
};

describe('FolderCards', () => {
  it('mounts nothing for a mailbox with no folders', () => {
    render(
      <MemoryRouter>
        <FolderCards box={box} folders={[]} collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId('mailboxes-fold-mb1')).toBeNull();
  });

  it('lists the folders open, and the header folds them away', () => {
    const onToggle = mount(false);
    expect(screen.getByTestId('mailboxes-folders-mb1')).toBeInTheDocument();
    const fold = screen.getByTestId('mailboxes-fold-mb1');
    expect(fold).toHaveAttribute('aria-expanded', 'true');
    expect(fold).toHaveTextContent('Personal');
    fireEvent.click(fold);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('folded, it hides the rows and says how many are behind it', () => {
    mount(true);
    expect(screen.queryByTestId('mailboxes-folders-mb1')).toBeNull();
    const fold = screen.getByTestId('mailboxes-fold-mb1');
    expect(fold).toHaveAttribute('aria-expanded', 'false');
    expect(fold).toHaveTextContent('2 folders');
  });

  it('says "1 folder" for a single one', () => {
    render(
      <MemoryRouter>
        <FolderCards box={box} folders={[folder('Receipts')]} collapsed onToggle={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('mailboxes-fold-mb1')).toHaveTextContent('1 folder');
  });
});

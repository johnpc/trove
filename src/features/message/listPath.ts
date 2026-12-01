/** The list a message belongs to: the Archive, its folder, or the inbox. */
export const listPathFor = (
  m: { archivedAt?: string | null; folder?: string | null; mailboxId: string } | null,
): string => {
  if (m?.archivedAt) return '/archive';
  if (m?.folder) return `/folder/${m.mailboxId}/${encodeURIComponent(m.folder)}`;
  return '/inbox';
};

/** What that list is called at the top of the back button. */
export const listNameFor = (m: { archivedAt?: string | null; folder?: string | null } | null) =>
  m?.archivedAt ? 'Archive' : m?.folder ? 'Folder' : 'All Inboxes';

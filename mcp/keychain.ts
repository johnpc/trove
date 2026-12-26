import { spawnSync } from 'node:child_process';

/** One macOS Keychain generic password, or null when there is none (or this
 * is not a Mac). The value never touches a log. */
export function keychainRead(account: string, service: string): string | null {
  if (process.platform !== 'darwin') return null;
  const r = spawnSync('security', ['find-generic-password', '-a', account, '-s', service, '-w'], {
    encoding: 'utf8',
  });
  return r.status === 0 ? r.stdout.trim() || null : null;
}

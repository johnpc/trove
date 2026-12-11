import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The attach button is a file input, and iOS's picker for it offers "Take
 * Photo or Video": without these strings iOS kills the app the moment the
 * camera opens (App Review rejected 1.0 for exactly that, Dec 2026). */
describe('iOS Info.plist', () => {
  const plist = readFileSync('ios/App/App/Info.plist', 'utf8');
  it.each([
    'NSCameraUsageDescription',
    'NSMicrophoneUsageDescription',
    'NSPhotoLibraryUsageDescription',
  ])('says why it asks: %s', (key) => {
    const m = plist.match(new RegExp(`<key>${key}</key>\\s*<string>([^<]+)</string>`));
    expect(m?.[1].length).toBeGreaterThan(20);
  });
});

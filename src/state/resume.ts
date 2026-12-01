import { recallScreen } from './lastScreen';

let resumed = false;

/** Where a launch should land instead of the root: the remembered list screen,
 * once per page load. Later visits to "/" in the same load stay on the root —
 * otherwise Back would bounce forward. */
export function resumeTarget(authenticated: boolean, pathname: string): string | null {
  if (!authenticated || pathname !== '/' || resumed) return null;
  resumed = true;
  return recallScreen();
}

/** Tests only: a fresh launch. */
export function resetResume(): void {
  resumed = false;
}

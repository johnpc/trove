/** Who an outgoing message actually goes to. */
import { recipientsOf } from './send';
import type { SendArgs } from './runSend';

/** Each address once (a Cc repeated, or in To as well, would be delivered twice). */
const dedupe = <T extends { address: string }>(list: T[]) =>
  list.filter((a, i) => list.findIndex((b) => b.address === a.address) === i);

/** Who the message actually goes to: each address once, and nobody on two
 * lines — a person in To is not Cc'd, and nobody already named is blind-copied. */
export function audienceOf(args: Pick<SendArgs, 'to' | 'cc' | 'bcc'>) {
  const to = dedupe(recipientsOf(args.to));
  const fresh = (seen: { address: string }[], line: string | null | undefined) =>
    dedupe(recipientsOf(line ?? '', true)).filter(
      (c) => !seen.some((s) => s.address === c.address),
    );
  const cc = fresh(to, args.cc);
  return { to, cc, bcc: fresh([...to, ...cc], args.bcc) };
}

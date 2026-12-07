import { describe, expect, it } from 'vitest';
import { dropEchoedSubject, isEcho } from './subjectEcho';

describe('subject echoes', () => {
  it('a preview that is only the subject (or nearly) is an echo', () => {
    expect(isEcho('Delivered 1 item: Appliances', 'Delivered 1 item: Appliances')).toBe(true);
    expect(isEcho('delivered: 1 item, appliances!', 'Delivered 1 item: Appliances')).toBe(true);
    expect(isEcho('Your package was left at the front door.', 'Delivered 1 item')).toBe(false);
    expect(isEcho('anything', undefined)).toBe(false);
    // It carries what the subject only names: not an echo.
    expect(isEcho('FAFSA PIN NUMBER : 2191', 'FAFSA PIN')).toBe(false);
  });

  it('drops an opening sentence that echoes the subject, when more follows', () => {
    const cslc = 'Loyalty Day at CSLC is this Wednesday! Wednesday, Dec. 9th 9am-5pm. Join us.';
    expect(dropEchoedSubject(cslc, 'Loyalty Day at CSLC is this Wed., Dec. 9th! 😍')).toBe(
      'Wednesday, Dec. 9th 9am-5pm. Join us.',
    );
    const own = 'Hi John, thanks for your order. It ships Monday.';
    expect(dropEchoedSubject(own, 'Your order has shipped')).toBe(own);
    expect(dropEchoedSubject('Loyalty Day at CSLC!', 'Loyalty Day at CSLC')).toBe(
      'Loyalty Day at CSLC!',
    );
  });
});

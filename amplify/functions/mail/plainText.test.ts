import { describe, expect, it } from 'vitest';
import { isPlaceholderText } from './placeholder';
import { decodeEntities, htmlToText, plainBody, shownSnippet } from './plainText';

describe('decodeEntities', () => {
  it('decodes named, decimal and hex entities and keeps ones it does not know', () => {
    expect(decodeEntities('I&#39;m &amp; you&rsquo;re &#x2014; &quot;ok&quot;')).toBe(
      'I\'m & you’re — "ok"',
    );
    expect(decodeEntities('&APOS;&Hellip;')).toBe("'…");
    expect(decodeEntities('&bogus; &#0; &#x110000;')).toBe('&bogus; &#0; &#x110000;');
  });

  it('drops the zero-width padding senders put in preheaders', () => {
    expect(decodeEntities('Hi&zwnj;&#8203;͏ there﻿')).toBe('Hi there');
  });
});

describe('htmlToText', () => {
  it('decodes after stripping tags, so an escaped tag stays text', () => {
    expect(htmlToText('<p>a &lt;b&gt; c&#160;d</p><p>e</p>')).toBe('a <b> c d\ne');
  });
});

describe('htmlToText comments', () => {
  it('drops comments, so template leftovers and Outlook-only blocks never read as text', () => {
    expect(
      htmlToText(
        '<p>Hi</p><!-- ##varLangText1## | ##varLangText2## --><!--[if mso]><p>x</p><![endif]--><p>There</p>',
      ),
    ).toBe('Hi\nThere');
  });
});

describe('plainBody', () => {
  const html = '<p>Your bill is ready</p>';

  it('uses the plain part when it is real text', () => {
    expect(plainBody('  Hello  ', html)).toBe('Hello');
  });

  it('reads the HTML when the plain part is a template bug or an enable-HTML stub', () => {
    expect(plainBody('undefined', html)).toBe('Your bill is ready');
    expect(plainBody('Please enable HTML in your email settings to view this.', html)).toBe(
      'Your bill is ready',
    );
    expect(plainBody(null, html)).toBe('Your bill is ready');
  });

  it('never keeps a placeholder, but keeps a stub when there is nothing better', () => {
    expect(plainBody('undefined', null)).toBe('');
    expect(plainBody('View the HTML version online.', '<p></p>')).toBe(
      'View the HTML version online.',
    );
    expect(plainBody(undefined, undefined)).toBe('');
  });

  it('decodes filler a sender escaped into the plain part (Dyson)', () => {
    const filler = '&zwnj; &#847; &#8199; '.repeat(300);
    expect(plainBody(`Dyson ${filler} Your V15 is ready`, '<p>x</p>')).toMatch(
      /^Dyson\s+Your V15 is ready$/,
    );
  });

  it('drops MIME headers a sender pasted into the plain part (USPS Informed Delivery)', () => {
    const usps =
      'Content-Type: text/plain; charset=UTF-8\nContent-Transfer-Encoding: 7bit\n\nInformed Delivery(TM)';
    expect(plainBody(usps, null)).toBe('Informed Delivery(TM)');
    expect(plainBody('Content-Type is how MIME names a part.', null)).toBe(
      'Content-Type is how MIME names a part.',
    );
  });

  it('reads the HTML when the plain part is only a link (DTE, Toast)', () => {
    expect(
      plainBody('[http://url3778.notify.dteenergy.com/wf/open?upn=u001.2Uy]', '<p>Your bill</p>'),
    ).toBe('Your bill');
    expect(plainBody('https://order.toasttab.com/rejoin?pg=f3', '<p>Your order</p>')).toBe(
      'Your order',
    );
    expect(isPlaceholderText('Read it here: https://x.y/z — lots of words follow')).toBe(false);
  });

  it('reads a "plain" part that is really HTML source as HTML (Robinhood)', () => {
    const source =
      '<!doctype html><html><body><p>Your crypto statement is ready.</p></body></html>';
    expect(plainBody(source, null)).toBe('Your crypto statement is ready.');
    expect(plainBody(source, '<p>From the HTML part.</p>')).toBe('From the HTML part.');
    const links = Array.from({ length: 30 }, (_, i) => `Item ${i} <https://x.io/${i}>`).join('\n');
    expect(plainBody(links, '<p>html</p>')).toBe(links);
  });

  it('keeps a long message that only mentions HTML', () => {
    const long = `${'We moved our newsletter. '.repeat(20)}View it in HTML any time.`;
    expect(isPlaceholderText(long)).toBe(false);
    expect(plainBody(long, html)).toBe(long.trim());
  });
});

describe('shownSnippet', () => {
  it('repairs previews stored before the decode fix', () => {
    expect(shownSnippet('Hi John, I&#39;m the account manager')).toBe(
      "Hi John, I'm the account manager",
    );
    expect(shownSnippet('undefined')).toBe('');
    expect(shownSnippet(' Null ')).toBe('');
    expect(
      shownSnippet(
        'Content-Type: text/plain; charset=UTF-8 Content-Transfer-Encoding: 7bit Informed Delivery(TM)',
      ),
    ).toBe('Informed Delivery(TM)');
    expect(shownSnippet('##varLangText1## | ##varLangText2## Hi, your package')).toBe(
      'Hi, your package',
    );
    expect(shownSnippet('TikTok Logo Dear customer')).toBe('Dear customer');
    expect(shownSnippet('<!doctype html><html xmlns="http://www.w3.org/1999/xhtml"')).toBe('');
    expect(shownSnippet('Delivered 1 item: Appliances', 'Delivered 1 item: Appliances')).toBe('');
    expect(
      shownSnippet(
        'View image: Caption: **In partnership with ** View image: Follow image link: Caption: **Morning, Ann Arbor!',
      ),
    ).toBe('In partnership with Morning, Ann Arbor!');
    expect(shownSnippet('TOGETHER WITH ---------- Morning, Ann Arbor! ====== Hi')).toBe(
      'TOGETHER WITH Morning, Ann Arbor! Hi',
    );
  });
});

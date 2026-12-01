import { describe, expect, it } from 'vitest';
import { cleanStyle, imagesBlockedLabel, sanitizeHtml } from './mailHtml';

describe('sanitizeHtml', () => {
  it('drops scripts, inline handlers and styling', () => {
    const { html } = sanitizeHtml(
      '<p onclick="steal()" style="position:fixed">hi</p><script>alert(1)</script>' +
        '<style>body{display:none}</style>',
      true,
    );
    expect(html).toContain('hi');
    expect(html).not.toContain('script');
    expect(html).not.toContain('onclick');
    expect(html).not.toContain('position:fixed');
  });

  it('keeps structure: lists, tables, headings, quotes', () => {
    const { html } = sanitizeHtml(
      '<h2>Week</h2><ul><li>one</li></ul><blockquote>q</blockquote>',
      true,
    );
    expect(html).toContain('<h2>Week</h2>');
    expect(html).toContain('<li>one</li>');
    expect(html).toContain('<blockquote>q</blockquote>');
  });

  it('sends every link to a new tab it cannot reach back from', () => {
    const { html } = sanitizeHtml('<a href="https://x.test/sale" target="_self">Shop</a>', true);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('holds remote images back and counts them', () => {
    const raw = '<img src="https://x.test/a.png" alt="Banner"><img src="cid:inline">';
    const { html, blocked } = sanitizeHtml(raw, false);
    expect(blocked).toBe(1);
    expect(html).not.toContain('https://x.test/a.png');
    expect(html).toContain('Banner');
  });

  it('loads them once the reader asks', () => {
    const raw = '<img src="https://x.test/a.png">';
    const { html, blocked } = sanitizeHtml(raw, true);
    expect(blocked).toBe(0);
    expect(html).toContain('https://x.test/a.png');
  });

  it('names an unlabelled hidden image so the gap reads', () => {
    const { html } = sanitizeHtml('<img src="https://x.test/a.png">', false);
    expect(html).toContain('aria-label="Image (hidden)"');
  });
});

describe('sanitizeHtml · privacy edges', () => {
  it('holds back protocol-relative images and anything that is not inline data', () => {
    const raw = '<img src="//tracker.test/p.gif"><img src="data:image/gif;base64,R0lGOD">';
    const { html, blocked } = sanitizeHtml(raw, false);
    expect(blocked).toBe(1);
    expect(html).not.toContain('tracker.test');
    expect(html).toContain('data:image/gif');
  });

  it('drops media that would fetch on render, and cid: images that can never load', () => {
    const raw =
      '<audio src="https://t.test/a.mp3" autoplay></audio><video src="https://t.test/v.mp4"></video>' +
      '<img src="cid:logo"><p>text</p>';
    const { html, blocked } = sanitizeHtml(raw, false);
    expect(html).not.toContain('audio');
    expect(html).not.toContain('video');
    expect(html).not.toContain('cid:');
    expect(blocked).toBe(0);
    expect(html).toContain('<p>text</p>');
  });

  it('keeps the sender layout (colours, widths, hidden preheaders) but no tab stops', () => {
    const { html } = sanitizeHtml(
      '<table bgcolor="#fff" width="480"><tr><td style="display:none;color:#fff">pre</td>' +
        '<td><font color="#000" size="7" tabindex="1">hi</font></td></tr></table>',
      true,
    );
    expect(html).toContain('bgcolor="#fff"');
    expect(html).toContain('width="480"');
    expect(html).toContain('color="#000"');
    expect(html).toContain('display: none');
    expect(html).not.toContain('tabindex');
  });

  it('filters inline CSS to layout, type and colour; nothing that escapes or fetches', () => {
    expect(cleanStyle('position:fixed; top:0; color: red; z-index: 9')).toBe('color: red');
    expect(cleanStyle("background: url('x.png'); padding: 4px")).toBe('padding: 4px');
    expect(cleanStyle('width:expression(alert(1)); font-size: 12px')).toBe('font-size: 12px');
    expect(cleanStyle('margin: 0 !important; display: none !important')).toBe(
      'margin: 0 !important; display: none !important',
    );
    const { html } = sanitizeHtml('<p style="position:fixed;color:red">x</p>', true);
    expect(html).toBe('<p style="color: red">x</p>');
    const bare = sanitizeHtml('<p style="position:fixed">x</p>', true);
    expect(bare.html).toBe('<p>x</p>');
  });

  it('turns relative and fragment links into plain text', () => {
    const { html } = sanitizeHtml(
      '<a href="/x">rel</a><a href="#top">frag</a><a href="mailto:a@b.co">m</a>',
      true,
    );
    expect(html).not.toContain('href="/x"');
    expect(html).not.toContain('href="#top"');
    expect(html).toContain('href="mailto:a@b.co"');
  });

  it('a sender cannot hide their mail from assistive tech or dress text as a control', () => {
    const { html } = sanitizeHtml(
      '<div aria-hidden="true" role="button" aria-live="assertive">hello</div>',
      true,
    );
    expect(html).not.toContain('aria-hidden');
    expect(html).not.toContain('role=');
    expect(html).not.toContain('aria-live');
    expect(html).toContain('hello');
  });

  it('a held image is a labelled chip, not a broken picture', () => {
    const { html } = sanitizeHtml('<img src="https://x.test/a.png" alt="Banner">', false);
    expect(html).toContain('class="mail__held"');
    expect(html).toContain('aria-label="Banner (hidden)"');
    expect(html).not.toContain('<img');
  });
});

describe('imagesBlockedLabel', () => {
  it('counts in words', () => {
    expect(imagesBlockedLabel(1)).toBe('1 image hidden');
    expect(imagesBlockedLabel(3)).toBe('3 images hidden');
  });
});

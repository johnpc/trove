import { describe, expect, it } from 'vitest';
import { cleanStyle, sanitizeHtml } from './mailHtml';

describe('sanitizeHtml', () => {
  it('drops scripts, inline handlers and styling', () => {
    const html = sanitizeHtml(
      '<p onclick="steal()" style="position:fixed">hi</p><script>alert(1)</script>' +
        '<style>body{display:none}</style>',
    );
    expect(html).toContain('hi');
    expect(html).not.toContain('script');
    expect(html).not.toContain('onclick');
    expect(html).not.toContain('position:fixed');
  });

  it('keeps structure: lists, tables, headings, quotes', () => {
    const html = sanitizeHtml('<h2>Week</h2><ul><li>one</li></ul><blockquote>q</blockquote>');
    expect(html).toContain('<h2>Week</h2>');
    expect(html).toContain('<li>one</li>');
    expect(html).toContain('<blockquote>q</blockquote>');
  });

  it('sends every link to a new tab it cannot reach back from', () => {
    const html = sanitizeHtml('<a href="https://x.test/sale" target="_self">Shop</a>');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});

describe('sanitizeHtml · privacy edges', () => {
  it('keeps the images the sender sent, remote and inline alike', () => {
    const raw =
      '<img src="https://x.test/a.png" alt="Banner"><img src="data:image/gif;base64,R0lGOD">';
    const html = sanitizeHtml(raw);
    expect(html).toContain('src="https://x.test/a.png"');
    expect(html).toContain('data:image/gif');
  });

  it('drops media that would fetch on render, and cid: images that can never load', () => {
    const raw =
      '<audio src="https://t.test/a.mp3" autoplay></audio><video src="https://t.test/v.mp4"></video>' +
      '<img src="cid:logo"><p>text</p>';
    const html = sanitizeHtml(raw);
    expect(html).not.toContain('audio');
    expect(html).not.toContain('video');
    expect(html).not.toContain('cid:');
    expect(html).toContain('<p>text</p>');
  });

  it('keeps the sender layout (colours, widths, hidden preheaders) but no tab stops', () => {
    const html = sanitizeHtml(
      '<table bgcolor="#fff" width="480"><tr><td style="display:none;color:#fff">pre</td>' +
        '<td><font color="#000" size="7" tabindex="1">hi</font></td></tr></table>',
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
    const html = sanitizeHtml('<p style="position:fixed;color:red">x</p>');
    expect(html).toBe('<p style="color: red">x</p>');
    const bare = sanitizeHtml('<p style="position:fixed">x</p>');
    expect(bare).toBe('<p>x</p>');
  });

  it('turns relative and fragment links into plain text', () => {
    const html = sanitizeHtml(
      '<a href="/x">rel</a><a href="#top">frag</a><a href="mailto:a@b.co">m</a>',
    );
    expect(html).not.toContain('href="/x"');
    expect(html).not.toContain('href="#top"');
    expect(html).toContain('href="mailto:a@b.co"');
  });

  it('a sender cannot hide their mail from assistive tech or dress text as a control', () => {
    const html = sanitizeHtml(
      '<div aria-hidden="true" role="button" aria-live="assertive">hello</div>',
    );
    expect(html).not.toContain('aria-hidden');
    expect(html).not.toContain('role=');
    expect(html).not.toContain('aria-live');
    expect(html).toContain('hello');
  });
});

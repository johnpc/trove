import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HtmlBody } from './HtmlBody';

const RAW =
  '<p>Sale <strong>today</strong></p><img src="https://x.test/banner.png" alt="Banner">' +
  '<script>alert(1)</script>';

describe('HtmlBody', () => {
  it('renders the sender formatting without their script', () => {
    render(<HtmlBody html={RAW} />);
    expect(screen.getByTestId('message-body')).toHaveTextContent('Sale today');
    expect(screen.getByTestId('message-body').innerHTML).not.toContain('script');
  });

  it('loads the images as sent, no tap needed', () => {
    render(<HtmlBody html={RAW} />);
    expect(screen.getByAltText('Banner')).toHaveAttribute('src', 'https://x.test/banner.png');
  });
});

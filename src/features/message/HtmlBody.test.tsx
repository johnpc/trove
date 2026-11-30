import { fireEvent, render, screen } from '@testing-library/react';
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

  it('holds remote images back until asked, then loads them', () => {
    render(<HtmlBody html={RAW} />);
    expect(screen.getByTestId('message-images-blocked')).toHaveTextContent('1 image hidden');
    expect(screen.getByAltText('Banner')).not.toHaveAttribute('src');
    fireEvent.click(screen.getByTestId('message-show-images'));
    expect(screen.getByAltText('Banner')).toHaveAttribute('src', 'https://x.test/banner.png');
    expect(screen.queryByTestId('message-images-blocked')).not.toBeInTheDocument();
  });

  it('says nothing about images when the mail has none', () => {
    render(<HtmlBody html="<p>plain</p>" />);
    expect(screen.queryByTestId('message-images-blocked')).not.toBeInTheDocument();
  });
});

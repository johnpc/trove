import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ZoomPane } from './ZoomPane';

describe('ZoomPane', () => {
  it('shows the body at fit, and a double-tap zooms to natural size and back', () => {
    render(
      <ZoomPane>
        <p>hello</p>
      </ZoomPane>,
    );
    const pane = screen.getByTestId('message-zoom');
    expect(pane).toHaveTextContent('hello');
    // jsdom lays nothing out, so everything fits: scale 1, no transform.
    expect(pane).toHaveAttribute('data-scale', '1.00');
    fireEvent.doubleClick(pane);
    expect(pane).toHaveAttribute('data-scale', '2.00');
    fireEvent.doubleClick(pane);
    expect(pane).toHaveAttribute('data-scale', '1.00');
  });

  it('pans only once zoomed past fit', () => {
    render(
      <ZoomPane>
        <p>hello</p>
      </ZoomPane>,
    );
    const pane = screen.getByTestId('message-zoom');
    expect(pane).not.toHaveClass('mail__zoom--panning');
    fireEvent.doubleClick(pane);
    expect(pane).toHaveClass('mail__zoom--panning');
    fireEvent.doubleClick(pane);
    expect(pane).not.toHaveClass('mail__zoom--panning');
  });
});

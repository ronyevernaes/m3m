import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SidePanel } from './SidePanel';
import { Dialog } from '../ui/Dialog';
import { useUiStore } from '../../store/ui';
import { PEEK_CLOSE_DELAY, PEEK_OPEN_DELAY } from '../../hooks/useHoverPeek';

function renderPanel(extra?: React.ReactNode) {
  return render(
    <>
      <SidePanel side="left" label="notes panel" width={256} onResize={() => {}}>
        <input aria-label="inside" />
        {extra}
      </SidePanel>
      <p>outside</p>
    </>,
  );
}

const panel = () => screen.getByTestId('left-panel');
const strip = () => screen.getByRole('button', { name: 'Show notes panel' });
const isOpen = () => !panel().classList.contains('invisible');
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  useUiStore.setState({ pinnedPanels: { left: false, right: true }, openPanel: null });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SidePanel', () => {
  it('stays in the layout without a strip when pinned', () => {
    useUiStore.setState({ pinnedPanels: { left: true, right: true } });
    renderPanel();

    expect(isOpen()).toBe(true);
    expect(screen.queryByRole('button', { name: 'Show notes panel' })).not.toBeInTheDocument();
  });

  it('peeks on hover and closes after the pointer leaves', () => {
    renderPanel();
    expect(isOpen()).toBe(false);

    fireEvent.pointerEnter(strip());
    wait(PEEK_OPEN_DELAY);
    expect(isOpen()).toBe(true);

    fireEvent.pointerLeave(strip());
    wait(PEEK_CLOSE_DELAY);
    expect(isOpen()).toBe(false);
  });

  it('stays open after a click inside a peek', () => {
    renderPanel();
    fireEvent.pointerEnter(strip());
    wait(PEEK_OPEN_DELAY);

    fireEvent.pointerDown(screen.getByLabelText('inside'));
    fireEvent.pointerLeave(strip());
    wait(PEEK_CLOSE_DELAY);

    expect(isOpen()).toBe(true);
  });

  it('closes on an outside click', () => {
    renderPanel();
    fireEvent.click(strip());

    fireEvent.mouseDown(screen.getByText('outside'));

    expect(isOpen()).toBe(false);
  });

  it('closes on Escape, but not while an input inside it has the key', () => {
    renderPanel();
    fireEvent.click(strip());

    fireEvent.keyDown(screen.getByLabelText('inside'), { key: 'Escape' });
    expect(isOpen()).toBe(true);

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(isOpen()).toBe(false);
  });

  it('stays open under a dialog', () => {
    renderPanel(<Dialog title="Move" onClose={() => {}}>body</Dialog>);
    fireEvent.click(strip());

    fireEvent.mouseDown(screen.getByRole('dialog'));
    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(isOpen()).toBe(true);
  });

  it('keeps its children mounted while pinning and unpinning', () => {
    renderPanel();
    const input = screen.getByLabelText('inside');

    act(() => useUiStore.getState().setPanelPinned('left', true));
    act(() => useUiStore.getState().setPanelPinned('left', false));

    expect(screen.getByLabelText('inside')).toBe(input);
  });
});

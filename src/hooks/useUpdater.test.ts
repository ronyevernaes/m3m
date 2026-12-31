import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useUpdater } from './useUpdater';

const calls: string[] = [];
const flush = vi.fn();
const update = {
  available: true,
  download: vi.fn(async () => void calls.push('download')),
  install: vi.fn(async () => void calls.push('install')),
};

vi.mock('@tauri-apps/plugin-updater', () => ({ check: vi.fn(async () => update) }));
vi.mock('@tauri-apps/plugin-process', () => ({
  relaunch: vi.fn(async () => void calls.push('relaunch')),
}));
vi.mock('./useFlushTabs', () => ({ useFlushTabs: () => flush }));

async function install() {
  const { result } = renderHook(() => useUpdater());
  await act(() => vi.advanceTimersByTimeAsync(3000));
  await act(() => result.current.install());
  return result;
}

beforeEach(() => {
  vi.useFakeTimers();
  calls.length = 0;
  flush.mockReset().mockImplementation(async () => void calls.push('save'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useUpdater', () => {
  it('saves open notes before installing and relaunching', async () => {
    await install();

    expect(calls).toEqual(['download', 'save', 'install', 'relaunch']);
  });

  it('does not install when a note cannot be saved', async () => {
    flush.mockRejectedValue(new Error('disk full'));

    const result = await install();

    expect(calls).toEqual(['download']);
    expect(result.current.isInstalling).toBe(false);
  });
});

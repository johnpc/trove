import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { showToast } from '../shell/toastBus';
import { useAttachFiles } from './useAttachFiles';

const uploadData = vi.hoisted(() => vi.fn());
const removeFile = vi.hoisted(() => vi.fn());
vi.mock('aws-amplify/storage', () => ({
  uploadData: (args: { path: string }) => uploadData(args),
  remove: (args: { path: string }) => removeFile(args),
}));
vi.mock('../shell/toastBus', () => ({ showToast: vi.fn() }));

const file = (name: string, size = 4) => new File(['x'.repeat(size)], name, { type: 'text/plain' });

describe('useAttachFiles', () => {
  afterEach(() => vi.clearAllMocks());

  it('uploads each pick to the draft’s folder and names it in the draft', async () => {
    uploadData.mockReturnValue({ result: Promise.resolve() });
    const onChange = vi.fn();
    const { result } = renderHook(() => useAttachFiles('d1', '', onChange));
    await act(() => result.current.add([file('a.txt'), file('b.txt')]));
    expect(uploadData.mock.calls.map(([a]) => a.path)).toEqual([
      expect.stringMatching(/^outgoing\/\{entity_id\}\/d1\/\d+-a\.txt$/),
      expect.stringMatching(/^outgoing\/\{entity_id\}\/d1\/\d+-b\.txt$/),
    ]);
    const named = JSON.parse(onChange.mock.calls[0][0]) as { name: string; size: number }[];
    expect(named.map((f) => f.name)).toEqual(['a.txt', 'b.txt']);
    expect(named[0].size).toBe(4);
  });

  it('says which file failed and keeps the others', async () => {
    uploadData
      .mockReturnValueOnce({ result: Promise.reject(new Error('too big')) })
      .mockReturnValueOnce({ result: Promise.resolve() });
    const onChange = vi.fn();
    const { result } = renderHook(() => useAttachFiles('d1', '', onChange));
    await act(() => result.current.add([file('bad.txt'), file('good.txt')]));
    expect(showToast).toHaveBeenCalledWith("Couldn't attach bad.txt: too big");
    const named = JSON.parse(onChange.mock.calls[0][0]) as { name: string }[];
    expect(named.map((f) => f.name)).toEqual(['good.txt']);
  });

  it('removing one takes its object with it', async () => {
    const value = JSON.stringify([
      { key: 'outgoing/i/d1/1-a.txt', name: 'a.txt', mime: 'text/plain', size: 1 },
      { key: 'outgoing/i/d1/2-b.txt', name: 'b.txt', mime: 'text/plain', size: 1 },
    ]);
    removeFile.mockResolvedValue(undefined);
    const onChange = vi.fn();
    const { result } = renderHook(() => useAttachFiles('d1', value, onChange));
    expect(result.current.files).toHaveLength(2);
    await act(() => result.current.drop('outgoing/i/d1/1-a.txt'));
    expect(JSON.parse(onChange.mock.calls[0][0] as string)).toHaveLength(1);
    expect(removeFile).toHaveBeenCalledWith({ path: 'outgoing/i/d1/1-a.txt' });
  });
});

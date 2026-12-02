import { beforeEach, describe, expect, it, vi } from 'vitest';

const model = vi.hoisted(() => ({
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models: { PushDevice: model } },
}));
import { forgetDevice, saveDevice } from './deviceApi';

const prefs = { notify: 'KEEPS' as const, badge: 'ALL' as const };

describe('deviceApi', () => {
  beforeEach(() => {
    for (const f of Object.values(model)) f.mockReset();
    model.create.mockResolvedValue({ data: {} });
    model.update.mockResolvedValue({ data: {} });
    model.delete.mockResolvedValue({ data: {} });
  });

  it('a first registration creates the row, keyed by the token', async () => {
    model.get.mockResolvedValue({ data: null });
    await saveDevice('tok', prefs);
    expect(model.create).toHaveBeenCalledWith({
      id: 'tok',
      token: 'tok',
      platform: 'IOS',
      ...prefs,
    });
  });

  it('registering again updates the same row, never a second one', async () => {
    model.get.mockResolvedValue({ data: { id: 'tok' } });
    await saveDevice('tok', prefs);
    expect(model.update).toHaveBeenCalledWith({ id: 'tok', ...prefs });
    expect(model.create).not.toHaveBeenCalled();
  });

  it('surfaces a refused write, and forgets a device by its token', async () => {
    model.get.mockResolvedValue({ data: null, errors: [{ message: 'Unauthorized' }] });
    await expect(saveDevice('tok', prefs)).rejects.toThrow('Unauthorized');
    await forgetDevice('tok');
    expect(model.delete).toHaveBeenCalledWith({ id: 'tok' });
  });
});

import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { INBOX_KEY } from '../inbox/inboxApi';

const models = vi.hoisted(() => ({
  Message: { get: vi.fn() },
  MessageBody: { get: vi.fn().mockResolvedValue({ data: null }) },
}));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { AT_PROVIDER, packHtml } from '../../../amplify/functions/mail/storedHtml';
import { getMessage, useMessage } from './messageApi';

describe('messageApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    models.MessageBody.get.mockResolvedValue({ data: null });
  });

  it('getMessage joins the record with its body row, which wins over a body left on the row', async () => {
    const m = makeMessage({ body: 'old copy' });
    models.Message.get.mockResolvedValue({ data: m });
    models.MessageBody.get.mockResolvedValueOnce({
      data: { id: m.id, body: 'the letter', bodyHtml: '<p>hi</p>' },
    });
    expect(await getMessage(m.id)).toEqual({
      ...m,
      body: 'the letter',
      bodyHtml: '<p>hi</p>',
      htmlAtProvider: false,
    });
    expect(models.Message.get).toHaveBeenCalledWith({ id: m.id });
    expect(models.MessageBody.get).toHaveBeenCalledWith({ id: m.id });
    // No body row yet (a message from before the table): the row's own body stands.
    models.MessageBody.get.mockResolvedValueOnce({ data: null });
    expect(await getMessage(m.id)).toEqual({
      ...m,
      bodyHtml: m.bodyHtml ?? null,
      htmlAtProvider: false,
    });
  });

  it('a body row with packed HTML (past 150 KB) reads back as the HTML itself', async () => {
    const html = `<table>${'<tr><td style="padding:8px">Total due</td></tr>'.repeat(5000)}</table>`;
    const m = makeMessage({ body: '' });
    models.Message.get.mockResolvedValue({ data: m });
    models.MessageBody.get.mockResolvedValueOnce({
      data: { id: m.id, body: 'text', bodyHtml: null, bodyHtmlPacked: packHtml(html) },
    });
    expect((await getMessage(m.id))?.bodyHtml).toBe(html);
  });

  it('a body row whose HTML waits at the provider says so', async () => {
    const m = makeMessage({ body: '' });
    models.Message.get.mockResolvedValue({ data: m });
    models.MessageBody.get.mockResolvedValueOnce({
      data: { id: m.id, body: 'Informed Delivery', bodyHtml: null, bodyHtmlPacked: AT_PROVIDER },
    });
    const opened = await getMessage(m.id);
    expect(opened?.htmlAtProvider).toBe(true);
    expect(opened?.bodyHtml).toBeNull();
  });

  it('opens from the inbox row at once, fetches the body, and tracks later patches', async () => {
    const qc = makeQueryClient();
    const m = makeMessage({ body: '' });
    models.Message.get.mockResolvedValue({ data: { ...m, body: 'the whole letter' } });
    qc.setQueryData(INBOX_KEY, [m]);
    const { result } = renderHook(() => useMessage(m.id), { wrapper: queryWrapper(qc) });
    // The row is enough to open the page; list reads carry no body.
    expect(result.current.message).toEqual(m);
    expect(result.current.isLoading).toBe(false);
    await waitFor(() => expect(result.current.message?.body).toBe('the whole letter'));
    // The row's triage state stays live over the fetched body.
    qc.setQueryData(INBOX_KEY, [{ ...m, kept: true }]);
    await waitFor(() => expect(result.current.message?.kept).toBe(true));
    expect(result.current.message?.body).toBe('the whole letter');
  });

  it('fetches when the row is not cached', async () => {
    const m = makeMessage();
    models.Message.get.mockResolvedValue({ data: m });
    const { result } = renderHook(() => useMessage(m.id), { wrapper: queryWrapper() });
    expect(result.current.isLoading).toBe(true);
    await waitFor(() =>
      expect(result.current.message).toEqual({
        ...m,
        bodyHtml: m.bodyHtml ?? null,
        htmlAtProvider: false,
      }),
    );
  });
});

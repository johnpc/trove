import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsyncForm } from '../auth/useAsyncForm';
import { showToast } from '../shell/toastBus';
import { useConnectImap, type ImapInput } from './connectApi';

/** Presets fill host/port for the accounts people actually have. */
export const IMAP_PRESETS = {
  icloud: { label: 'iCloud', host: 'imap.mail.me.com', port: 993 },
  fastmail: { label: 'Fastmail', host: 'imap.fastmail.com', port: 993 },
  other: { label: 'Other', host: '', port: 993 },
} as const;
export type PresetKey = keyof typeof IMAP_PRESETS;

const initial: ImapInput = {
  host: IMAP_PRESETS.icloud.host,
  port: 993,
  username: '',
  password: '',
  displayName: 'iCloud',
};

/** Form state for connecting an IMAP account with an app-specific password. */
export function useImapForm() {
  const [form, setForm] = useState<ImapInput>(initial);
  const [preset, setPresetKey] = useState<PresetKey>('icloud');
  const { error, busy, run } = useAsyncForm('Could not connect that account.');
  const connect = useConnectImap();
  const navigate = useNavigate();

  const set = useCallback(
    <K extends keyof ImapInput>(key: K, value: ImapInput[K]) =>
      setForm((f) => ({ ...f, [key]: value })),
    [],
  );
  const setPreset = useCallback((key: PresetKey) => {
    const p = IMAP_PRESETS[key];
    setPresetKey(key);
    setForm((f) => ({
      ...f,
      host: p.host,
      port: p.port,
      displayName: key === 'other' ? f.displayName : p.label,
    }));
  }, []);

  const submit = useCallback(
    () =>
      run(async () => {
        const mb = await connect.mutateAsync({
          ...form,
          username: form.username.trim(),
          host: form.host.trim(),
        });
        showToast(`Connected ${mb.address}. Pulling your inbox…`);
        navigate('/settings', { replace: true });
      }),
    [run, connect, form, navigate],
  );

  const valid =
    form.username.includes('@') &&
    form.password.length > 0 &&
    form.host.length > 0 &&
    form.displayName.length > 0;
  return { form, set, preset, setPreset, submit, busy, error, valid };
}

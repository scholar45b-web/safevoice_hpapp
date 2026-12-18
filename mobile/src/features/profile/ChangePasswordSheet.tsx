import { useEffect, useState } from 'react';
import { Button, Helper, Sheet, TextField, useToast } from '@/components';
import { api } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';

/** Change your own password: current one first, then the new one twice. Needs signal (passwords live on the server). */
export function ChangePasswordSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { mode } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setCurrent('');
    setNext('');
    setAgain('');
  }, [visible]);

  const tooShort = next.length > 0 && next.length < 8;
  const mismatch = again.length > 0 && again !== next;
  const ok = current.length > 0 && next.length >= 8 && again === next;
  const save = async () => {
    setBusy(true);
    try {
      await api('/auth/password', { method: 'POST', body: JSON.stringify({ current_password: current, new_password: next }) });
      toast('Password changed. Use the new one next time you sign in.');
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not change the password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} title="Change my password" onClose={onClose} scroll>
      {mode !== 'server' ? (
        <Helper>The demo has no server, so there is no password to change. Sign in with your staff account to change it.</Helper>
      ) : (
        <>
          <TextField label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
          <TextField label="New password" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" error={tooShort ? 'Use at least 8 characters' : null} />
          <TextField label="New password again" value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" error={mismatch ? "The two new passwords don't match" : null} />
          <Helper>Forgot the current one? Ask the Hope Place admin to set a new one for you.</Helper>
          <Button label="Change password" onPress={save} disabled={!ok} loading={busy} />
        </>
      )}
    </Sheet>
  );
}

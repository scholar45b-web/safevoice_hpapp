import { useEffect, useState } from 'react';
import { Button, Helper, Sheet, TextField, useToast } from '@/components';
import { useAuth } from '@/auth/AuthContext';
import { setPassword, tempPassword } from './staffApi';

/** Set a new password for a caseworker, for example a temporary one read out in person. */
export function PasswordSheet({ visible, staffId, name, onClose }: { visible: boolean; staffId: string; name: string; onClose: () => void }) {
  const { mode } = useAuth();
  const toast = useToast();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (visible) setValue(tempPassword());
  }, [visible]);
  const save = async () => {
    setBusy(true);
    try {
      await setPassword(mode, staffId, value);
      toast(`Password changed. Give it to ${name} in person.`);
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not change the password');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} title={`New password for ${name}`} onClose={onClose}>
      <TextField label="New password" value={value} onChangeText={setValue} autoCapitalize="none" autoCorrect={false} />
      <Helper>{`At least 8 characters. Tell ${name} in person or by phone, not in a group chat. Their old password stops working.`}</Helper>
      <Button label="Set password" onPress={save} disabled={value.trim().length < 8} loading={busy} />
    </Sheet>
  );
}

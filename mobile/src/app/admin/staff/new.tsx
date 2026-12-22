import { router } from 'expo-router';
import { useState } from 'react';
import { AppHeader, Button, Heading, Helper, Screen, TextField, Title, useToast, BranchPicker } from '@/components';
import { phoneOk } from '@/lib/branches';
import { useAuth } from '@/auth/AuthContext';
import { createStaff, tempPassword } from '@/features/admin/staffApi';

/** Admin: a new caseworker account. Needs signal, because sign-in details live on the server. */
export default function NewStaff() {
  const { mode } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', phone: '', area: '', branch: 'Main Office (HQ)', staff_no: '', password: tempPassword() });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.name.trim() && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim()) && phoneOk(f.phone) && f.password.trim().length >= 8;
  const save = async () => {
    setBusy(true);
    try {
      await createStaff(mode, {
        name: f.name.trim(),
        email: f.email.trim().toLowerCase(),
        phone: f.phone.trim(),
        area: f.area.trim() || null,
        branch: f.branch.trim() || null,
        staff_no: f.staff_no.trim() || null,
        password: f.password.trim(),
      });
      toast(`${f.name.trim()} can sign in now`);
      router.back();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not add the account');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen footer={<Button label="Add social worker" onPress={save} disabled={!ok} loading={busy} />}>
      <AppHeader action="Back" />
      <Title>New social worker</Title>
      <TextField label="Full name" value={f.name} onChangeText={set('name')} />
      <TextField label="Email they sign in with" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <TextField label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+60 12-345 6789" error={f.phone && !phoneOk(f.phone) ? 'Enter a phone number with at least 9 digits' : null} helper="Needed so the office can reach them in the field." />
      <TextField label="Area" value={f.area} onChangeText={set('area')} placeholder="Riverside, Kota Samarahan…" />
      <BranchPicker value={f.branch} onChange={set('branch')} />
      <TextField label="Staff number (optional)" value={f.staff_no} onChangeText={set('staff_no')} />
      <Heading>First password</Heading>
      <TextField label="Password" value={f.password} onChangeText={set('password')} autoCapitalize="none" autoCorrect={false} />
      <Helper>Give it to them in person. They can ask you for a new one any time.</Helper>
    </Screen>
  );
}

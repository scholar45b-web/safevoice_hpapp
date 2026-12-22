import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { AppHeader, Button, CallButton, ConfirmDialog, Heading, Helper, Screen, Subtitle, TextField, Title, useToast, BranchPicker } from '@/components';
import { BRANCHES, phoneOk } from '@/lib/branches';
import { useAuth } from '@/auth/AuthContext';
import { getStaff } from '@/db/repo';
import { PasswordSheet } from '@/features/admin/PasswordSheet';
import { updateStaff } from '@/features/admin/staffApi';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/** Admin: one staff member's details, sign-in email, password reset, and whether the account is on. Needs signal. */
export default function StaffDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mode, staff: me } = useAuth();
  const toast = useToast();
  const { data: s, reload } = useQuery(() => getStaff(id), [id]);
  const [form, setForm] = useState({ name: '', phone: '', area: '', branch: '', staff_no: '', email: '' });
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  useEffect(() => {
    if (s) setForm({ name: s.name, phone: s.phone ?? '', area: s.area ?? '', branch: s.branch ?? '', staff_no: s.staff_no ?? '', email: s.email ?? '' });
  }, [s?.id]);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const first = s?.name.split(' ')[0] ?? 'They';
  const active = s?.active !== 0;
  const changed = !!s && (form.name !== s.name || form.phone !== (s.phone ?? '') || form.area !== (s.area ?? '') || form.branch !== (s.branch ?? '') || form.staff_no !== (s.staff_no ?? '') || form.email !== (s.email ?? ''));
  const emailOk = !form.email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim());

  const run = async (work: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await work();
      toast(done);
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That did not work. Check the signal and try again.');
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    run(
      () =>
        updateStaff(mode, id, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          area: form.area.trim() || null,
          branch: form.branch.trim() || null,
          staff_no: form.staff_no.trim() || null,
          ...(form.email.trim() && form.email.trim().toLowerCase() !== (s?.email ?? '') ? { email: form.email.trim().toLowerCase() } : {}),
        }),
      mode === 'server' ? 'Saved' : 'Saved on this phone (demo)',
    );
  const toggle = (on: boolean) => (on ? run(() => updateStaff(mode, id, { active: true }), 'Account switched on') : setConfirmOff(true));

  if (!s) return <Screen><AppHeader action="Back" /><Helper>This person isn't on this phone yet. Sync, then try again.</Helper></Screen>;
  return (
    <Screen footer={<Button label="Save details" onPress={save} disabled={!changed || !emailOk || !form.name.trim() || !phoneOk(form.phone) || !BRANCHES.some((b) => b.name === form.branch)} loading={busy} />}>
      <AppHeader action="Back" />
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Title>{s.name}</Title>
          <Subtitle>{[s.staff_no, s.role === 'ADMIN' ? 'Admin' : 'Caseworker', s.area].filter(Boolean).join(' · ')}</Subtitle>
        </View>
        <CallButton phone={s.phone} name={s.name} />
      </View>
      <Heading>Personal details</Heading>
      <TextField label="Full name" value={form.name} onChangeText={set('name')} />
      <TextField label="Phone" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+60 12-345 6789" error={phoneOk(form.phone) ? null : form.phone ? 'Enter a phone number with at least 9 digits' : 'A phone number is needed before you can save'} />
      <TextField label="Area" value={form.area} onChangeText={set('area')} />
      <BranchPicker value={form.branch} onChange={set('branch')} />
      <TextField label="Staff number" value={form.staff_no} onChangeText={set('staff_no')} />
      <Heading>Sign-in</Heading>
      <TextField
        label="Email they sign in with"
        value={form.email}
        onChangeText={set('email')}
        keyboardType="email-address"
        autoCapitalize="none"
        error={emailOk ? null : 'Check the email address'}
        helper={mode === 'server' ? `${first} signs in with the new email from their next sign-in.` : undefined}
      />
      <Button label="Reset password" variant="secondary" onPress={() => setPw(true)} />
      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchTitle}>Account switched on</Text>
          <Text style={styles.switchHint}>{active ? `${first} can sign in.` : `${first} can't sign in until it's switched on again.`}</Text>
        </View>
        <Switch value={active} onValueChange={toggle} disabled={busy || s.id === me?.id} trackColor={{ true: color.primary, false: color.border }} />
      </View>
      <PasswordSheet visible={pw} staffId={s.id} name={first} onClose={() => setPw(false)} />
      <ConfirmDialog
        visible={confirmOff}
        title={`Switch off ${first}'s account?`}
        message={`${first} won't be able to sign in. Their clients, visits and reports stay as they are.`}
        confirmLabel="Switch off"
        destructive
        onCancel={() => setConfirmOff(false)}
        onConfirm={() => (setConfirmOff(false), void run(() => updateStaff(mode, id, { active: false }), 'Account switched off'))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, marginTop: space.lg },
  switchTitle: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  switchHint: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
});

import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  ChipSelect,
  ConfirmDialog,
  FloatingNav,
  Heading,
  Helper,
  Screen,
  Subtitle,
  TextField,
  Title,
  useToast,
} from '@/components';
import { findClientByIc, saveRow } from '@/db/repo';
import { CLIENT_TAGS, color, font, radius, space } from '@/theme/tokens';

const AREAS = ['Kuching', 'Riverside', 'Kota Samarahan', 'Padawan', 'Bau', 'Serian'] as const;

interface Form {
  full_name: string;
  ic_no: string;
  phone: string;
  address: string;
  area: string;
  notes: string;
}

/**
 * Wireframe p17 (New Client Registration). Two steps: fill in, then "Verify Details" shows a read-back
 * so the worker checks the IC with the client before submitting (Task 3: fewer data-entry errors).
 */
export default function NewClient() {
  const toast = useToast();
  const [f, setF] = useState<Form>({ full_name: '', ic_no: '', phone: '', address: '', area: '', notes: '' });
  const [tags, setTags] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [verifying, setVerifying] = useState(false);
  const [dupe, setDupe] = useState<{ id: string; label: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (k: keyof Form) => (v: string) => {
    setF({ ...f, [k]: k === 'ic_no' ? v.replace(/\D/g, '').slice(0, 12) : v });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };
  const toggleTag = (t: string) => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]);

  const validate = async () => {
    const e: typeof errors = {};
    if (!f.full_name.trim()) e.full_name = 'Enter the client’s full name.';
    if (f.ic_no && f.ic_no.length !== 12) e.ic_no = 'IC number has 12 digits, without dashes.';
    if (f.phone && !/^[0-9+\-\s]{8,15}$/.test(f.phone)) e.phone = 'Check the phone number.';
    if (!f.address.trim()) e.address = 'Enter the home address for visits.';
    setErrors(e);
    if (Object.keys(e).length) return;
    if (f.ic_no) {
      const existing = await findClientByIc(f.ic_no);
      if (existing) {
        setDupe({ id: existing.id, label: `${existing.full_name} (${existing.client_no ?? 'pending ID'})` });
        return;
      }
    }
    setVerifying(true);
  };

  const submit = async () => {
    setSaving(true);
    try {
      const id = await saveRow('clients', {
        full_name: f.full_name.trim(),
        ic_no: f.ic_no || null,
        phone: f.phone.trim() || null,
        address: f.address.trim(),
        area: f.area || null,
        notes: f.notes.trim() || null,
        tags: JSON.stringify(tags),
        case_status: 'PENDING',
        client_no: null,
        next_review_date: null,
      });
      toast('Client saved on this phone. ID is given at next sync.');
      router.replace({ pathname: '/schedule/new', params: { clientId: id } });
    } finally {
      setSaving(false);
    }
  };

  if (verifying) {
    return (
      <Screen
        footer={
          <View style={styles.row}>
            <Button label="Edit" variant="secondary" onPress={() => setVerifying(false)} style={styles.flex} />
            <Button label="Submit" onPress={submit} loading={saving} style={styles.flex} />
          </View>
        }
      >
        <AppHeader action="Back" onAction={() => setVerifying(false)} />
        <Title>Verify Details</Title>
        <Subtitle>Read these back to the client before you submit.</Subtitle>
        <View style={styles.card}>
          {(
            [
              ['Full name', f.full_name],
              ['IC number', f.ic_no ? `${f.ic_no.slice(0, 6)}-${f.ic_no.slice(6, 8)}-${f.ic_no.slice(8)}` : 'Not given'],
              ['Phone', f.phone || 'Not given'],
              ['Address', f.address],
              ['Area', f.area || 'Not given'],
              ['Categories', tags.join(', ') || 'None'],
              ['Notes', f.notes || 'None'],
            ] as const
          ).map(([k, v]) => (
            <View key={k} style={styles.kv}>
              <Text style={styles.k}>{k}</Text>
              <Text style={styles.v}>{v}</Text>
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Verify Details" onPress={validate} />}>
      <AppHeader action="Back" />
      <Title>New Client</Title>
      <Subtitle>Saved on this phone first. Works without signal.</Subtitle>
      <TextField label="Full name" value={f.full_name} onChangeText={set('full_name')} error={errors.full_name} autoCapitalize="words" />
      <TextField label="IC number" value={f.ic_no} onChangeText={set('ic_no')} error={errors.ic_no} keyboardType="number-pad" helper="12 digits, no dashes" />
      <TextField label="Phone" value={f.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" />
      <TextField label="Home address" value={f.address} onChangeText={set('address')} error={errors.address} multiline />
      <Heading>Area</Heading>
      <ChipSelect options={AREAS} value={(f.area || null) as (typeof AREAS)[number] | null} onChange={set('area')} />
      <Heading>Categories</Heading>
      <Helper style={{ marginBottom: space.sm }}>Pick all that apply.</Helper>
      <ChipSelect options={CLIENT_TAGS} value={tags} onChange={toggleTag} />
      <TextField label="Notes (optional)" value={f.notes} onChangeText={set('notes')} multiline />

      <ConfirmDialog
        visible={!!dupe}
        title="Client already registered"
        message={`This IC number belongs to ${dupe?.label}. Open their profile instead?`}
        confirmLabel="Open profile"
        onConfirm={() => {
          const id = dupe!.id;
          setDupe(null);
          router.replace(`/clients/${id}`);
        }}
        onCancel={() => setDupe(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  card: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg },
  kv: { paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.divider },
  k: { fontFamily: font.medium, fontSize: 12, color: color.textMuted },
  v: { fontFamily: font.regular, fontSize: 16, color: color.text, marginTop: 2 },
});

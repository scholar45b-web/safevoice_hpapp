import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  Checkbox,
  ChipSelect,
  ConfirmDialog,
  FloatingNav,
  Heading,
  Helper,
  LocationField,
  Screen,
  Subtitle,
  TextField,
  Title,
  useToast,
} from '@/components';
import { findClientByIc, saveRow } from '@/db/repo';
import { AddressDetails, emptyAddressDetails, type AddressDetailValues } from '@/features/clients/AddressDetails';
import { AddressSearch } from '@/features/clients/AddressSearch';
import { FamilyLinkField, type FamilyLink } from '@/features/clients/FamilyLinkField';
import { describeIc, icWarnings, isIcError, parseIc } from '@/lib/ic';
import { formatPin, type Pin } from '@/lib/maps';
import { CLIENT_TAGS, color, font, fs, radius, space } from '@/theme/tokens';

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
  const [inProject, setInProject] = useState(false);
  const [project, setProject] = useState('');
  const [link, setLink] = useState<FamilyLink | null>(null);
  const [pin, setPin] = useState<Pin | null>(null);
  const [details, setDetails] = useState<AddressDetailValues>(emptyAddressDetails);
  const [linkError, setLinkError] = useState<string | null>(null);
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
    if (f.ic_no) {
      const ic = parseIc(f.ic_no);
      if (isIcError(ic)) e.ic_no = ic.error;
    }
    if (f.phone && !/^[0-9+\-\s]{8,15}$/.test(f.phone)) e.phone = 'Check the phone number.';
    // Rural clients may have no street address: a map pin is enough.
    if (!f.address.trim() && !pin) e.address = 'Enter the home address, or drop a map pin below.';
    setErrors(e);
    const le = link && !link.relationship ? 'Choose how this applicant is related to the past applicant.' : null;
    setLinkError(le);
    if (Object.keys(e).length || le) return;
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
        address: f.address.trim() || null,
        address_building: details.building.trim() || null,
        address_unit: details.unit.trim() || null,
        address_note: details.note.trim() || null,
        address_label: details.label || null,
        area: f.area || null,
        latitude: pin?.latitude ?? null,
        longitude: pin?.longitude ?? null,
        community_project: inProject ? project.trim() || 'Community project' : null,
        linked_client_id: link?.client.id ?? null,
        linked_relationship: link?.relationship || null,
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
              ['IC number', icLine(f.ic_no)],
              ['Phone', f.phone || 'Not given'],
              ['Address', [f.address, details.building, details.unit].filter((x) => x.trim()).join('\n') || 'No address'],
              ...(details.note.trim() ? [['How to find the home', details.note.trim()]] : []),
              ['Map pin', pin ? formatPin(pin) : 'None'],
              ['Area', f.area || 'Not given'],
              ['Categories', tags.join(', ') || 'None'],
              ['Community project', inProject ? project.trim() || 'Yes' : 'No'],
              ['Family link', link ? `${link.relationship} of ${link.client.full_name} (${link.client.client_no ?? 'pending ID'})` : 'None'],
              ['Notes', f.notes || 'None'],
            ] as [string, string][]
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
      <AddressSearch
        address={f.address}
        onAddress={set('address')}
        error={errors.address}
        onPick={(p, town) => {
          setPin(p);
          const area = AREAS.find((a) => town?.toLowerCase().includes(a.toLowerCase()));
          if (area && !f.area) setF((prev) => ({ ...prev, area }));
        }}
      />
      <AddressDetails value={details} onChange={setDetails} />
      <LocationField pin={pin} address={f.address} onChange={setPin} />
      <Heading>Area</Heading>
      <ChipSelect options={AREAS} value={(f.area || null) as (typeof AREAS)[number] | null} onChange={set('area')} />
      <Heading>Categories</Heading>
      <Helper style={{ marginBottom: space.sm }}>Pick all that apply.</Helper>
      <ChipSelect options={CLIENT_TAGS} value={tags} onChange={toggleTag} />
      <Heading>Community project</Heading>
      <Checkbox checked={inProject} onChange={setInProject} label="Part of a Hope Place community project" />
      {inProject && <TextField label="Project name" value={project} onChangeText={setProject} placeholder="e.g. Kampung Food Bank" />}
      <Heading>Family history</Heading>
      <Helper style={{ marginBottom: space.sm }}>Was someone in this family helped before? Link them so the history stays together.</Helper>
      <FamilyLinkField value={link} onChange={setLink} />
      {!!linkError && <Text style={styles.error}>{linkError}</Text>}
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

function icLine(ic: string): string {
  if (!ic) return 'Not given';
  const info = parseIc(ic);
  if (isIcError(info)) return ic;
  return [`${info.formatted}`, describeIc(info), ...icWarnings(info).map((w) => `⚠ ${w}`)].join('\n');
}

const styles = StyleSheet.create({
  error: { color: color.danger, fontFamily: font.medium, fontSize: fs(12), marginTop: -space.sm, marginBottom: space.md },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  card: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg },
  kv: { paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.divider },
  k: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  v: { fontFamily: font.regular, fontSize: fs(16), color: color.text, marginTop: 2 },
});

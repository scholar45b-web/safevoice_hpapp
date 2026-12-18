import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { findClientByIc, findFamilyByIc, saveRow } from '@/db/repo';
import type { FamilyMember } from '@/db/types';
import { describeIc, icWarnings, isIcError, parseIc, type IcInfo } from '@/lib/ic';
import { RELATIONSHIPS, relationshipError, relationshipWarnings, storedRelationship } from '@/lib/relationships';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { Button } from './Button';
import { ChipSelect } from './ChipSelect';
import { Sheet } from './Sheet';
import { TextField } from './TextField';

interface Props {
  visible: boolean;
  clientId: string;
  /** The main client's IC, for the age and relationship checks. */
  clientIc: string | null;
  member?: FamilyMember | null;
  onClose: () => void;
  onSaved: (name: string) => void;
}

const known = (r: string | null | undefined) => !!r && (RELATIONSHIPS as readonly string[]).includes(r);

/**
 * Add or edit a family member with the same care as the main client: the IC is checked and decoded, the
 * relationship is chosen from a list and compared with both ICs, then everything is read back before saving.
 */
export function FamilyMemberSheet({ visible, clientId, clientIc, member, onClose, onSaved }: Props) {
  const [name, setName] = useState('');
  const [rel, setRel] = useState('');
  const [other, setOther] = useState('');
  const [ic, setIc] = useState('');
  const [errors, setErrors] = useState<{ name?: string; rel?: string; ic?: string }>({});
  const [check, setCheck] = useState<{ info: IcInfo | null; warnings: string[] } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(member?.name ?? '');
    setRel(known(member?.relationship) ? member!.relationship! : member?.relationship ? 'Other' : '');
    setOther(known(member?.relationship) ? '' : (member?.relationship ?? ''));
    setIc(member?.ic_no ?? '');
    setErrors({});
    setCheck(null);
  }, [visible, member]);

  const verify = async () => {
    const e: typeof errors = {};
    if (name.trim().length < 2) e.name = 'Enter their full name as on the IC.';
    const relErr = relationshipError({ name, relationship: rel, otherRelationship: other });
    if (relErr) e.rel = relErr;
    let info: IcInfo | null = null;
    if (ic) {
      const parsed = parseIc(ic);
      if (isIcError(parsed)) e.ic = parsed.error;
      else info = parsed;
    }
    if (info) {
      const dupe = await findFamilyByIc(info.digits, member?.id);
      if (dupe?.client_id === clientId) e.ic = `${dupe.name} already has this IC in this family.`;
    }
    setErrors(e);
    if (Object.keys(e).length) return;
    const warnings: string[] = [];
    if (info) {
      warnings.push(...icWarnings(info));
      const asClient = await findClientByIc(info.digits);
      if (asClient) warnings.push(`This IC is also registered as client ${asClient.full_name} (${asClient.client_no ?? 'pending ID'}).`);
      const elsewhere = await findFamilyByIc(info.digits, member?.id);
      if (elsewhere && elsewhere.client_id !== clientId) warnings.push(`Also listed in ${elsewhere.client_name}'s family.`);
    }
    const clientInfo = clientIc ? parseIc(clientIc) : null;
    warnings.push(...relationshipWarnings({ name, relationship: rel, ic: info }, clientInfo && !isIcError(clientInfo) ? clientInfo : null));
    setCheck({ info, warnings });
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveRow('family_members', {
        ...(member ? { id: member.id } : {}),
        client_id: clientId,
        name: name.trim(),
        relationship: storedRelationship({ name, relationship: rel, otherRelationship: other }),
        ic_no: check?.info?.digits ?? null,
      });
      onSaved(name.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const title = member ? 'Edit family member' : 'Add family member';
  if (check) {
    return (
      <Sheet visible={visible} title="Read this back to the client" onClose={onClose} scroll>
        <View style={styles.card}>
          <Text style={styles.name}>{name.trim()}</Text>
          <Text style={styles.line}>{storedRelationship({ name, relationship: rel, otherRelationship: other })} of the client</Text>
          <Text style={styles.line}>{check.info ? `IC ${check.info.formatted}` : 'No IC given'}</Text>
          {check.info && <Text style={styles.line}>{describeIc(check.info)}</Text>}
        </View>
        {check.warnings.map((w) => (
          <Text key={w} style={styles.warn}>⚠ {w}</Text>
        ))}
        <View style={styles.row}>
          <Button label="Edit" variant="secondary" onPress={() => setCheck(null)} style={styles.flex} />
          <Button label="Confirm and save" onPress={save} loading={saving} style={styles.flex} />
        </View>
      </Sheet>
    );
  }
  return (
    <Sheet visible={visible} title={title} onClose={onClose} scroll>
      <TextField label="Full name" value={name} onChangeText={setName} error={errors.name} autoCapitalize="words" />
      <Text style={styles.label}>Relationship to the client</Text>
      <ChipSelect options={RELATIONSHIPS} value={rel || null} onChange={setRel} />
      {!!errors.rel && <Text style={styles.error}>{errors.rel}</Text>}
      {rel === 'Other' && <TextField label="Relationship" value={other} onChangeText={setOther} placeholder="e.g. Niece" />}
      <TextField label="IC number (if they have one)" value={ic} onChangeText={(t) => setIc(t.replace(/\D/g, '').slice(0, 12))} error={errors.ic} keyboardType="number-pad" helper="12 digits, no dashes" />
      <Button label="Check details" onPress={verify} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: 4, marginBottom: space.md },
  name: { fontFamily: font.semibold, fontSize: fs(20), color: color.text },
  line: { fontFamily: font.regular, fontSize: fs(15), color: color.text },
  warn: { fontFamily: font.medium, fontSize: fs(13), color: color.bannerText, backgroundColor: color.bannerBg, padding: space.sm, borderRadius: radius.sm, marginBottom: space.sm },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginBottom: 6 },
  error: { color: color.danger, fontFamily: font.medium, fontSize: fs(12), marginTop: -space.sm, marginBottom: space.md },
  row: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
  flex: { flex: 1 },
});

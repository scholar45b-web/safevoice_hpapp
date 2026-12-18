import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ChipSelect, ConfirmDialog, Helper, useToast } from '@/components';
import { saveRow } from '@/db/repo';
import type { CaseStatus, Client } from '@/db/types';
import { CASE_STATUSES, CASE_STATUS_LABEL, suggestsArchive } from '@/lib/caseStatus';
import { nowIso } from '@/lib/ids';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * Case outcome (Approved / Rejected / One-off / Closed …) and archive. Hope Place never deletes a client:
 * archiving only hides them from everyday lists, and Restore brings them back.
 */
export function CaseStatusPanel({ client }: { client: Client }) {
  const toast = useToast();
  const [pending, setPending] = useState<CaseStatus | null>(null);
  const [archiving, setArchiving] = useState(false);

  const setStatus = async (s: CaseStatus) => {
    setPending(null);
    await saveRow('clients', { id: client.id, case_status: s });
    toast(`Case marked ${CASE_STATUS_LABEL[s]}`);
    if (suggestsArchive(s) && !client.archived_at) setArchiving(true);
  };
  const archive = async (on: boolean) => {
    setArchiving(false);
    await saveRow('clients', { id: client.id, archived_at: on ? nowIso() : null });
    toast(on ? 'Client archived. Find them under Archived.' : 'Client restored');
  };

  return (
    <View style={styles.box}>
      <Text style={styles.k}>Case status</Text>
      <ChipSelect
        options={CASE_STATUSES}
        labels={CASE_STATUS_LABEL}
        value={client.case_status}
        onChange={(s) => s !== client.case_status && setPending(s)}
      />
      {client.archived_at ? (
        <>
          <Helper>Archived on {client.archived_at.slice(0, 10)}. Kept on record, hidden from everyday lists.</Helper>
          <Button label="Restore client" variant="secondary" onPress={() => archive(false)} />
        </>
      ) : (
        <Button label="Archive client" variant="secondary" onPress={() => setArchiving(true)} accessibilityHint="Hides the client from lists. Nothing is deleted." />
      )}
      <ConfirmDialog
        visible={!!pending}
        title={`Mark case ${pending ? CASE_STATUS_LABEL[pending] : ''}?`}
        message={`${client.full_name}'s case status changes from ${CASE_STATUS_LABEL[client.case_status]} to ${pending ? CASE_STATUS_LABEL[pending] : ''}.`}
        confirmLabel="Change status"
        onCancel={() => setPending(null)}
        onConfirm={() => pending && setStatus(pending)}
      />
      <ConfirmDialog
        visible={archiving}
        title="Archive this client?"
        message="They move to the Archived list. Nothing is deleted, and you can restore them any time."
        confirmLabel="Archive"
        cancelLabel="Not now"
        onCancel={() => setArchiving(false)}
        onConfirm={() => archive(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm, marginTop: space.md },
  k: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
});

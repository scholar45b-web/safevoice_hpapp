import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, ConfirmDialog, Helper, Screen, Subtitle, Title, useToast } from '@/components';
import { getReportForVisit, getVisit, saveRow } from '@/db/repo';
import { useAuth } from '@/auth/AuthContext';
import { draftReport } from '@/features/report/buildDraft';
import { EMPTY_FIELDS, ReportForm, type ReportFields } from '@/features/report/ReportForm';
import { purposeLine } from '@/features/report/reportDraft';
import { nowIso } from '@/lib/ids';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

const today = () => new Date().toLocaleDateString('en-CA'); // yyyy-mm-dd in the phone's time zone
const validDate = (s: string) => !s || /^\d{4}-\d{2}-\d{2}$/.test(s.trim());

/** Visit report: drafted from the interview transcript, checked by the worker, then sent to the admin account. */
export default function VisitReport() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { staff } = useAuth();
  const toast = useToast();
  const { data: visit } = useQuery(() => getVisit(id), [id]);
  const { data: report, reload } = useQuery(() => getReportForVisit(id), [id]);
  const [fields, setFields] = useState<ReportFields>(EMPTY_FIELDS);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [busy, setBusy] = useState<'draft' | 'save' | null>(null);
  const [confirmSend, setConfirmSend] = useState(false);
  // Locked once sent; a report the admin sent back opens again for fixing.
  const sent = report?.status === 'SENT' || report?.status === 'READ' || report?.status === 'APPROVED';
  const sentBack = !!report?.review_note && (report.status === 'REJECTED' || report.status === 'DRAFT');

  useEffect(() => {
    if (report) {
      const f = { ...EMPTY_FIELDS };
      (Object.keys(f) as (keyof ReportFields)[]).forEach((k) => (f[k] = (report[k] as string | null) ?? ''));
      setFields(f);
      setRecordingId(report.recording_id);
    } else if (visit) setFields((f) => ({ ...f, purpose_sources: f.purpose_sources || purposeLine(visit.type, visit.visit_date, null) }));
  }, [report?.id, report?.updated_at, visit?.id]);

  const draft = async () => {
    if (!visit) return;
    setBusy('draft');
    try {
      const d = await draftReport(visit);
      setRecordingId(d.recordingId);
      setFields((f) => ({
        ...f,
        purpose_sources: purposeLine(visit.type, visit.visit_date, d.recordedMinutes),
        background: d.background,
        wishes_feelings: d.wishes_feelings,
        facts_observations: d.facts_observations,
        analysis: d.analysis,
        next_steps: d.next_steps.join('\n'),
      }));
      toast('Draft written. Check every part before sending.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'The draft could not be written.');
    } finally {
      setBusy(null);
    }
  };

  const save = async (send: boolean) => {
    if (!visit || !staff) return;
    if (!validDate(fields.review_date)) return toast('Write the review date as year-month-day, for example 2027-01-16.');
    setBusy('save');
    try {
      await saveRow('reports', {
        ...(report ? { id: report.id } : {}),
        visit_id: visit.id,
        client_id: visit.client_id,
        staff_id: report?.staff_id ?? staff.id,
        recording_id: recordingId,
        report_date: report?.report_date ?? today(),
        worker_agency: report?.worker_agency ?? `${staff.name}, Case Worker, ${staff.branch ?? 'Hope Place'}`,
        ...fields,
        review_date: fields.review_date.trim() || null,
        status: send ? 'SENT' : 'DRAFT',
        sent_at: send ? nowIso() : null,
      });
      toast(send ? 'Sent to the admin. It goes out when there is signal.' : 'Draft saved');
      reload();
    } finally {
      setBusy(null);
      setConfirmSend(false);
    }
  };

  return (
    <Screen
      footer={
        sent ? undefined : (
          <>
            <Button label="Save draft" variant="secondary" onPress={() => save(false)} loading={busy === 'save'} />
            <Button label={sentBack ? 'Send again' : 'Send to admin'} onPress={() => setConfirmSend(true)} disabled={!fields.background && !fields.next_steps} />
          </>
        )
      }
    >
      <AppHeader action="Back" />
      <Title>Visit report</Title>
      <Subtitle>{visit ? `${visit.client_name} · ${visit.client_no ?? 'Pending ID'}` : ''}</Subtitle>
      {sent ? (
        <Helper>
          {report?.status === 'APPROVED'
            ? 'Approved by the admin.'
            : report?.status === 'READ'
              ? 'Sent to the admin, who has opened it.'
              : 'Sent to the admin. It can no longer be changed here.'}
        </Helper>
      ) : (
        <>
          {sentBack && (
            <View style={styles.back}>
              <Text style={styles.backTitle}>The admin sent this back</Text>
              <Text style={styles.backText}>{report?.review_note}</Text>
              <Text style={styles.backHint}>Fix what they asked, then send it again.</Text>
            </View>
          )}
          <Button label="✨ Draft from transcript" variant="soft" onPress={draft} loading={busy === 'draft'} />
          <Helper>The phone writes a first draft from the interview recording and visit notes. It can miss or mix up details, so read it all.</Helper>
        </>
      )}
      <ReportForm value={fields} onChange={setFields} editable={!sent} />
      <ConfirmDialog
        visible={confirmSend}
        title="Send this report to the admin?"
        message="After sending, it can't be changed on this phone."
        confirmLabel="Send"
        onCancel={() => setConfirmSend(false)}
        onConfirm={() => save(true)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { backgroundColor: color.bannerBg, borderRadius: radius.md, padding: space.lg, marginBottom: space.lg, gap: space.xs },
  backTitle: { fontFamily: font.semibold, fontSize: fs(15), color: color.bannerText },
  backText: { fontFamily: font.regular, fontSize: fs(15), color: color.text },
  backHint: { fontFamily: font.regular, fontSize: fs(13), color: color.bannerText },
});

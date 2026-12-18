import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, ConfirmDialog, Helper, Screen, Subtitle, Title, useToast } from '@/components';
import { useAuth } from '@/auth/AuthContext';
import { getReport, saveRow } from '@/db/repo';
import { HistoryBanner } from '@/features/admin/HistoryBanner';
import { RejectSheet } from '@/features/admin/RejectSheet';
import { approveReport, rejectReport, saveAdminEdits } from '@/features/admin/reviewActions';
import { ReviewHistory } from '@/features/admin/ReviewHistory';
import { VisitFiles } from '@/features/admin/VisitFiles';
import { EMPTY_FIELDS, ReportForm, type ReportFields } from '@/features/report/ReportForm';
import { dmy } from '@/features/report/reportDraft';
import { ReportView } from '@/features/report/ReportView';
import { nowIso } from '@/lib/ids';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * One sent report. The admin reads it, can edit any part, then approves it or sends it back with a reason.
 * Opening it marks it read, which the caseworker sees after sync.
 */
export default function ReportDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { staff } = useAuth();
  const toast = useToast();
  const { data: report, reload } = useQuery(() => getReport(id), [id]);
  const [editing, setEditing] = useState(false);
  const [fields, setFields] = useState<ReportFields>(EMPTY_FIELDS);
  const [rejecting, setRejecting] = useState(false);
  const [approving, setApproving] = useState(false);
  const admin = staff?.role === 'ADMIN';
  const open = report?.status === 'SENT' || report?.status === 'READ';
  const worker = report?.staff_name?.split(' ')[0] ?? 'the caseworker';

  useEffect(() => {
    if (report?.status === 'SENT' && admin && staff) {
      void saveRow('reports', { id: report.id, status: 'READ', read_at: nowIso(), read_by: staff.id });
    }
  }, [report?.id, report?.status, staff?.id]);

  const startEdit = () => {
    if (!report) return;
    const f = { ...EMPTY_FIELDS };
    (Object.keys(f) as (keyof ReportFields)[]).forEach((k) => (f[k] = (report[k] as string | null) ?? ''));
    setFields(f);
    setEditing(true);
  };
  const saveEdit = async () => {
    if (!report || !staff) return;
    const changed = await saveAdminEdits(report, staff.id, fields);
    toast(changed.length ? 'Changes saved. The caseworker sees them after sync.' : 'Nothing changed');
    setEditing(false);
    reload();
  };
  const approve = async () => {
    if (!report || !staff) return;
    await approveReport(report, staff.id);
    setApproving(false);
    toast('Approved');
    router.back();
  };
  const reject = async (reason: string) => {
    if (!report || !staff) return;
    await rejectReport(report, staff.id, reason);
    setRejecting(false);
    toast(`Sent back to ${worker} with your reason`);
    router.back();
  };

  const footer = !admin || !open ? undefined : editing ? (
    <>
      <Button label="Cancel" variant="secondary" onPress={() => setEditing(false)} />
      <Button label="Save changes" onPress={saveEdit} />
    </>
  ) : (
    <>
      <Button label="Send back" variant="secondary" onPress={() => setRejecting(true)} />
      <Button label="Approve" onPress={() => setApproving(true)} />
    </>
  );

  return (
    <Screen footer={footer}>
      <AppHeader action="Back" />
      <Title>Visit report</Title>
      <Subtitle>{report ? `${report.client_name} · from ${report.staff_name ?? 'caseworker'} · ${dmy(report.report_date)}` : ''}</Subtitle>
      {!report && <Helper>This report isn't on this phone.</Helper>}
      {report && admin && <HistoryBanner clientId={report.client_id} />}
      {report?.status === 'APPROVED' && <Text style={[styles.state, styles.ok]}>Approved{report.reviewed_at ? ` on ${dmy(report.reviewed_at)}` : ''}</Text>}
      {report?.status === 'REJECTED' && (
        <View style={styles.back}>
          <Text style={styles.backTitle}>Sent back to {worker}</Text>
          <Text style={styles.backText}>{report.review_note}</Text>
        </View>
      )}
      {report && admin && open && !editing && <Button label="✎ Edit report" variant="soft" onPress={startEdit} />}
      {report && (editing ? <ReportForm value={fields} onChange={setFields} editable /> : <ReportView report={report} />)}
      {report && admin && <VisitFiles visitId={report.visit_id} />}
      {report && <ReviewHistory reportId={report.id} />}
      <RejectSheet visible={rejecting} workerName={worker} onClose={() => setRejecting(false)} onSend={reject} />
      <ConfirmDialog
        visible={approving}
        title="Approve this report?"
        message={`It leaves your review list, and ${worker} sees it as approved.`}
        confirmLabel="Approve"
        onCancel={() => setApproving(false)}
        onConfirm={approve}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  state: { fontFamily: font.semibold, fontSize: fs(15), marginBottom: space.lg },
  ok: { color: color.success },
  back: { backgroundColor: color.bannerBg, borderRadius: radius.md, padding: space.lg, marginBottom: space.lg, gap: space.xs },
  backTitle: { fontFamily: font.semibold, fontSize: fs(15), color: color.bannerText },
  backText: { fontFamily: font.regular, fontSize: fs(14), color: color.bannerText },
});

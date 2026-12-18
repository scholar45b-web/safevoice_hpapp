import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { AppHeader, Helper, Screen, Title } from '@/components';
import { useAuth } from '@/auth/AuthContext';
import { getReport, saveRow } from '@/db/repo';
import { ReportView } from '@/features/report/ReportView';
import { nowIso } from '@/lib/ids';
import { useQuery } from '@/lib/useQuery';

/** One sent report, as the admin reads it. Opening it marks it read, which the caseworker sees after sync. */
export default function ReportDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { staff } = useAuth();
  const { data: report } = useQuery(() => getReport(id), [id]);

  useEffect(() => {
    if (report?.status === 'SENT' && staff?.role === 'ADMIN') {
      void saveRow('reports', { id: report.id, status: 'READ', read_at: nowIso(), read_by: staff.id });
    }
  }, [report?.id, report?.status, staff?.id]);

  return (
    <Screen>
      <AppHeader action="Back" />
      <Title>Visit report</Title>
      {report ? <ReportView report={report} /> : <Helper>This report isn't on this phone.</Helper>}
    </Screen>
  );
}

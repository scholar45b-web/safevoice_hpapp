import { router } from 'expo-router';
import { AppHeader, EmptyState, ListRow, Screen, Subtitle, Title } from '@/components';
import { listSentReports } from '@/db/repo';
import { dmy } from '@/features/report/reportDraft';
import { useQuery } from '@/lib/useQuery';

/** Admin only: the visit reports caseworkers have sent, newest first. */
export default function ReportInbox() {
  const { data: reports = [] } = useQuery(listSentReports, []);
  const unread = reports.filter((r) => r.status === 'SENT').length;
  return (
    <Screen>
      <AppHeader action="Back" />
      <Title>Visit reports</Title>
      <Subtitle>{reports.length ? `${unread} not opened yet` : ''}</Subtitle>
      {reports.length === 0 && <EmptyState title="No reports yet" hint="Reports caseworkers send from a visit show up here after they sync." />}
      {reports.map((r) => (
        <ListRow
          key={r.id}
          icon={r.status === 'SENT' ? '🔵' : '📄'}
          title={`${r.client_name}${r.client_no ? ` · ${r.client_no}` : ''}`}
          subtitle={`${r.staff_name ?? 'Caseworker'} · ${dmy(r.report_date)}${r.status === 'SENT' ? ' · New' : ''}`}
          onPress={() => router.push({ pathname: '/report/[id]', params: { id: r.id } })}
        />
      ))}
    </Screen>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AppHeader, Button, ConfirmDialog, FloatingNav, Heading, ListRow, Screen, Subtitle, Title, ToolCard, useToast } from '@/components';
import { getConsent, getReportForVisit, getVisit, getVisitNote, saveRow } from '@/db/repo';
import { parseJson } from '@/lib/json';
import { VISIT_TOOLS } from '@/lib/tools';
import { useQuery } from '@/lib/useQuery';

/** Wireframes p5/p6/p11/p13-p15: Home Visit Tools menu, opened by tapping a visit. Visit-day photos come first. Fjord One in the cards marks "conversation, not form". */
export default function VisitTools() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const { data: visit } = useQuery(() => getVisit(id), [id]);
  const { data: note } = useQuery(() => getVisitNote(id), [id]);
  const { data: consent } = useQuery(() => getConsent(id), [id]);
  const { data: report } = useQuery(() => getReportForVisit(id), [id]);
  const { data: mediaConsent } = useQuery(async () => (await getConsent(id, 'PHOTO')) ?? (await getConsent(id, 'VIDEO')), [id]);
  const [finishing, setFinishing] = useState(false);
  const answered = parseJson<Record<string, Record<string, string>>>(note?.answers, {});

  const record = () =>
    router.push(consent?.agreed ? { pathname: '/visit/[id]/record', params: { id } } : { pathname: '/visit/[id]/consent', params: { id } });

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Finish Visit" onPress={() => setFinishing(true)} disabled={visit?.status === 'DONE'} />}>
      <AppHeader action="Back" />
      <Title>Home Visit Tools</Title>
      <Subtitle>{visit ? `${visit.client_name} · ${visit.client_no ?? 'Pending ID'}` : ''}</Subtitle>
      <ListRow
        icon="📷"
        title="Photos, videos and documents"
        subtitle="Visit-day photos, with consent and face blur"
        onPress={() => visit && router.push({ pathname: '/capture', params: { clientId: visit.client_id, visitId: id } })}
      />

      {VISIT_TOOLS.map((t) => (
        <ToolCard
          key={t.key}
          title={t.title}
          prompt={t.prompt}
          note={answered[t.key] && Object.values(answered[t.key]).some(Boolean) ? 'Notes saved' : undefined}
          onPress={() =>
            // A Standard Interview starts with photo and video consent, then goes on to the interview itself.
            t.key === 'STANDARD' && !mediaConsent?.agreed && visit
              ? router.push({ pathname: '/capture', params: { clientId: visit.client_id, visitId: id, then: t.key } })
              : router.push({ pathname: '/visit/[id]/tool/[tool]', params: { id, tool: t.key } })
          }
        />
      ))}

      <Heading>Also for this visit</Heading>
      <ListRow icon="📝" title="Home visit form" subtitle={note ? 'Saved' : 'Not filled in yet'} onPress={() => router.push({ pathname: '/visit/[id]', params: { id } })} />
      <ListRow icon="🎙" title="Record conversation" subtitle={consent?.agreed ? 'Consent given' : 'Asks for consent first'} onPress={record} />
      <ListRow
        icon="📋"
        title="Visit report"
        subtitle={report ? (report.status === 'DRAFT' ? 'Draft saved' : report.status === 'READ' ? 'Sent · opened by admin' : 'Sent to admin') : 'Draft it from the interview, then send to the admin'}
        onPress={() => router.push({ pathname: '/visit/[id]/report', params: { id } })}
      />
      <ListRow icon="🌐" title="Translate mixed-language notes" subtitle="Malay, Chinese, Iban → English" onPress={() => router.push({ pathname: '/decode', params: { visitId: id } })} />

      <ConfirmDialog
        visible={finishing}
        title="Finish this visit?"
        message="It will be marked done. Notes and recordings sync when there is signal."
        confirmLabel="Finish"
        onCancel={() => setFinishing(false)}
        onConfirm={async () => {
          setFinishing(false);
          await saveRow('visits', { id, status: 'DONE' });
          toast('Visit finished');
          router.dismissTo('/dashboard');
        }}
      />
    </Screen>
  );
}

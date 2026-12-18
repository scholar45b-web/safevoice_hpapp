import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { AppHeader, Button, FloatingNav, Helper, RecorderPanel, Screen, Subtitle, Title, useToast } from '@/components';
import { getConsent, getVisit } from '@/db/repo';
import { useQuery } from '@/lib/useQuery';
import { space } from '@/theme/tokens';
import { savedMessage } from '@/features/decode/autoTranslate';

/** Wireframe p25: voice note. Only reachable after consent; recording saves on the phone and uploads later. */
export default function Record() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const { data: visit } = useQuery(() => getVisit(id), [id]);
  const { data: consent, loading } = useQuery(() => getConsent(id), [id]);

  if (!loading && !consent?.agreed) return <Redirect href={{ pathname: '/visit/[id]/consent', params: { id } }} />;

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Done" variant="secondary" onPress={() => router.back()} />}>
      <AppHeader action="Back" />
      <Title>Voice Note</Title>
      <Subtitle>{visit ? `${visit.client_name} · consent given` : ''}</Subtitle>
      <RecorderPanel visitId={id} onSaved={(rid, uri) => toast(savedMessage(rid, uri))} />
      <Helper style={{ marginTop: space.lg }}>
        The recording uploads when there is signal. You can see it under Voice note records with its sync status.
      </Helper>
    </Screen>
  );
}

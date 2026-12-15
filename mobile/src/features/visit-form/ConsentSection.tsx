import { router } from 'expo-router';
import { ListRow, SectionHeader } from '@/components';
import { getConsent } from '@/db/repo';
import { useQuery } from '@/lib/useQuery';
import { progressOf } from './form';

/** Section 6. Consent status for this visit, with a shortcut to ask for any that is missing. */
export function ConsentSection({ visitId, clientId }: { visitId: string; clientId: string }) {
  const { data: rec } = useQuery(() => getConsent(visitId, 'RECORDING'), [visitId]);
  const { data: photo } = useQuery(() => getConsent(visitId, 'PHOTO'), [visitId]);
  const { data: video } = useQuery(() => getConsent(visitId, 'VIDEO'), [visitId]);
  const blur = !!(photo?.blur_faces || video?.blur_faces);
  return (
    <>
      <SectionHeader index={6} title="Consent" hint="Asked out loud, recorded here." status={progressOf([rec, photo ?? video].filter(Boolean).length, 2)} />
      <ListRow
        icon="🎙"
        title="Voice recording"
        subtitle={rec?.agreed ? 'Client agreed' : 'Not asked yet'}
        onPress={rec?.agreed ? undefined : () => router.push({ pathname: '/visit/[id]/consent', params: { id: visitId } })}
      />
      <ListRow
        icon="📷"
        title="Photos and video"
        subtitle={
          photo?.agreed || video?.agreed
            ? `Agreed: ${[photo?.agreed && 'photos', video?.agreed && 'video'].filter(Boolean).join(', ')}${blur ? ' · blur faces' : ''}`
            : 'Not asked yet'
        }
        onPress={() => router.push({ pathname: '/capture', params: { clientId, visitId } })}
      />
    </>
  );
}

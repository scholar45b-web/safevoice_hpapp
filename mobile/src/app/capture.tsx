import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, Checkbox, FloatingNav, Heading, Helper, MediaGrid, Screen, Subtitle, TextField, Title, useToast } from '@/components';
import { getClient, getConsent, listMediaForClient, saveRow } from '@/db/repo';
import type { MediaKind } from '@/db/types';
import { CaptureError, pickDocument, saveMedia, openCamera, type CapturedFile } from '@/features/media/capture';
import { nowIso } from '@/lib/ids';
import { useQuery } from '@/lib/useQuery';
import { color, font, radius, space } from '@/theme/tokens';

/**
 * Add photos, videos and observation documents straight into the client's file. Everything is saved on the
 * phone first and uploads when there is signal. Photos and videos of people need consent for this visit.
 */
export default function Capture() {
  const { clientId, visitId } = useLocalSearchParams<{ clientId: string; visitId?: string }>();
  const toast = useToast();
  const { data: client } = useQuery(() => getClient(clientId), [clientId]);
  const { data: media = [] } = useQuery(() => listMediaForClient(clientId), [clientId]);
  const { data: photoConsent } = useQuery(async () => (visitId ? getConsent(visitId, 'PHOTO') : null), [visitId]);
  const { data: videoConsent } = useQuery(async () => (visitId ? getConsent(visitId, 'VIDEO') : null), [visitId]);
  const [photos, setPhotos] = useState(false);
  const [videos, setVideos] = useState(false);
  const [blur, setBlur] = useState(false);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const consented = !!photoConsent?.agreed || !!videoConsent?.agreed;
  const blurFaces = !!(photoConsent?.blur_faces || videoConsent?.blur_faces);

  const saveConsent = async () => {
    if (!visitId) return;
    const at = nowIso();
    if (photos) await saveRow('consents', { visit_id: visitId, type: 'PHOTO', agreed: 1, agreed_at: at, blur_faces: blur ? 1 : 0 });
    if (videos) await saveRow('consents', { visit_id: visitId, type: 'VIDEO', agreed: 1, agreed_at: at, blur_faces: blur ? 1 : 0 });
    toast('Consent saved');
  };

  const add = async (kind: MediaKind, label: string, get: () => Promise<CapturedFile | null>) => {
    setError(null);
    setBusy(label);
    try {
      const file = await get();
      if (!file) return;
      const consent = kind === 'PHOTO' ? photoConsent : kind === 'VIDEO' ? videoConsent : null;
      await saveMedia({
        clientId,
        visitId: visitId ?? null,
        kind,
        file,
        caption: caption.trim() || null,
        blurFaces: kind !== 'DOCUMENT' && blurFaces,
        consentId: consent?.id ?? null,
      });
      setCaption('');
      toast(`${label} saved on this phone`);
    } catch (e) {
      setError(e instanceof CaptureError ? e.message : 'Could not save the file. Try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen overlay={<FloatingNav />}>
      <AppHeader action="Back" />
      <Title>Add to client file</Title>
      <Subtitle>{client ? `${client.full_name} · ${client.client_no ?? 'Pending ID'}` : ''}</Subtitle>

      <Heading>Photo and video consent</Heading>
      {!visitId ? (
        <Helper>Photos and videos of people need a visit today, so consent is recorded with it. Documents can be added any time.</Helper>
      ) : consented ? (
        <View style={styles.ok}>
          <Text style={styles.okText}>
            ✓ Agreed: {[photoConsent?.agreed && 'photos', videoConsent?.agreed && 'videos'].filter(Boolean).join(' and ')}
            {blurFaces ? ' · faces will be blurred' : ''}
          </Text>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.script}>
            “May I take photos or a short video of your home for your file? Only Hope Place staff will see them. If you
            like, I can blur faces.”
          </Text>
          <Checkbox checked={photos} onChange={setPhotos} label="The client agrees to photos." />
          <Checkbox checked={videos} onChange={setVideos} label="The client agrees to a video." />
          <Checkbox checked={blur} onChange={setBlur} label="Blur faces (client asked, or a child is in the picture)." />
          <Button label="Save consent" onPress={saveConsent} disabled={!photos && !videos} />
        </View>
      )}

      <Heading>Capture</Heading>
      <TextField label="Caption (optional)" value={caption} onChangeText={setCaption} placeholder="e.g. Kitchen roof leaking" />
      <View style={styles.actions}>
        <Button label="📷 Take photo" onPress={() => add('PHOTO', 'Photo', () => openCamera('photo'))} disabled={!photoConsent?.agreed} loading={busy === 'Photo'} />
        <Button label="🎬 Record video" onPress={() => add('VIDEO', 'Video', () => openCamera('video'))} disabled={!videoConsent?.agreed} loading={busy === 'Video'} />
        <Button label="📄 Photograph a paper form" variant="secondary" onPress={() => add('DOCUMENT', 'Document', () => openCamera('photo'))} loading={busy === 'Document'} />
        <Button label="📎 Attach a file (PDF, Word, picture)" variant="secondary" onPress={() => add('DOCUMENT', 'File', pickDocument)} loading={busy === 'File'} />
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Helper style={{ marginTop: space.sm }}>Saved on this phone first. Files upload when there is signal.</Helper>

      <Heading>Client file ({media.length})</Heading>
      <MediaGrid items={media} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.primaryTint, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  script: { fontFamily: font.story, fontSize: 17, lineHeight: 24, color: color.text, marginBottom: space.sm },
  ok: { backgroundColor: color.primaryTint, borderRadius: radius.sm, padding: space.md },
  okText: { fontFamily: font.medium, fontSize: 14, color: color.primary },
  actions: { gap: space.sm },
  error: { fontFamily: font.medium, fontSize: 13, color: color.danger, marginTop: space.sm },
});

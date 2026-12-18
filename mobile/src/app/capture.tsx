import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, Checkbox, FloatingNav, Heading, Helper, MediaGrid, Screen, Subtitle, TextField, Title, useToast } from '@/components';
import { getClient, getConsent, listMediaForClient, saveRow } from '@/db/repo';
import type { BlurRegion, Media, MediaKind } from '@/db/types';
import { BlurMarker } from '@/features/media/BlurMarker';
import { parseRegions } from '@/lib/blurRegions';
import { CaptureError, saveMedia, openCamera, type CapturedFile } from '@/features/media/capture';
import { nowIso } from '@/lib/ids';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * Add photos, videos and observation documents straight into the client's file. Everything is saved on the
 * phone first and uploads when there is signal. Photos and videos of people need consent for this visit.
 */
export default function Capture() {
  const { clientId, visitId, then } = useLocalSearchParams<{ clientId: string; visitId?: string; then?: string }>();
  const toast = useToast();
  const { data: client } = useQuery(() => getClient(clientId), [clientId]);
  const { data: media = [] } = useQuery(() => listMediaForClient(clientId), [clientId]);
  const { data: photoConsent } = useQuery(async () => (visitId ? getConsent(visitId, 'PHOTO') : null), [visitId]);
  const { data: videoConsent } = useQuery(async () => (visitId ? getConsent(visitId, 'VIDEO') : null), [visitId]);
  const { data: formConsent } = useQuery(async () => (visitId ? getConsent(visitId, 'FORM') : null), [visitId]);
  const [photos, setPhotos] = useState(false);
  const [videos, setVideos] = useState(false);
  const [blur, setBlur] = useState(false);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The photo whose faces are being marked (hand blur comes first, right after the photo is taken). */
  const [marking, setMarking] = useState<{ id: string; uri: string; regions: BlurRegion[] } | null>(null);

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
      const saved = await saveMedia({
        clientId,
        visitId: visitId ?? null,
        kind,
        file,
        caption: caption.trim() || null,
        blurFaces: kind !== 'DOCUMENT' && blurFaces,
        consentId: consent?.id ?? null,
      });
      setCaption('');
      if (kind === 'PHOTO' && blurFaces) setMarking({ ...saved, regions: [] });
      else toast(`${label} saved on this phone`);
    } catch (e) {
      setError(e instanceof CaptureError ? e.message : 'Could not save the file. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const saveBoxes = async (regions: BlurRegion[]) => {
    if (!marking) return;
    await saveRow('media', { id: marking.id, blur_regions: JSON.stringify(regions) });
    setMarking(null);
    toast(`Photo saved with ${regions.length} ${regions.length === 1 ? 'face' : 'faces'} blurred`);
  };

  const blurLater = () => {
    setMarking(null);
    toast('Photo saved. Faces will be blurred on the server after upload.');
  };

  const markAgain = (m: Media) => m.local_uri && setMarking({ id: m.id, uri: m.local_uri, regions: parseRegions(m.blur_regions) });

  return (
    <Screen
      overlay={<FloatingNav />}
      footer={
        then && visitId ? (
          <Button
            label="Continue to interview ›"
            onPress={() => router.replace({ pathname: '/visit/[id]/tool/[tool]', params: { id: visitId, tool: then } })}
          />
        ) : undefined
      }
    >
      <BlurMarker key={marking?.id ?? 'closed'} uri={marking?.uri ?? null} initial={marking?.regions} onSave={saveBoxes} onLater={blurLater} />
      <AppHeader action="Back" />
      <Title>{visitId ? 'House Visit' : 'Add to client file'}</Title>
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
          <View style={styles.form}>
            <Text style={styles.formTitle}>Full consent form</Text>
            <Text style={styles.formState}>
              {formConsent?.agreed ? '✓ Read and confirmed by the client' : `Not read yet. The client reads and confirms all of it first.`}
            </Text>
            <Button
              label={formConsent?.agreed ? 'Read the form again' : '📖 Read full consent form'}
              variant="secondary"
              onPress={() => router.push({ pathname: '/visit/[id]/consent-form', params: { id: visitId } })}
            />
          </View>
          <Checkbox checked={photos} onChange={setPhotos} label="The client agrees to photos." />
          <Checkbox checked={videos} onChange={setVideos} label="The client agrees to a video." />
          <Checkbox checked={blur} onChange={setBlur} label="Blur faces (client asked, or a child is in the picture)." />
          <Button label="Save consent" onPress={saveConsent} disabled={!formConsent?.agreed || (!photos && !videos)} />
          {!formConsent?.agreed && <Helper>Save opens after the client confirms the full form.</Helper>}
        </View>
      )}

      <Heading>Capture</Heading>
      <TextField label="Caption (optional)" value={caption} onChangeText={setCaption} placeholder="e.g. Kitchen roof leaking" />
      <View style={styles.actions}>
        <Button label="📷 Take photo" onPress={() => add('PHOTO', 'Photo', () => openCamera('photo'))} disabled={!photoConsent?.agreed} loading={busy === 'Photo'} />
        <Button label="🎬 Record video" onPress={() => add('VIDEO', 'Video', () => openCamera('video'))} disabled={!videoConsent?.agreed} loading={busy === 'Video'} />
        <Button label="📄 Photograph a paper form" variant="secondary" onPress={() => add('DOCUMENT', 'Document', () => openCamera('photo'))} loading={busy === 'Document'} />
        <Button
          label="📝 Interview forms"
          variant="secondary"
          onPress={() => (visitId ? router.push({ pathname: '/visit/[id]', params: { id: visitId } }) : router.push({ pathname: '/visits/pick', params: { next: 'form' } }))}
          accessibilityHint="Opens the home visit form with the SOP checklist"
        />
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Helper style={{ marginTop: space.sm }}>Saved on this phone first. Files upload when there is signal.</Helper>

      <Heading>Client file ({media.length})</Heading>
      <MediaGrid items={media} onMarkFaces={markAgain} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.primaryTint, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  script: { fontFamily: font.story, fontSize: fs(17), lineHeight: fs(24), color: color.text, marginBottom: space.sm },
  ok: { backgroundColor: color.primaryTint, borderRadius: radius.sm, padding: space.md },
  okText: { fontFamily: font.medium, fontSize: fs(14), color: color.primary },
  form: { backgroundColor: color.surface, borderRadius: radius.sm, padding: space.md, gap: space.xs, marginBottom: space.sm },
  formTitle: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  formState: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, marginBottom: space.xs },
  actions: { gap: space.sm },
  error: { fontFamily: font.medium, fontSize: fs(13), color: color.danger, marginTop: space.sm },
});

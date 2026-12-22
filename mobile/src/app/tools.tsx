import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader, Button, Checkbox, ClientPicker, ConfirmDialog, Heading, RecordingPill, Screen, Subtitle, TextField, Title, useToast } from '@/components';
import { enqueueRecording } from '@/features/decode/autoTranslate';
import { BlurMarker } from '@/features/media/BlurMarker';
import { CaptureError, openCamera, type CapturedFile } from '@/features/media/capture';
import { RecordConsentSheet } from '@/features/recording/RecordConsentSheet';
import { useVisitRecorder } from '@/features/recording/useVisitRecorder';
import { Catalogue } from '@/features/tools/Catalogue';
import { addInboxFile, addInboxRecording, assignInbox, readInbox, removeInboxItem, updateInboxItem, type InboxItem } from '@/features/tools/inbox';
import { useToolsConsent } from '@/features/tools/useToolsConsent';
import type { MediaKind } from '@/db/types';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * Tools (the House visit button in the menu): snap photos, videos and paper forms, and record voice with
 * transcription, before choosing a client. Everything lands in the catalogue below and goes into a client's
 * file at the end, under today's visit with them, which then opens its Home Visit Tools.
 */
export default function Tools() {
  const toast = useToast();
  const { staff } = useAuth();
  const { data: items = [], reload } = useQuery(readInbox, []);
  const { consent, set, reset } = useToolsConsent();
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [picking, setPicking] = useState(false);
  const [removing, setRemoving] = useState<InboxItem | null>(null);
  const [marking, setMarking] = useState<InboxItem | null>(null);
  const rec = useVisitRecorder(null, (id, uri) => {
    reload();
    toast(enqueueRecording(id, uri) ? 'Recording saved. Turning it into text now.' : 'Recording saved');
  }, { notice: true, persist: async (tmp, s) => addInboxRecording(tmp, s) });

  const snap = async (kind: MediaKind, label: string, mode: 'photo' | 'video') => {
    setBusy(label);
    try {
      const file: CapturedFile | null = await openCamera(mode);
      if (!file) return;
      const item = await addInboxFile(kind, file, caption.trim() || null);
      setCaption('');
      reload();
      if (kind === 'PHOTO' && consent.blurFaces) setMarking(item);
      else toast(`${label} added to the catalogue`);
    } catch (e) {
      toast(e instanceof CaptureError ? e.message : 'Could not save the file. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const assign = async (client: { id: string; full_name: string; address: string | null }) => {
    setPicking(false);
    const visitId = await assignInbox(client, staff?.id ?? null, consent);
    reset();
    toast(`${items.length} ${items.length === 1 ? 'item' : 'items'} saved to ${client.full_name}'s file`);
    router.replace({ pathname: '/visit/[id]/tools', params: { id: visitId } });
  };

  const needsPhoto = items.some((i) => i.kind === 'PHOTO') && !consent.photos;
  const needsVideo = items.some((i) => i.kind === 'VIDEO') && !consent.videos;

  return (
    <Screen
      header={rec.recording ? <RecordingPill seconds={rec.seconds} levels={rec.levels} onStop={rec.stop} /> : undefined}
      overlay={
        <>
          <RecordConsentSheet visible={asking} ask={false} onSkip={() => setAsking(false)} onConsent={() => (setAsking(false), set({ recording: true }), void rec.start())} />
        </>
      }
      footer={
        <Button
          label={items.length ? `Assign ${items.length} ${items.length === 1 ? 'item' : 'items'} to a client` : 'Assign to a client'}
          submit
          disabled={!items.length || rec.recording}
          onPress={() => (needsPhoto || needsVideo ? toast('Tick the client’s consent for photos and videos first.') : setPicking(true))}
        />
      }
    >
      <BlurMarker
        key={marking?.id ?? 'closed'}
        uri={marking?.uri ?? null}
        onSave={async (regions) => {
          if (marking) await updateInboxItem(marking.id, { blurRegions: regions });
          setMarking(null);
          reload();
        }}
        onLater={() => setMarking(null)}
      />
      <AppHeader action="Back" />
      <Title>Tools</Title>
      <Subtitle>Capture now, choose the client at the end.</Subtitle>

      <View style={styles.card}>
        <Text style={styles.script}>“May I take photos or a short video of your home for your file? Only Hope Place staff will see them.”</Text>
        <Checkbox checked={consent.photos} onChange={(v) => set({ photos: v })} label="The client agrees to photos." />
        <Checkbox checked={consent.videos} onChange={(v) => set({ videos: v })} label="The client agrees to a video." />
        <Checkbox checked={consent.blurFaces} onChange={(v) => set({ blurFaces: v })} label="Blur faces (client asked, or a child is in the picture)." />
      </View>

      <Heading>Capture</Heading>
      <TextField label="Caption (optional)" value={caption} onChangeText={setCaption} placeholder="e.g. Kitchen roof leaking" />
      <View style={styles.actions}>
        <Button label="📷 Take photo" onPress={() => snap('PHOTO', 'Photo', 'photo')} disabled={!consent.photos} loading={busy === 'Photo'} />
        <Button label="🎬 Record video" onPress={() => snap('VIDEO', 'Video', 'video')} disabled={!consent.videos} loading={busy === 'Video'} />
        <Button label="📄 Photograph a paper form" variant="secondary" onPress={() => snap('DOCUMENT', 'Form', 'photo')} loading={busy === 'Form'} />
        <Button label="🎙 Record voice" variant="secondary" onPress={() => setAsking(true)} disabled={rec.recording} />
      </View>

      <Heading>{`Catalogue (${items.length})`}</Heading>
      <Catalogue items={items} blur={consent.blurFaces} onRemove={setRemoving} />

      <ClientPicker visible={picking} onClose={() => setPicking(false)} onPick={assign} title="Whose file is this for?" />
      <ConfirmDialog
        visible={!!removing}
        title="Delete this item?"
        message="It is removed from this phone and can't be brought back."
        confirmLabel="Delete"
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing) await removeInboxItem(removing.id);
          setRemoving(null);
          reload();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm, marginBottom: space.md },
  script: { fontFamily: font.story, fontSize: fs(16), lineHeight: fs(23), color: color.text, marginBottom: space.xs },
  actions: { gap: space.sm, marginBottom: space.md },
});

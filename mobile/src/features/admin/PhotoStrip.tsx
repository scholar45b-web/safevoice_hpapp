import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Helper, useToast } from '@/components';
import { photosFor } from '@/db/adminRepo';
import { softDelete } from '@/db/repo';
import { CaptureError, openCamera, pickPhoto, saveMedia, type CapturedFile } from '@/features/media/capture';
import { pictureSource } from '@/lib/mediaSource';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * Photos of a donation or a drive: take one or pick from the gallery. They upload with the next sync,
 * like a caseworker's photos, and stay off caseworker phones.
 */
export function PhotoStrip({ eventId, donationId }: { eventId?: string; donationId?: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { data: photos = [] } = useQuery(() => photosFor({ eventId, donationId }), [eventId, donationId]);

  const add = async (get: () => Promise<CapturedFile | null>) => {
    setBusy(true);
    try {
      const file = await get();
      if (!file) return;
      await saveMedia({ clientId: null, visitId: null, eventId: eventId ?? null, donationId: donationId ?? null, kind: 'PHOTO', file, caption: null, blurFaces: false, consentId: null });
      toast('Photo added');
    } catch (e) {
      toast(e instanceof CaptureError ? e.message : 'Could not add the photo');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Photos{photos.length ? ` (${photos.length})` : ''}</Text>
      {photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {photos.map((p) => (
            <Pressable key={p.id} onLongPress={() => void softDelete('media', p.id).then(() => toast('Photo removed'))} accessibilityLabel="Photo. Long-press to remove">
              {pictureSource(p) ? (
                <Image source={pictureSource(p)!} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.remote]}>
                  <Text style={styles.remoteText}>{p.file_path ? 'On the server' : 'On another phone'}</Text>
                </View>
              )}
            </Pressable>
          ))}
        </ScrollView>
      )}
      <View style={styles.buttons}>
        <Button label="📷 Take photo" variant="secondary" onPress={() => add(() => openCamera('photo'))} loading={busy} style={styles.btn} />
        <Button label="Pick from gallery" variant="secondary" onPress={() => add(pickPhoto)} disabled={busy} style={styles.btn} />
      </View>
      {photos.length > 0 && <Helper>Long-press a photo to remove it.</Helper>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginVertical: space.md },
  title: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  row: { gap: space.sm },
  thumb: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: color.surfaceMuted },
  remote: { alignItems: 'center', justifyContent: 'center', padding: space.sm },
  remoteText: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: space.sm },
  btn: { flex: 1 },
});

import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Media } from '@/db/types';
import { color, font, radius, space } from '@/theme/tokens';

const ICON = { PHOTO: '📷', VIDEO: '🎬', DOCUMENT: '📄' } as const;
const LABEL = { PHOTO: 'Photo', VIDEO: 'Video', DOCUMENT: 'Document' } as const;

function status(m: Media): string {
  if (m.uploaded) return 'Synced';
  if (m.local_uri) return 'Waiting to upload';
  return 'On another phone';
}

/**
 * The client's file: photos, videos and observation documents. Photos with "blur faces" consent are always
 * shown blurred on screen. (This blurs the whole picture in the app; the stored file is not changed.)
 * Tap a picture for a full-size view. Videos and documents open from the office computer after sync.
 */
export function MediaGrid({ items }: { items: Media[] }) {
  const [open, setOpen] = useState<Media | null>(null);
  if (!items.length) return <Text style={styles.empty}>Nothing in the client’s file yet.</Text>;
  return (
    <View style={styles.grid}>
      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.viewer} onPress={() => setOpen(null)} accessibilityLabel="Close picture">
          {open?.local_uri && <Image source={{ uri: open.local_uri }} style={styles.full} resizeMode="contain" blurRadius={open.blur_faces ? 25 : 0} />}
          <Text style={styles.close}>Tap anywhere to close</Text>
        </Pressable>
      </Modal>
      {items.map((m) => {
        const canPreview = m.kind !== 'VIDEO' && !!m.local_uri && (m.kind === 'PHOTO' || /\.(jpg|png|heic|webp)$/i.test(m.local_uri));
        return (
          <Pressable
            key={m.id}
            style={styles.cell}
            onPress={canPreview ? () => setOpen(m) : undefined}
            accessibilityRole={canPreview ? 'button' : undefined}
            accessibilityLabel={`${LABEL[m.kind]}${m.caption ? `: ${m.caption}` : ''}. ${status(m)}${m.blur_faces ? '. Faces blurred' : ''}`}
          >
            {canPreview ? (
              <Image source={{ uri: m.local_uri! }} style={styles.thumb} blurRadius={m.blur_faces ? 25 : 0} />
            ) : (
              <View style={[styles.thumb, styles.placeholder]}>
                <Text style={styles.icon}>{ICON[m.kind]}</Text>
              </View>
            )}
            {!!m.blur_faces && <Text style={styles.badge}>Faces blurred</Text>}
            <Text style={styles.caption} numberOfLines={1}>
              {m.caption || LABEL[m.kind]}
            </Text>
            <Text style={styles.status}>{status(m)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontFamily: font.regular, fontSize: 13, color: color.textMuted, marginBottom: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginBottom: space.md },
  cell: { width: '30%', minHeight: 48 },
  thumb: { width: '100%', aspectRatio: 1, borderRadius: radius.sm, backgroundColor: color.toolCard },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 30 },
  badge: { position: 'absolute', top: 4, left: 4, backgroundColor: color.overlay, color: color.textOnPrimary, fontFamily: font.medium, fontSize: 10, paddingHorizontal: 4, borderRadius: 4 },
  viewer: { flex: 1, backgroundColor: color.text, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  full: { width: '100%', height: '85%' },
  close: { color: color.textOnPrimary, fontFamily: font.medium, fontSize: 14, marginTop: space.md },
  caption: { fontFamily: font.medium, fontSize: 12, color: color.text, marginTop: 4 },
  status: { fontFamily: font.regular, fontSize: 11, color: color.textMuted },
});

import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Media } from '@/db/types';
import { blurMode, parseRegions } from '@/lib/blurRegions';
import { pictureSource } from '@/lib/mediaSource';
import { BlurredPhoto } from './BlurredPhoto';
import { Button } from './Button';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { Icon } from './Icon';

const ICON = { PHOTO: '📷', VIDEO: '🎬', DOCUMENT: '📄' } as const;
const LABEL = { PHOTO: 'Photo', VIDEO: 'Video', DOCUMENT: 'Document' } as const;

function status(m: Media): string {
  if (m.uploaded) return 'Synced';
  if (m.local_uri) return 'Waiting to upload';
  if (m.file_path) return m.kind === 'PHOTO' && m.blur_faces && !m.blurred_at ? 'On the server · blurring' : 'On the server';
  return 'On another phone';
}

function blurLabel(m: Media): string {
  if (m.blurred_at) return 'Faces blurred';
  return blurMode(m) === 'regions' ? 'Faces marked' : 'Blur pending';
}

/**
 * The client's file: photos, videos and observation documents. Photos with "blur faces" consent are always
 * shown blurred on screen: the marked boxes in the full view, the whole picture in the grid and until faces
 * are marked. The phone's own file is not changed; the server burns the blur into its copy after upload.
 * Tap a picture for a full-size view. Videos and documents open from the office computer after sync.
 */
export function MediaGrid({ items, onMarkFaces }: { items: Media[]; onMarkFaces?: (m: Media) => void }) {
  const [open, setOpen] = useState<Media | null>(null);
  if (!items.length) return <Text style={styles.empty}>Nothing in the client’s file yet.</Text>;
  return (
    <View style={styles.grid}>
      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.viewer} onPress={() => setOpen(null)} accessibilityLabel="Close picture">
          {open?.local_uri ? (
            <View style={styles.full}>
              <BlurredPhoto uri={open.local_uri} regions={parseRegions(open.blur_regions)} whole={blurMode(open) === 'whole'} />
            </View>
          ) : open && pictureSource(open) ? (
            // The server's copy: any face blur is already burned into it.
            <Image source={pictureSource(open)!} style={styles.remoteFull} resizeMode="contain" />
          ) : null}
          {!!open && onMarkFaces && blurMode(open) !== 'none' && !open.blurred_at && (
            <Button
              label={blurMode(open) === 'regions' ? 'Change face boxes' : 'Mark faces to blur'}
              variant="soft"
              onPress={() => {
                setOpen(null);
                onMarkFaces(open);
              }}
            />
          )}
          <Text style={styles.close}>Tap anywhere else to close</Text>
        </Pressable>
      </Modal>
      {items.map((m) => {
        const source = pictureSource(m);
        const canPreview = !!source;
        return (
          <Pressable
            key={m.id}
            style={styles.cell}
            onPress={canPreview ? () => setOpen(m) : undefined}
            accessibilityRole={canPreview ? 'button' : undefined}
            accessibilityLabel={`${LABEL[m.kind]}${m.caption ? `: ${m.caption}` : ''}. ${status(m)}${m.blur_faces ? `. ${blurLabel(m)}` : ''}`}
          >
            {canPreview ? (
              <Image source={source} style={styles.thumb} blurRadius={m.blur_faces ? 25 : 0} />
            ) : (
              <View style={[styles.thumb, styles.placeholder]}>
                <Icon name={ICON[m.kind]} size={30} />
              </View>
            )}
            {m.kind !== 'DOCUMENT' && !!m.blur_faces && <Text style={styles.badge}>{blurLabel(m)}</Text>}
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
  empty: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, marginBottom: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginBottom: space.md },
  cell: { width: '30%', minHeight: 48 },
  thumb: { width: '100%', aspectRatio: 1, borderRadius: radius.sm, backgroundColor: color.toolCard },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: fs(30) },
  badge: { position: 'absolute', top: 4, left: 4, backgroundColor: color.overlay, color: color.textOnPrimary, fontFamily: font.medium, fontSize: fs(10), paddingHorizontal: 4, borderRadius: 4 },
  viewer: { flex: 1, backgroundColor: color.text, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  full: { width: '100%', maxHeight: '75%', justifyContent: 'center', marginBottom: space.md },
  remoteFull: { width: '100%', height: '75%', marginBottom: space.md },
  close: { color: color.textOnPrimary, fontFamily: font.medium, fontSize: fs(14), marginTop: space.md },
  caption: { fontFamily: font.medium, fontSize: fs(12), color: color.text, marginTop: 4 },
  status: { fontFamily: font.regular, fontSize: fs(11), color: color.textMuted },
});

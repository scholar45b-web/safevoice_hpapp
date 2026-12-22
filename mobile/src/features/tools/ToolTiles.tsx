import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components';
import { color, font, fs, radius, space, toolTile } from '@/theme/tokens';
import type { InboxKind } from './inbox';

export type TileLook = 'bold' | 'soft' | 'edge';
const TILES: { kind: InboxKind; label: string; icon: IconName }[] = [
  { kind: 'PHOTO', label: 'Photo', icon: '📷' },
  { kind: 'VIDEO', label: 'Video', icon: '🎬' },
  { kind: 'DOCUMENT', label: 'Paper form', icon: '📄' },
  { kind: 'AUDIO', label: 'Voice', icon: '🎙' },
];

/** The four big capture tiles at the top of the Tools page, each in its own colour. */
export function ToolTiles({ look, busy, recording, onPress }: { look: TileLook; busy: InboxKind | null; recording: boolean; onPress: (k: InboxKind) => void }) {
  return (
    <View style={styles.grid}>
      {TILES.map((t) => {
        const c = toolTile[t.kind];
        const off = (t.kind === 'AUDIO' && recording) || (busy !== null && busy !== t.kind);
        const bg = look === 'bold' ? c.fill : look === 'soft' ? c.tint : color.surface;
        const fg = look === 'bold' ? toolTile.on : color.text;
        return (
          <Pressable
            key={t.kind}
            onPress={() => onPress(t.kind)}
            disabled={off}
            style={({ pressed }) => [styles.tile, { backgroundColor: bg }, look === 'edge' && { borderColor: color.border, borderWidth: 1, borderBottomWidth: 5, borderBottomColor: c.fill }, (pressed || off) && styles.dim]}
            accessibilityRole="button"
            accessibilityLabel={t.kind === 'AUDIO' && recording ? 'Voice, recording now' : t.label}
          >
            {busy === t.kind ? (
              <ActivityIndicator color={fg} />
            ) : look === 'soft' ? (
              <View style={[styles.circle, { backgroundColor: c.fill }]}>
                <Icon name={t.icon} size={28} tint={toolTile.on} />
              </View>
            ) : (
              <Icon name={t.icon} size={look === 'edge' ? 38 : 34} tint={look === 'bold' ? toolTile.on : c.fill} />
            )}
            <Text style={[styles.label, { color: fg }]}>{t.kind === 'AUDIO' && recording ? 'Recording…' : t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginBottom: space.lg },
  tile: { width: '47%', flexGrow: 1, minHeight: 112, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.md, elevation: 2 },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.semibold, fontSize: fs(16) },
  dim: { opacity: 0.6 },
});

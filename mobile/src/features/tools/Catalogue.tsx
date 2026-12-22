import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { readRecordingText, useAutoTranslate } from '@/features/decode/autoTranslate';
import { formatDuration } from '@/lib/dates';
import { color, font, fs, radius, space } from '@/theme/tokens';
import type { InboxItem, InboxKind } from './inbox';

const GROUPS: { kind: InboxKind; title: string }[] = [
  { kind: 'PHOTO', title: 'Photos' },
  { kind: 'VIDEO', title: 'Videos' },
  { kind: 'DOCUMENT', title: 'Paper forms' },
  { kind: 'AUDIO', title: 'Voice recordings' },
];
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** What a recording's text looks like so far: the first words, or where turning it into text has got to. */
function useTranscript(id: string): string {
  const { status } = useAutoTranslate();
  const s = status(id);
  if (s?.step === 'transcribing') return `Turning into text… ${Math.round((s.progress ?? 0) * 100)}%`;
  if (s?.step === 'translating') return 'Turning into English…';
  if (s?.step === 'queued') return 'Waiting to turn into text';
  if (s?.step === 'failed') return 'Could not turn this into text';
  const t = readRecordingText(id);
  const words = t?.english || t?.segments?.map((x) => x.text).join(' ');
  return words ? `“${words.trim().slice(0, 90)}${words.length > 90 ? '…' : ''}”` : 'Text appears here once Whisper small is downloaded';
}

function Row({ item, n, blur, onRemove }: { item: InboxItem; n: number; blur: boolean; onRemove: () => void }) {
  const isPic = item.kind === 'PHOTO' || item.kind === 'DOCUMENT';
  const transcript = item.kind === 'AUDIO' ? <Transcript id={item.id} /> : null;
  return (
    <View style={styles.row}>
      {isPic ? (
        <Image source={{ uri: item.uri }} style={styles.thumb} blurRadius={blur && item.kind === 'PHOTO' && !item.blurRegions?.length ? 18 : 0} />
      ) : (
        <View style={[styles.thumb, styles.thumbIcon]}>
          <Text style={styles.thumbText}>{item.kind === 'VIDEO' ? '▶' : '🎙'}</Text>
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.title}>{`${n}. ${item.caption || (item.kind === 'AUDIO' ? `Recording · ${formatDuration(item.durationS ?? 0)}` : 'No caption')}`}</Text>
        <Text style={styles.meta}>
          {time(item.createdAt)}
          {item.kind === 'PHOTO' && item.blurRegions?.length ? ` · ${item.blurRegions.length} face${item.blurRegions.length === 1 ? '' : 's'} marked` : ''}
        </Text>
        {transcript}
      </View>
      <Pressable onPress={onRemove} style={styles.remove} accessibilityRole="button" accessibilityLabel={`Delete item ${n}`}>
        <Text style={styles.removeText}>✕</Text>
      </Pressable>
    </View>
  );
}

function Transcript({ id }: { id: string }) {
  return <Text style={styles.transcript}>{useTranscript(id)}</Text>;
}

function Thumb({ item, n, blur, onRemove }: { item: InboxItem; n: number; blur: boolean; onRemove: () => void }) {
  return (
    <View style={styles.cell}>
      {item.kind === 'VIDEO' ? (
        <View style={[styles.big, styles.thumbIcon]}>
          <Text style={styles.play}>▶</Text>
        </View>
      ) : (
        <Image source={{ uri: item.uri }} style={styles.big} blurRadius={blur && item.kind === 'PHOTO' && !item.blurRegions?.length ? 18 : 0} />
      )}
      <View style={styles.num}>
        <Text style={styles.numText}>{n}</Text>
      </View>
      <Pressable onPress={onRemove} style={styles.x} accessibilityRole="button" accessibilityLabel={`Delete ${item.kind.toLowerCase()} ${n}`}>
        <Text style={styles.xText}>✕</Text>
      </Pressable>
      <Text style={styles.cap} numberOfLines={1}>
        {item.caption || time(item.createdAt)}
      </Text>
    </View>
  );
}

/** Everything captured on the Tools page and not yet in a client's file, grouped by kind and numbered. */
export function Catalogue({ items, blur, onRemove }: { items: InboxItem[]; blur: boolean; onRemove: (item: InboxItem) => void }) {
  if (!items.length) return <Text style={styles.empty}>Nothing captured yet. Photos, videos, forms and recordings appear here.</Text>;
  return (
    <View style={styles.wrap}>
      {GROUPS.map((g) => {
        const list = items.filter((i) => i.kind === g.kind);
        if (!list.length) return null;
        return (
          <View key={g.kind} style={styles.group}>
            <Text style={styles.groupTitle}>{`${g.title} (${list.length})`}</Text>
            {g.kind === 'AUDIO' ? (
              list.map((item, i) => <Row key={item.id} item={item} n={i + 1} blur={blur} onRemove={() => onRemove(item)} />)
            ) : (
              <View style={styles.thumbs}>
                {list.map((item, i) => (
                  <Thumb key={item.id} item={item} n={i + 1} blur={blur} onRemove={() => onRemove(item)} />
                ))}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.lg },
  group: { gap: space.sm },
  groupTitle: { fontFamily: font.semibold, fontSize: fs(13), letterSpacing: 1, color: color.textMuted, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.sm },
  thumb: { width: 64, height: 64, borderRadius: radius.sm, backgroundColor: color.surfaceMuted },
  thumbIcon: { alignItems: 'center', justifyContent: 'center' },
  thumbText: { fontSize: fs(24), color: color.primary },
  body: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  transcript: { fontFamily: font.regular, fontSize: fs(13), color: color.text, marginTop: 2 },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: fs(18), color: color.textMuted },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cell: { width: 96 },
  big: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: color.surfaceMuted },
  play: { fontSize: fs(28), color: color.primary },
  num: { position: 'absolute', top: 4, left: 4, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: color.overlayStrong, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  numText: { fontFamily: font.bold, fontSize: fs(12), color: color.onOverlay },
  x: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  xText: { fontSize: fs(14), color: color.onOverlay, backgroundColor: color.overlayStrong, borderRadius: 11, width: 22, height: 22, textAlign: 'center', lineHeight: 22, overflow: 'hidden' },
  cap: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, marginTop: 2 },
  empty: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted },
});

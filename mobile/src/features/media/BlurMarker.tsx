import { useRef, useState } from 'react';
import { Modal, PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BlurredPhoto, Button } from '@/components';
import type { BlurRegion } from '@/db/types';
import { boxFromDrag } from '@/lib/blurRegions';
import { color, font, radius, space } from '@/theme/tokens';

interface Props {
  /** The photo to mark, or null when closed. */
  uri: string | null;
  initial?: BlurRegion[];
  /** Save the boxes drawn (blurred by hand). */
  onSave: (regions: BlurRegion[]) => void;
  /** Leave it to the server to find and blur faces after upload. */
  onLater: () => void;
}

/**
 * Hand blur: the caseworker drags a box over each face. Boxes show blurred straight away.
 * "Blur later" leaves the photo blurred whole in the app until the server has found and blurred the faces.
 */
export function BlurMarker({ uri, initial = [], onSave, onLater }: Props) {
  const [boxes, setBoxes] = useState<BlurRegion[]>(initial);
  const [draft, setDraft] = useState<BlurRegion | null>(null);
  const size = useRef({ width: 0, height: 0 });
  const start = useRef({ x: 0, y: 0 });

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        start.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
      },
      onPanResponderMove: (_e, g) => {
        const end = { x: start.current.x + g.dx, y: start.current.y + g.dy };
        setDraft(boxFromDrag(start.current, end, size.current.width, size.current.height));
      },
      onPanResponderRelease: (_e, g) => {
        const end = { x: start.current.x + g.dx, y: start.current.y + g.dy };
        const box = boxFromDrag(start.current, end, size.current.width, size.current.height);
        if (box) setBoxes((b) => [...b, box]);
        setDraft(null);
      },
      onPanResponderTerminate: () => setDraft(null),
    }),
  ).current;

  const n = boxes.length;
  return (
    <Modal visible={!!uri} animationType="slide" onRequestClose={onLater}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.body} scrollEnabled={false}>
        <Text style={styles.title}>Blur faces</Text>
        <Text style={styles.help}>Drag a box over each face. Boxes blur straight away. Faces of children must be covered.</Text>
        {!!uri && (
          <View {...pan.panHandlers} accessibilityLabel="Photo. Drag over a face to blur it">
            {/* Touches land on this wrapper, so drag points are measured from the photo's corner. */}
            <View pointerEvents="none">
              <BlurredPhoto uri={uri} regions={draft ? [...boxes, draft] : boxes} outline onSize={(s) => (size.current = s)} />
            </View>
          </View>
        )}
        <Text style={styles.count}>{n ? `${n} ${n === 1 ? 'face' : 'faces'} marked` : 'No faces marked yet'}</Text>
        <View style={styles.row}>
          <Button label="Undo last box" variant="secondary" disabled={!n} onPress={() => setBoxes((b) => b.slice(0, -1))} style={styles.half} />
          <Button label="Clear all" variant="secondary" disabled={!n} onPress={() => setBoxes([])} style={styles.half} />
        </View>
        <Button label={n ? `Save blur (${n})` : 'Save blur'} disabled={!n} onPress={() => onSave(boxes)} />
        <Button label="Blur later on the server" variant="soft" onPress={onLater} />
        <Text style={styles.note}>
          Blur later: the photo stays blurred whole on this phone. After upload the server finds the faces and blurs them; if it finds none, it
          blurs the whole photo.
        </Text>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  body: { padding: space.lg, gap: space.md },
  title: { fontFamily: font.semibold, fontSize: 22, color: color.text },
  help: { fontFamily: font.regular, fontSize: 14, color: color.textMuted },
  count: { fontFamily: font.medium, fontSize: 14, color: color.text },
  row: { flexDirection: 'row', gap: space.sm },
  half: { flex: 1 },
  note: { fontFamily: font.regular, fontSize: 12, color: color.textMuted, backgroundColor: color.footer, padding: space.md, borderRadius: radius.sm },
});

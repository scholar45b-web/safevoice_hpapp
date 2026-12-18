import { useEffect, useRef, useState } from 'react';
import { Image, Modal, PanResponder, StyleSheet, Text, View, type HostInstance, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurredPhoto, Button } from '@/components';
import type { BlurRegion } from '@/db/types';
import { boxFromDrag, fitPhoto } from '@/lib/blurRegions';
import { color, font, fs, space } from '@/theme/tokens';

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
 * The photo is fitted into the space between the text and the buttons, so every button stays on screen.
 * "Blur later" leaves the photo blurred whole in the app until the server has found and blurred the faces.
 */
export function BlurMarker({ uri, initial = [], onSave, onLater }: Props) {
  const insets = useSafeAreaInsets();
  const [boxes, setBoxes] = useState<BlurRegion[]>(initial);
  const [draft, setDraft] = useState<BlurRegion | null>(null);
  const [ratio, setRatio] = useState(0);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const photo = useRef<HostInstance>(null);
  // Where the photo sits on screen. Touches are read in screen points (pageX/pageY), which Android reports
  // reliably; locationX/Y can be measured from a different view and gave stretched boxes.
  const origin = useRef({ x: 0, y: 0 });
  const shown = useRef({ width: 0, height: 0 });
  const start = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (uri) Image.getSize(uri, (w, h) => setRatio(h > 0 ? w / h : 1), () => setRatio(1));
  }, [uri]);

  const fit = fitPhoto(ratio, area.width, area.height);
  shown.current = fit;
  const measure = () => photo.current?.measure((_x, _y, _w, _h, px, py) => (origin.current = { x: px, y: py }));
  const point = (pageX: number, pageY: number) => ({ x: pageX - origin.current.x, y: pageY - origin.current.y });
  const boxTo = (pageX: number, pageY: number) => boxFromDrag(start.current, point(pageX, pageY), shown.current.width, shown.current.height);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { pageX, pageY } = e.nativeEvent;
        start.current = point(pageX, pageY);
        // Measure again at each touch: the first measure can land while the screen is still sliding in.
        photo.current?.measure((_x, _y, _w, _h, px, py) => {
          origin.current = { x: px, y: py };
          start.current = point(pageX, pageY);
        });
      },
      onPanResponderMove: (_e, g) => setDraft(boxTo(g.moveX, g.moveY)),
      onPanResponderRelease: (_e, g) => {
        const box = boxTo(g.moveX || g.x0, g.moveY || g.y0);
        if (box) setBoxes((b) => [...b, box]);
        setDraft(null);
      },
      onPanResponderTerminate: () => setDraft(null),
    }),
  ).current;

  const onArea = (e: LayoutChangeEvent) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });
  const n = boxes.length;
  return (
    <Modal visible={!!uri} animationType="slide" onRequestClose={onLater} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.md }]}>
        <Text style={styles.title}>Blur faces</Text>
        <Text style={styles.help}>Drag a box over each face. Boxes blur straight away. Faces of children must be covered.</Text>
        <View style={styles.area} onLayout={onArea}>
          {!!uri && fit.width > 0 && (
            <View
              ref={photo}
              onLayout={measure}
              style={{ width: fit.width, height: fit.height }}
              accessibilityLabel="Photo. Drag over a face to blur it"
              {...pan.panHandlers}
            >
              <View pointerEvents="none">
                <BlurredPhoto uri={uri} regions={draft ? [...boxes, draft] : boxes} outline style={{ width: fit.width, height: fit.height }} />
              </View>
            </View>
          )}
        </View>
        <Text style={styles.count}>{n ? `${n} ${n === 1 ? 'face' : 'faces'} marked` : 'No faces marked yet'}</Text>
        <View style={styles.row}>
          <Button label="Undo last box" variant="secondary" disabled={!n} onPress={() => setBoxes((b) => b.slice(0, -1))} style={styles.half} />
          <Button label="Clear all" variant="secondary" disabled={!n} onPress={() => setBoxes([])} style={styles.half} />
        </View>
        <Button label={n ? `Save blur (${n})` : 'Save blur'} disabled={!n} onPress={() => onSave(boxes)} />
        <Button label="Blur later on the server" variant="soft" onPress={onLater} />
        <Text style={styles.note}>Blur later keeps the whole photo blurred on this phone until the server has blurred the faces.</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: space.lg, gap: space.sm },
  title: { fontFamily: font.semibold, fontSize: fs(22), color: color.text },
  help: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted },
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: font.medium, fontSize: fs(14), color: color.text },
  row: { flexDirection: 'row', gap: space.sm },
  half: { flex: 1 },
  note: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted },
});

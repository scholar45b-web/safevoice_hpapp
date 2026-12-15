import { useEffect, useState } from 'react';
import { Image, StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import type { BlurRegion } from '@/db/types';
import { color, radius } from '@/theme/tokens';

interface Props {
  uri: string;
  /** Boxes to blur, as fractions of the photo. */
  regions?: BlurRegion[];
  /** Blur the whole photo (faces not marked yet). */
  whole?: boolean;
  /** Draw an outline on each box, while marking. */
  outline?: boolean;
  style?: ViewStyle;
  /** Called with the size the photo is drawn at, for turning touches into boxes. */
  onSize?: (size: { width: number; height: number }) => void;
}

const BLUR = 40;

/**
 * A photo drawn at its own shape (no cropping), so box fractions line up with what the caseworker sees.
 * Each box shows a heavily blurred copy of that part of the photo. The stored file on the phone is unchanged;
 * the server burns the blur into its copy.
 */
export function BlurredPhoto({ uri, regions = [], whole, outline, style, onSize }: Props) {
  const [ratio, setRatio] = useState(1);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    Image.getSize(uri, (w, h) => h > 0 && setRatio(w / h), () => setRatio(1));
  }, [uri]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
    onSize?.({ width, height });
  };

  return (
    <View style={[styles.wrap, { aspectRatio: ratio }, style]} onLayout={onLayout}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="stretch" blurRadius={whole ? 25 : 0} />
      {!whole &&
        size.width > 0 &&
        regions.map((r, i) => (
          <View
            key={i}
            style={[
              styles.patch,
              { left: r.x * size.width, top: r.y * size.height, width: r.w * size.width, height: r.h * size.height },
              outline && styles.outline,
            ]}
          >
            <Image
              source={{ uri }}
              resizeMode="stretch"
              blurRadius={BLUR}
              style={{ position: 'absolute', left: -r.x * size.width, top: -r.y * size.height, width: size.width, height: size.height }}
            />
            <View style={styles.veil} />
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', borderRadius: radius.sm, overflow: 'hidden', backgroundColor: color.toolCard },
  patch: { position: 'absolute', overflow: 'hidden' },
  outline: { borderWidth: 2, borderColor: color.warning },
  // A light veil on top, so a face never shows through a weak blur on older phones.
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color.overlay },
});

import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TurboModuleRegistry, View } from 'react-native';
import type { WebView as WebViewType, WebViewMessageEvent } from 'react-native-webview';
import type { Pin } from '@/lib/maps';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { pinMapHtml } from './pinMapHtml';

interface Props {
  pin: Pin | null;
  /** Called when the caseworker taps the map or drags the pin. */
  onChange: (pin: Pin) => void;
}

/** OpenStreetMap tiles identify the app, as the tile servers' usage policy asks. */
// Loaded only when the app was built with the map package; an older build shows a note instead of crashing.
const hasWebView = !!TurboModuleRegistry.get('RNCWebViewModule');
type ObjWebView = WebViewType<object>; // the class defaults extra props to undefined, which React 19 reads as none
const Web: typeof WebViewType<object> | null = hasWebView
  ? (require('react-native-webview') as typeof import('react-native-webview')).WebView
  : null;

const USER_AGENT = 'SafeVoice/1.0 (Hope Place caseworker prototype)';

/**
 * A map to check the pin is on the right house, and to move it with a tap or a drag.
 * Needs internet for the map tiles; the pin itself still works offline from GPS or typed numbers.
 */
export function PinMap({ pin, onChange }: Props) {
  const ref = useRef<ObjWebView>(null);
  const [failed, setFailed] = useState(false);
  // Build the page once; later pin changes are pushed in, so the map doesn't reload and lose its zoom.
  const html = useMemo(() => pinMapHtml(pin, color.primary), []); // eslint-disable-line react-hooks/exhaustive-deps
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    const key = pin ? `${pin.latitude},${pin.longitude}` : null;
    if (key === lastSent.current) return; // the map itself sent this one
    lastSent.current = key;
    ref.current?.injectJavaScript(pin ? `window.setPin(${pin.latitude}, ${pin.longitude}); true;` : 'window.clearPin(); true;');
  }, [pin]);

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const { lat, lng } = JSON.parse(e.nativeEvent.data) as { lat: number; lng: number };
      const next = { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) };
      lastSent.current = `${next.latitude},${next.longitude}`;
      onChange(next);
    } catch {
      // Ignore anything that isn't a pin.
    }
  };

  if (!Web) return <Text style={styles.hint}>This copy of the app has no map yet. Install the newest SafeVoice Dev to see it.</Text>;

  return (
    <View>
      <View style={styles.frame} accessibilityLabel="Map. Tap to place the pin, or drag the pin to move it.">
        <Web
          ref={ref}
          source={{ html }}
          originWhitelist={['*']}
          userAgent={USER_AGENT}
          onMessage={onMessage}
          onError={() => setFailed(true)}
          nestedScrollEnabled
          setSupportMultipleWindows={false}
          style={styles.web}
        />
      </View>
      <Text style={styles.hint}>
        {failed ? 'The map needs internet. The pin still saves from GPS or typed coordinates.' : 'Tap the map to place the pin, or drag the pin to move it.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 260, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: color.border },
  web: { flex: 1, backgroundColor: color.surface },
  hint: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted, marginTop: space.xs },
});

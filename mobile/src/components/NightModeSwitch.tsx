import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { color, font, fs, scheme, SCHEME_KEY, space, touch } from '@/theme/tokens';
import { Icon } from './Icon';

/** Day or night colours. Saved on this phone; the new colours show the next time SafeVoice opens. */
export function NightModeSwitch() {
  const [night, setNight] = useState(scheme === 'dark');
  const changed = night !== (scheme === 'dark');
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Icon name={night ? 'moon' : 'sun'} size={22} />
        <Text style={styles.title}>Night mode</Text>
        <Switch
          value={night}
          onValueChange={(v) => {
            setNight(v);
            void SecureStore.setItemAsync(SCHEME_KEY, v ? 'dark' : 'light');
          }}
          trackColor={{ true: color.primary, false: color.border }}
          accessibilityLabel="Night mode"
        />
      </View>
      {changed && <Text style={styles.note}>Close SafeVoice from your recent apps and open it again to switch.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  title: { flex: 1, fontFamily: font.medium, fontSize: fs(15), color: color.text },
  note: { fontFamily: font.regular, fontSize: fs(13), color: color.primary },
});

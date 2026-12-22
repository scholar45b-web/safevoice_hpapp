import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { currentServer, testServer, USB_URL } from '@/api/serverAddress';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

/** On the sign-in screen: red until the phone has a server that answers, then green. Tap to change it. */
export function ServerStatusBox() {
  const [url, setUrl] = useState(currentServer());
  const [ok, setOk] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      const u = currentServer();
      setUrl(u);
      setOk(null);
      if (u) void testServer(u).then(setOk);
    }, []),
  );
  const good = ok === true;
  const title = !url ? 'Not connected to a server' : ok === null ? 'Checking the server…' : good ? 'Connected' : 'Server not answering';
  const sub = !url ? 'Tap to connect' : `${url === USB_URL ? 'USB cable' : url}${good ? ' · server answered' : ' · tap to fix'}`;
  return (
    <Pressable
      onPress={() => router.push('/connect-server')}
      style={({ pressed }) => [styles.box, good ? styles.good : styles.bad, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
    >
      <Text style={styles.icon}>{good ? '✅' : '🖥️'}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: good ? color.success : color.danger }]}>{title}</Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min + 12, padding: space.md, borderRadius: radius.md, borderWidth: 2, backgroundColor: color.surface, marginBottom: space.lg },
  good: { borderColor: color.success },
  bad: { borderColor: color.danger },
  icon: { fontSize: fs(18) },
  title: { fontFamily: font.semibold, fontSize: fs(15) },
  sub: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  chev: { fontFamily: font.semibold, fontSize: fs(22), color: color.textMuted },
});

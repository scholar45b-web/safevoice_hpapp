import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { color, font, fs } from '@/theme/tokens';

/** Splash (wireframe p30): brand for a moment, then login or the dashboard. Task 3 fix: missing splash screen. */
export default function Splash() {
  const { status } = useAuth();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 1000);
    return () => clearTimeout(t);
  }, []);
  if (shown && status !== 'loading') return <Redirect href={status === 'signedIn' ? '/dashboard' : '/login'} />;
  return (
    <View style={styles.wrap}>
      <Image source={require('../../assets/splash-icon.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.brand}>SafeVoice</Text>
      <Text style={styles.sub}>Hope Place Kuching</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: color.primaryTint, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 96, height: 96, marginBottom: 16 },
  brand: { fontFamily: font.bold, fontSize: fs(32), color: color.primary },
  sub: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted, marginTop: 4 },
});

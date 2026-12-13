import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader, Screen, Tile } from '@/components';
import { color, font, space, touch } from '@/theme/tokens';

/** Wireframes p2, p28, p29. Five tools in the worker's own words; Schedule is largest because it starts the day. */
export default function Dashboard() {
  const { staff } = useAuth();
  return (
    <Screen
      footer={
        <Pressable
          onPress={() => router.push('/workspace')}
          style={styles.footer}
          accessibilityRole="button"
          accessibilityLabel={`${staff?.name ?? 'Your'} workspace and profile`}
        >
          <Text style={styles.footerText}>
            {staff?.name ?? 'Staff'} · {staff?.role === 'ADMIN' ? 'Admin' : 'Field officer'}
          </Text>
          <Text style={styles.footerLink}>My workspace ›</Text>
        </Pressable>
      }
    >
      <AppHeader />
      <Tile label="Schedule" size="large" onPress={() => router.push('/schedule')} />
      <View style={styles.grid}>
        <Tile label="House visit" onPress={() => router.push({ pathname: '/visits/pick', params: { next: 'tools' } })} />
        <Tile label="Forms" onPress={() => router.push({ pathname: '/visits/pick', params: { next: 'form' } })} />
      </View>
      <View style={styles.grid}>
        <Tile label="Client database" onPress={() => router.push('/clients')} />
        <Tile label={'Voice note\ntranscript\nrecords'} onPress={() => router.push('/voice-notes')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: space.xl, marginTop: space.xl, paddingHorizontal: space.lg },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: touch.min },
  footerText: { fontFamily: font.regular, fontSize: 13, color: color.text },
  footerLink: { fontFamily: font.semibold, fontSize: 13, color: color.primary },
});

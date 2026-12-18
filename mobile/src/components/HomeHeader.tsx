import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { Avatar } from './Avatar';

/** Big SafeVoice title with a caps line under it ("TODAY · FRI 18 DEC") and the caseworker's initials. */
export function HomeHeader({ line }: { line: string }) {
  const { staff } = useAuth();
  const name = staff?.name ?? 'Staff';
  return (
    <View style={styles.card}>
      <View style={{ flex: 1 }}>
        <Text style={styles.brand} accessibilityRole="header">
          SafeVoice
        </Text>
        <Text style={styles.line}>{line}</Text>
      </View>
      <Pressable
        onPress={() => router.push('/workspace')}
        hitSlop={8}
        style={styles.avatar}
        accessibilityRole="button"
        accessibilityLabel={`${name}: workspace and profile`}
      >
        <Avatar name={name} size={56} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.lg,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  brand: { fontFamily: font.bold, fontSize: fs(30), color: color.primary },
  line: { fontFamily: font.semibold, fontSize: fs(13), letterSpacing: 2, color: color.textMuted, marginTop: 2 },
  avatar: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
});

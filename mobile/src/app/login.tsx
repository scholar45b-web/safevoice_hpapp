import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { Button, ConfirmDialog, Screen, Subtitle, TextField, Title } from '@/components';
import { apiConfigured } from '@/api/client';
import { needsFirstSetup } from '@/features/decode/modelSetup';
import { color, font, fs, space, touch } from '@/theme/tokens';

/** The first sign-in on a phone opens the setup steps; every later sign-in goes straight in. */
async function afterLogin() {
  router.replace((await needsFirstSetup().catch(() => false)) ? '/first-setup' : '/dashboard');
}

/** Wireframe p1. */
export default function Login() {
  const { signIn, signInDemo } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [help, setHelp] = useState<null | 'forgot' | 'account'>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      await afterLogin();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not log in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen banner={false} contentStyle={{ paddingTop: space.lg }}>
      <Text style={styles.brand}>SafeVoice</Text>
      <View style={styles.logo} />
      <Title>Log in</Title>
      <Subtitle>Use your staff account to access SafeVoice.</Subtitle>
      <TextField
        label="Staff email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="name@hopeplace.org"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!show}
        autoComplete="password"
        error={error}
        onSubmitEditing={submit}
        right={
          <Pressable onPress={() => setShow(!show)} style={styles.show} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'}>
            <Text style={styles.link}>{show ? 'Hide' : 'Show'}</Text>
          </Pressable>
        }
      />
      <Button label="Log in" onPress={submit} loading={busy} disabled={!email || !password} />
      <Pressable onPress={() => setHelp('forgot')} style={styles.center}>
        <Text style={styles.link}>Forgot password?</Text>
      </Pressable>
      <Pressable onPress={() => setHelp('account')} style={styles.center}>
        <Text style={styles.small}>
          Don&apos;t have an account? <Text style={styles.link}>Request one</Text>
        </Text>
      </Pressable>

      <View style={styles.note}>
        <Text style={styles.noteTitle}>Before heading into the field</Text>
        <Text style={styles.noteText}>Connect to the internet to log in. Once signed in, your field tools work offline.</Text>
      </View>

      <Pressable
        onPress={async () => {
          await signInDemo();
          await afterLogin();
        }}
        style={styles.center}
        accessibilityHint="Opens the app with sample clients stored only on this phone"
      >
        <Text style={styles.link}>{apiConfigured() ? 'Try the demo without a server' : 'Server not set up: open the offline demo'}</Text>
      </Pressable>
      <Pressable
        onPress={async () => {
          await signInDemo('ADMIN');
          await afterLogin();
        }}
        style={styles.center}
        accessibilityHint="Opens the office admin's side with sample data stored only on this phone"
      >
        <Text style={styles.link}>Try the admin demo</Text>
      </Pressable>

      <ConfirmDialog
        visible={help !== null}
        title={help === 'forgot' ? 'Reset your password' : 'New staff account'}
        message={
          help === 'forgot'
            ? 'Ask the Hope Place office admin to reset your password. You need the internet to log in again.'
            : 'Staff accounts are created by the Hope Place office so client records stay private. Ask your supervisor for an account.'
        }
        confirmLabel="OK"
        cancelLabel="Close"
        onConfirm={() => setHelp(null)}
        onCancel={() => setHelp(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { fontFamily: font.semibold, fontSize: fs(16), color: color.primary },
  logo: { width: 96, height: 96, borderRadius: 48, backgroundColor: color.primary, alignSelf: 'center', marginVertical: space.xl },
  show: { minHeight: touch.min, justifyContent: 'center', paddingLeft: space.md },
  link: { fontFamily: font.semibold, fontSize: fs(13), color: color.primary },
  small: { fontFamily: font.regular, fontSize: fs(13), color: color.text },
  center: { alignItems: 'center', minHeight: touch.min, justifyContent: 'center' },
  note: { borderTopWidth: 1, borderTopColor: color.divider, marginTop: space.xl, paddingTop: space.lg },
  noteTitle: { fontFamily: font.semibold, fontSize: fs(13), color: color.text },
  noteText: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, marginTop: 4 },
});

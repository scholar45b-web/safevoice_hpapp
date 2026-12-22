import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, Helper, RadioList, Screen, Subtitle, TextField, Title } from '@/components';
import { currentServer, normalizeServer, saveServerAddress, testServer, USB_URL } from '@/api/serverAddress';
import { syncNow } from '@/sync/engine';
import { color, font, fs, space } from '@/theme/tokens';

const BUILT_IN = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

const MODES = [
  { value: 'usb', title: 'USB cable', sub: 'Phone plugged into the laptop' },
  { value: 'wifi', title: 'Same Wi-Fi', sub: 'Type the address the laptop shows' },
];

/** Point the phone at the SafeVoice server on the laptop: USB cable or a Wi-Fi address, then Test. */
export default function ConnectServer() {
  const saved = currentServer();
  const [mode, setMode] = useState(saved && saved !== USB_URL ? 'wifi' : 'usb');
  const [typed, setTyped] = useState(saved && saved !== USB_URL ? saved : '');
  const [state, setState] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const url = mode === 'usb' ? USB_URL : normalizeServer(typed);

  const test = async () => {
    if (!url) return;
    setState('testing');
    setState((await testServer(url)) ? 'ok' : 'fail');
  };
  const save = async () => {
    await saveServerAddress(url);
    void syncNow().catch(() => {});
    router.back();
  };

  return (
    <Screen footer={<Button label="Save and go back" onPress={save} disabled={!url || state !== 'ok'} />}>
      <AppHeader showBack noHome />
      <Title>Connect to server</Title>
      <Subtitle>Start the server on the laptop first: double-click start-safevoice-server.</Subtitle>
      <RadioList label="How is this phone linked to the laptop?" options={MODES} value={mode} onChange={(m) => (setMode(m), setState('idle'))} />
      {mode === 'wifi' && (
        <TextField
          label="Wi-Fi address"
          value={typed}
          onChangeText={(t) => (setTyped(t), setState('idle'))}
          placeholder="http://192.168.1.23:4000"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          helper="Copy it from the laptop's SafeVoice window. The phone and laptop must be on the same Wi-Fi."
        />
      )}
      <Button label="Test connection" variant="secondary" onPress={test} loading={state === 'testing'} disabled={!url} />
      <View style={styles.result} accessibilityLiveRegion="polite">
        {state === 'ok' && <Text style={[styles.msg, styles.ok]}>✓ Server answered. Tap Save, then sign in.</Text>}
        {state === 'fail' && (
          <Text style={[styles.msg, styles.bad]}>
            {mode === 'usb'
              ? 'No answer over USB. Check the laptop window says READY, the cable is in, then run the start file again so it links the phone.'
              : 'No answer at that address. Check both are on the same Wi-Fi and the laptop window says READY.'}
          </Text>
        )}
      </View>
      {!!saved && <Helper>{`In use until you tap Save: ${saved === USB_URL ? 'USB cable' : saved}${saved === BUILT_IN ? ' (built into this copy of the app)' : ''}`}</Helper>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: { minHeight: 48, marginTop: space.md },
  msg: { fontFamily: font.semibold, fontSize: fs(15), lineHeight: fs(21) },
  ok: { color: color.success },
  bad: { color: color.danger },
});

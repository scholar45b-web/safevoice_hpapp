import { requestRecordingPermissionsAsync } from 'expo-audio';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Subtitle, Title } from '@/components';
import { color, font, fs, radius, space } from '@/theme/tokens';

type State = 'ask' | 'allowed' | 'later' | 'denied';
const LINE: Record<State, string> = {
  ask: '',
  allowed: 'Allowed',
  later: 'Not now: SafeVoice will ask again the first time you use it.',
  denied: 'Not allowed: SafeVoice will ask again the first time you use it.',
};

const ITEMS = [
  { key: 'camera', title: 'Camera', why: 'Photos and videos for the client’s file, only after the client agrees.', request: ImagePicker.requestCameraPermissionsAsync },
  { key: 'mic', title: 'Microphone', why: 'Recording interviews, only after the client agrees.', request: requestRecordingPermissionsAsync },
] as const;

/** Last first sign-in step. "Not now" asks nothing; the camera and recorder still ask Android when first used. */
export function PermissionsStep() {
  const [state, setState] = useState<Record<string, State>>({ camera: 'ask', mic: 'ask' });
  const set = (k: string, s: State) => setState((v) => ({ ...v, [k]: s }));

  return (
    <>
      <Title>Camera and microphone</Title>
      <Subtitle>SafeVoice needs these for visit photos and recordings. You can say not now.</Subtitle>
      {ITEMS.map((it) => (
        <View key={it.key} style={styles.box}>
          <Text style={styles.title}>{it.title}</Text>
          <Text style={styles.why}>{it.why}</Text>
          {state[it.key] === 'ask' ? (
            <View style={styles.row}>
              <Button label="Allow" style={styles.btn} onPress={async () => set(it.key, (await it.request()).granted ? 'allowed' : 'denied')} />
              <Button label="Not now" variant="secondary" style={styles.btn} onPress={() => set(it.key, 'later')} />
            </View>
          ) : (
            <Text style={[styles.why, state[it.key] === 'allowed' && styles.ok]}>{LINE[state[it.key]]}</Text>
          )}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm, marginBottom: space.md },
  title: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  why: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  ok: { color: color.primary, fontFamily: font.medium },
  row: { flexDirection: 'row', gap: space.sm },
  btn: { flex: 1 },
});

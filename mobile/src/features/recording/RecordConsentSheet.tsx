import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Checkbox, Helper, Sheet } from '@/components';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { useSoundTest } from './useSoundTest';

const SCRIPT =
  '“I would like to record our talk so I don’t miss anything. Only Hope Place staff can hear it. It stays locked on this phone until it is sent to the office. You can say stop at any time and I will stop.”';

/**
 * Opens over the interview form: first asks whether to record, then shows the consent script, two ticks and a
 * 5-second sound test. "Client consents being recorded" closes it and starts the recording.
 */
export function RecordConsentSheet({
  visible,
  onConsent,
  onSkip,
  ask = true,
}: {
  visible: boolean;
  onConsent: () => void;
  onSkip: () => void;
  /** false: go straight to the consent (the worker already chose to record). */
  ask?: boolean;
}) {
  const [step, setStep] = useState<'ask' | 'consent'>(ask ? 'ask' : 'consent');
  const [explained, setExplained] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const test = useSoundTest();
  const testLabel = {
    idle: '🎙 Test recording sound (5 seconds)',
    recording: `Recording test… ${test.left}`,
    playing: 'Playing the test back…',
    done: '🎙 Test again',
    failed: '🎙 Try the test again',
  }[test.step];

  return (
    <Sheet visible={visible} title={step === 'ask' ? 'Record this interview?' : 'Consent and use of recording'} onClose={onSkip} scroll>
      {step === 'ask' ? (
        <View style={styles.gap}>
          <Body>The recording runs in the background while you fill in the interview form.</Body>
          <Button label="Yes, ask the client" onPress={() => setStep('consent')} />
          <Button label="No, just the form" variant="secondary" onPress={onSkip} />
        </View>
      ) : (
        <View style={styles.gap}>
          <Helper>Read this to the client in their language.</Helper>
          <View style={styles.script}>
            <Text style={styles.scriptText}>{SCRIPT}</Text>
          </View>
          <Checkbox checked={explained} onChange={setExplained} label="I explained why we record and who can hear it." />
          <Checkbox checked={agreed} onChange={setAgreed} label="The client said yes to being recorded today." />
          <Button label={testLabel} variant="soft" onPress={test.run} loading={test.step === 'playing'} />
          {test.step === 'recording' && <View style={[styles.meter, { width: `${Math.round(10 + test.level * 90)}%` }]} />}
          {test.step === 'done' && <Helper>If you couldn't hear the client clearly, move the phone closer to them.</Helper>}
          {test.step === 'failed' && <Helper>The test couldn't record. Check the microphone permission and try again.</Helper>}
          <Button
            label="Client consents being recorded"
            submit
            onPress={onConsent}
            disabled={!explained || !agreed || test.step === 'recording' || test.step === 'playing'}
          />
          <Button label="Client says no" variant="secondary" onPress={onSkip} />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space.md, paddingBottom: space.sm },
  script: { backgroundColor: color.toolCard, borderRadius: radius.sm, padding: space.lg },
  scriptText: { fontFamily: font.story, fontSize: fs(17), lineHeight: fs(25), color: color.toolCardText },
  meter: { height: 8, borderRadius: 4, backgroundColor: color.submit },
});

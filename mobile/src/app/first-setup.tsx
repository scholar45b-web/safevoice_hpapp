import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Button, Screen } from '@/components';
import { setModelId } from '@/features/decode/decode';
import { markFirstSetupDone, startSetup } from '@/features/decode/modelSetup';
import { defaultModelId } from '@/features/decode/models';
import { onDeviceSupported } from '@/features/decode/onDevice';
import { phoneMemory } from '@/features/decode/phone';
import { ModelPickStep, SKIP } from '@/features/onboarding/ModelPickStep';
import { PermissionsStep } from '@/features/onboarding/PermissionsStep';
import { setWorkFocus, WorkFocusStep, type WorkFocus } from '@/features/onboarding/WorkFocusStep';
import { color, font, fs, space } from '@/theme/tokens';

const STEPS = ['focus', 'ai', 'permissions'] as const;

/** Shown after the first sign-in on a phone: main work, phone AI, then camera and microphone. */
export default function FirstSetup() {
  const [step, setStep] = useState(0);
  const [focus, setFocus] = useState<WorkFocus | null>(null);
  const [model, setModel] = useState<string | null>(() => (onDeviceSupported() ? defaultModelId(phoneMemory()) : SKIP));
  const [busy, setBusy] = useState(false);
  const at = STEPS[step];
  const last = step === STEPS.length - 1;

  const next = async () => {
    setBusy(true);
    try {
      if (at === 'focus' && focus) await setWorkFocus(focus);
      if (at === 'ai' && model && model !== SKIP) {
        await setModelId(model);
        void startSetup(); // keeps downloading while the caseworker goes on
      }
      if (last) {
        await markFirstSetupDone();
        router.replace('/dashboard');
      } else setStep(step + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      banner={false}
      footer={
        <>
          <Button label={last ? 'Start using SafeVoice' : 'Continue'} onPress={next} loading={busy} disabled={(at === 'focus' && !focus) || (at === 'ai' && !model)} />
          {step > 0 && <Button label="Back" variant="secondary" onPress={() => setStep(step - 1)} />}
        </>
      }
    >
      <Text style={styles.step}>{`Step ${step + 1} of ${STEPS.length}`}</Text>
      {at === 'focus' && <WorkFocusStep value={focus} onChange={setFocus} />}
      {at === 'ai' && <ModelPickStep value={model} onChange={setModel} />}
      {at === 'permissions' && <PermissionsStep />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted, marginBottom: space.sm },
});

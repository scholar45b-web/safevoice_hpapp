import { Text } from 'react-native';
import { ChoiceCard, Helper, Subtitle, Title } from '@/components';
import { BIG_MODEL_RAM, bundleSize, canDownload, MODELS } from '@/features/decode/models';
import { onDeviceSupported } from '@/features/decode/onDevice';
import { phoneMemory, phoneMemoryLabel } from '@/features/decode/phone';
import { color, font, fs } from '@/theme/tokens';

export const SKIP = 'none';

/**
 * Local AI pick at first sign-in. Every size comes with Whisper speech to text, so recordings turn into
 * English on the phone whichever size is chosen. Mesolitica is listed first as the recommended one.
 */
export function ModelPickStep({ value, onChange }: { value: string | null; onChange: (id: string) => void }) {
  const ram = phoneMemory();
  if (!onDeviceSupported()) {
    return (
      <>
        <Title>Phone AI</Title>
        <Text style={{ fontFamily: font.regular, fontSize: fs(14), color: color.text }}>
          This copy of the app can’t run AI on the phone. Install the SafeVoice APK to use it; everything else works here.
        </Text>
      </>
    );
  }
  return (
    <>
      <Title>Choose the phone AI</Title>
      <Subtitle>It turns recordings into English on this phone, with no signal needed. Each size includes speech to text.</Subtitle>
      {MODELS.map((m) => {
        const ready = canDownload(m);
        const tooBig = m.mb >= 1000 && ram != null && ram < BIG_MODEL_RAM * 0.9;
        return (
          <ChoiceCard
            key={m.id}
            title={m.label}
            badge={m.recommended ? 'Recommended' : undefined}
            detail={ready ? `${bundleSize(m)} with speech to text${tooBig ? ' · may be slow on this phone' : ''}` : 'Not ready to download yet'}
            selected={value === m.id}
            disabled={!ready}
            onPress={() => onChange(m.id)}
          />
        );
      })}
      <ChoiceCard title="Not now" detail="You can download it later in Profile › Translator." selected={value === SKIP} onPress={() => onChange(SKIP)} />
      <Helper>{`${phoneMemoryLabel() ? `This phone has about ${phoneMemoryLabel()} of RAM. ` : ''}The download uses Wi-Fi and keeps going while you use the app.`}</Helper>
    </>
  );
}

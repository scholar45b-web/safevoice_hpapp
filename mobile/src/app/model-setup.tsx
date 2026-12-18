import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Helper, Screen, Subtitle, Title } from '@/components';
import { markSetupShown, setupModels, startSetup, useModelSetup } from '@/features/decode/modelSetup';
import { modelDownloaded } from '@/features/decode/onDevice';
import { useQuery } from '@/lib/useQuery';
import { color, font, radius, space } from '@/theme/tokens';

/**
 * Shown once, after the first login on a phone: downloads the translator and speech-to-text models over Wi-Fi.
 * The caseworker can carry on into the app while it downloads.
 */
export default function ModelSetup() {
  const setup = useModelSetup();
  const { data: models = [] } = useQuery(setupModels, [setup.status]);

  useEffect(() => {
    void markSetupShown();
    void startSetup();
  }, []);

  const stateOf = (label: string, downloaded: boolean) => {
    if (downloaded) return 'On this phone';
    if (setup.current !== label) return 'Waiting';
    if (setup.status === 'waitingWifi') return 'Waiting for Wi-Fi';
    if (setup.status === 'downloading') return `Downloading ${Math.round(setup.progress * 100)}%`;
    return 'Not downloaded';
  };

  return (
    <Screen
      banner={false}
      footer={
        <>
          {setup.status === 'waitingWifi' && (
            <Button label="Use mobile data instead" variant="secondary" onPress={() => void startSetup({ allowMobileData: true })} />
          )}
          {setup.status === 'failed' && <Button label="Try again" variant="secondary" onPress={() => void startSetup()} />}
          <Button label={setup.status === 'done' ? 'Start using SafeVoice' : 'Continue to the app'} onPress={() => router.replace('/dashboard')} />
        </>
      }
    >
      <Title>Set up the phone translator</Title>
      <Subtitle>Once these are on the phone, each recording turns into an English overview by itself, with no signal needed.</Subtitle>
      {models.map((m) => (
        <View key={m.id} style={styles.row}>
          <Text style={styles.name}>{m.label}</Text>
          <Text style={styles.meta}>{`${m.size} · ${stateOf(m.label, modelDownloaded(m))}`}</Text>
        </View>
      ))}
      {!!setup.error && <Text style={styles.error}>{setup.error}</Text>}
      <Helper style={{ marginTop: space.md }}>
        The download keeps going if you continue, and uses Wi-Fi only unless you choose mobile data. You can see it or
        change the model in Profile › Translator.
      </Helper>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg, marginBottom: space.sm },
  name: { fontFamily: font.semibold, fontSize: 15, color: color.text },
  meta: { fontFamily: font.regular, fontSize: 13, color: color.textMuted, marginTop: 2 },
  error: { fontFamily: font.medium, fontSize: 13, color: color.danger, marginTop: space.sm },
});

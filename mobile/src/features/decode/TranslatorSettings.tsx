import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ChipSelect, Heading, Helper } from '@/components';
import { useQuery } from '@/lib/useQuery';
import { color, font, radius, space } from '@/theme/tokens';
import { ENGINE_LABEL, getEngine, getModelId, setEngine, setModelId, type Engine } from './decode';
import { MODELS, defaultModelId, modelById } from './models';
import { phoneMemory, phoneMemoryLabel } from './phone';
import { deleteModel, downloadModel, modelDownloaded, onDeviceSupported, releaseModel } from './onDevice';

const ENGINES: Engine[] = ['off', 'device', 'server', 'auto'];

/** Profile › Translator: choose the engine and download the on-device model. */
export function TranslatorSettings() {
  const { data: engine = 'off' } = useQuery(getEngine, []);
  const { data: modelId } = useQuery(getModelId, []);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, bump] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const supported = onDeviceSupported();
  const model = modelById(modelId, phoneMemory());
  const ram = phoneMemoryLabel();
  const suggested = modelById(defaultModelId(phoneMemory()));
  const ready = supported && modelDownloaded(model);

  const download = async () => {
    setError(null);
    setProgress(0);
    abort.current = new AbortController();
    try {
      await downloadModel(model, setProgress, abort.current.signal);
    } catch {
      setError('Download stopped. Use Wi-Fi and try again.');
    } finally {
      setProgress(null);
      bump((n) => n + 1);
    }
  };

  return (
    <>
      <Heading>Translator</Heading>
      <Helper style={{ marginBottom: space.sm }}>
        Turns mixed Malay, English, Chinese and Iban notes into plain English. Off unless you choose an engine.
      </Helper>
      <ChipSelect options={ENGINES} labels={ENGINE_LABEL} value={engine} onChange={(e) => void setEngine(e)} />
      {(engine === 'server' || engine === 'auto') && (
        <Text style={styles.warn}>Server mode sends the text to the Hope Place server and the AI service it is set up with. IC and phone numbers are masked first.</Text>
      )}

      <View style={styles.box}>
        <Text style={styles.k}>On-device model</Text>
        {!supported ? (
          <Text style={styles.v}>Not in this build. Install the preview APK (Expo Go cannot run on-device models).</Text>
        ) : (
          <>
            <ChipSelect
              options={MODELS.map((m) => m.id)}
              labels={Object.fromEntries(MODELS.map((m) => [m.id, m.label]))}
              value={model.id}
              onChange={(id) => {
                void releaseModel();
                void setModelId(id);
              }}
            />
            <Helper>
              {ram ? `This phone has about ${ram} of RAM, so ${suggested.label.split(' (')[0]} is suggested.` : `${suggested.label.split(' (')[0]} is suggested.`}
            </Helper>
            <Text style={styles.v}>{ready ? `${model.label} is on this phone and works offline.` : `Not downloaded (${model.size}).`}</Text>
            {progress != null ? (
              <>
                <Text style={styles.v}>Downloading… {Math.round(progress * 100)}%</Text>
                <Button label="Cancel download" variant="secondary" onPress={() => abort.current?.abort()} />
              </>
            ) : ready ? (
              <Button label="Delete model" variant="secondary" onPress={() => { deleteModel(model); bump((n) => n + 1); }} />
            ) : (
              <Button label={`Download over Wi-Fi (${model.size})`} variant="soft" onPress={download} />
            )}
          </>
        )}
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm },
  k: { fontFamily: font.medium, fontSize: 12, color: color.textMuted },
  v: { fontFamily: font.regular, fontSize: 14, color: color.text },
  warn: { fontFamily: font.medium, fontSize: 12, color: color.bannerText, backgroundColor: color.bannerBg, padding: space.sm, borderRadius: radius.sm, marginBottom: space.md },
  error: { fontFamily: font.medium, fontSize: 12, color: color.danger },
});

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ChipSelect, Heading, Helper } from '@/components';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { ENGINE_LABEL, getEngine, getModelId, setEngine, setModelId, type Engine } from './decode';
import { cancelSetup, startSetup, useModelSetup } from './modelSetup';
import { MODELS, SPEECH_MODEL, canDownload, defaultModelId, modelById } from './models';
import { phoneMemory, phoneMemoryLabel } from './phone';
import { deleteModel, modelDownloaded, onDeviceSupported, releaseModel } from './onDevice';
import { releaseSpeech, speechSupported } from './speech';

const ENGINES: Engine[] = ['off', 'device', 'server', 'auto'];

/** Profile › Translator: choose the engine and download the on-device models (same download as first login). */
export function TranslatorSettings() {
  const { data: engine = 'off' } = useQuery(getEngine, []);
  const { data: modelId } = useQuery(getModelId, []);
  const setup = useModelSetup();
  const [, bump] = useState(0);
  const supported = onDeviceSupported();
  const model = modelById(modelId, phoneMemory());
  const ram = phoneMemoryLabel();
  const suggested = modelById(defaultModelId(phoneMemory()));
  const ready = supported && modelDownloaded(model);
  const speech = speechSupported();
  const speechOn = speech && modelDownloaded(SPEECH_MODEL);
  const busy = setup.status === 'downloading' || setup.status === 'waitingWifi';
  const missing = [!ready && supported && model.size, !speechOn && speech && SPEECH_MODEL.size].filter(Boolean);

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
              options={MODELS.filter(canDownload).map((m) => m.id)}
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
            {speech && <Text style={styles.v}>{speechOn ? 'Speech to text is on this phone: new recordings turn into English by themselves.' : `Speech to text not downloaded (${SPEECH_MODEL.size}).`}</Text>}
            {busy ? (
              <>
                <Text style={styles.v}>
                  {setup.status === 'waitingWifi' ? `Waiting for Wi-Fi to download ${setup.current}.` : `Downloading ${setup.current}… ${Math.round(setup.progress * 100)}%`}
                </Text>
                {setup.status === 'waitingWifi' && <Button label="Use mobile data instead" variant="soft" onPress={() => void startSetup({ allowMobileData: true })} />}
                <Button label="Cancel download" variant="secondary" onPress={cancelSetup} />
              </>
            ) : missing.length ? (
              <Button label={`Download over Wi-Fi (${missing.join(' + ')})`} variant="soft" onPress={() => void startSetup()} />
            ) : (
              <Button
                label="Delete models"
                variant="secondary"
                onPress={() => {
                  deleteModel(model);
                  void releaseSpeech().then(() => {
                    deleteModel(SPEECH_MODEL);
                    bump((n) => n + 1);
                  });
                }}
              />
            )}
          </>
        )}
        {!!setup.error && <Text style={styles.error}>{setup.error}</Text>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm },
  k: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  v: { fontFamily: font.regular, fontSize: fs(14), color: color.text },
  warn: { fontFamily: font.medium, fontSize: fs(12), color: color.bannerText, backgroundColor: color.bannerBg, padding: space.sm, borderRadius: radius.sm, marginBottom: space.md },
  error: { fontFamily: font.medium, fontSize: fs(12), color: color.danger },
});

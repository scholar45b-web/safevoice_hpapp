import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, FloatingNav, Helper, Screen, Subtitle, TextField, Title, useToast } from '@/components';
import { getVisitNote, saveRow } from '@/db/repo';
import { decode, type DecodeOutcome } from '@/features/decode/decode';
import { color, font, radius, space } from '@/theme/tokens';

/**
 * Translate mixed-language notes (Malay / English / Chinese / Iban) into plain English, on the phone or via the
 * server. From a visit, the English can be added to the visit's observations; the original is kept beside it.
 */
export default function Decode() {
  const params = useLocalSearchParams<{ text?: string; visitId?: string }>();
  const toast = useToast();
  const [text, setText] = useState(params.text ?? '');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DecodeOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await decode(text.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not translate.');
    } finally {
      setBusy(false);
    }
  };

  const addToVisit = async () => {
    if (!params.visitId || !result) return;
    const note = await getVisitNote(params.visitId);
    const entry = `Original: ${text.trim()}\nEnglish (machine translation, check with client): ${result.english}`;
    await saveRow('visit_notes', {
      ...(note ? { id: note.id } : {}),
      visit_id: params.visitId,
      observations: note?.observations ? `${note.observations}\n\n${entry}` : entry,
    });
    toast('Added to the visit observations');
    router.back();
  };

  return (
    <Screen
      overlay={<FloatingNav />}
      footer={
        <>
          <Button label="Translate to English" onPress={run} loading={busy} disabled={!text.trim()} />
          {result && params.visitId && <Button label="Add to visit observations" variant="secondary" onPress={addToVisit} />}
        </>
      }
    >
      <AppHeader action="Back" />
      <Title>Translate notes</Title>
      <Subtitle>Malay, English, Chinese and Iban mixed together → plain English.</Subtitle>
      <TextField label="Text in the client's words" value={text} onChangeText={setText} multiline placeholder="e.g. Anak aku sakit, nadai duit ke klinik, 没有钱" />
      {!!error && <Text style={styles.error}>{error}</Text>}
      {result && (
        <View style={styles.card}>
          <Text style={styles.k}>English</Text>
          <Text style={styles.english}>{result.english}</Text>
          {result.languages.length > 0 && <Text style={styles.meta}>Languages found: {result.languages.join(', ')}</Text>}
          {result.unclear.length > 0 && <Text style={styles.meta}>Not sure about: {result.unclear.join(', ')}</Text>}
          <Text style={styles.meta}>
            {result.engine === 'device' ? 'On this phone' : 'Hope Place server'} · {result.model} · {(result.ms / 1000).toFixed(1)} s
          </Text>
        </View>
      )}
      <Helper style={{ marginTop: space.md }}>Machine translation can be wrong, especially for Iban. Read it back to the client before relying on it.</Helper>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.primaryTint, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  k: { fontFamily: font.medium, fontSize: 12, color: color.primary },
  english: { fontFamily: font.regular, fontSize: 17, lineHeight: 24, color: color.text },
  meta: { fontFamily: font.regular, fontSize: 12, color: color.textMuted },
  error: { fontFamily: font.medium, fontSize: 13, color: color.danger, marginBottom: space.md },
});

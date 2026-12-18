import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { AppHeader, Button, FloatingNav, Helper, Screen, Subtitle, TextField, Title, useToast } from '@/components';
import { getVisitNote, saveRow } from '@/db/repo';
import { blocksFromSegments, blocksFromText, markedText, type TimedSegment } from '@/features/decode/blocks';
import { readRecordingText, savedOutcome } from '@/features/decode/autoTranslate';
import { decode, type DecodeOutcome } from '@/features/decode/decode';
import { OverviewList, TranscriptBlocks } from '@/features/decode/InterviewOverview';
import { parseJson } from '@/lib/json';
import { color, font, fs, space } from '@/theme/tokens';

/**
 * Translate mixed-language notes (Malay / English / Chinese / Iban) into plain English, on the phone or via the
 * server. The answer is an overview, one statement per line; › on a line opens the original words at that
 * minute (or paragraph) so the caseworker can check it with the client on the spot.
 * A voice-note transcript with times arrives as `segments` (JSON) or `recordingId`; typed notes are split by paragraph.
 */
export default function Decode() {
  const params = useLocalSearchParams<{ text?: string; visitId?: string; segments?: string; recordingId?: string }>();
  const toast = useToast();
  // A recording opened from Voice notes brings the transcript and overview the phone already made.
  const saved = useMemo(() => (params.recordingId ? readRecordingText(params.recordingId) : null), [params.recordingId]);
  const segments = useMemo(() => saved?.segments ?? parseJson<TimedSegment[]>(params.segments, []), [saved, params.segments]);
  const [text, setText] = useState(params.text ?? segments.map((s) => s.text).join(' '));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DecodeOutcome | null>(() => savedOutcome(saved));
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [showEnglish, setShowEnglish] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const top = useRef(0);
  const offsets = useRef<Record<number, number>>({});

  const timed = segments.length > 0;
  const blocks = useMemo(() => (timed ? blocksFromSegments(segments) : blocksFromText(text.trim())), [timed, segments, text]);

  const run = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    setFocus(null);
    try {
      setResult(await decode(markedText(blocks)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not translate.');
    } finally {
      setBusy(false);
    }
  };

  const open = (block: number) => {
    setFocus(block);
    // Wait one frame for the transcript to lay out, then bring the chosen minute to the top.
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: top.current + (offsets.current[block] ?? 0) - space.sm, animated: true }));
  };

  const addToVisit = async () => {
    if (!params.visitId || !result) return;
    const note = await getVisitNote(params.visitId);
    const lines = result.statements.map((s) => `- ${s.text}`).join('\n');
    const entry = `Interview overview (machine translation, checked with client):\n${lines}\n\nOriginal: ${text.trim()}`;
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
      scrollRef={scrollRef}
      overlay={<FloatingNav onBack={focus != null ? () => setFocus(null) : undefined} />}
      footer={
        focus != null ? (
          <Button label="‹ Back to overview" variant="secondary" onPress={() => setFocus(null)} />
        ) : (
          <>
            <Button label="Translate to English" onPress={run} loading={busy} disabled={!text.trim()} />
            {result && params.visitId && <Button label="Add to visit observations" variant="secondary" onPress={addToVisit} />}
          </>
        )
      }
    >
      <AppHeader action="Back" />
      <Title>{focus != null ? 'Transcript' : 'Translate notes'}</Title>
      {focus != null ? (
        <>
          <Subtitle>{timed ? 'One part per minute. Check the words with the client.' : 'One part per paragraph. Check the words with the client.'}</Subtitle>
          <View onLayout={(e) => (top.current = e.nativeEvent.layout.y)}>
            <TranscriptBlocks blocks={blocks} focus={focus} onLayoutBlock={(i, y) => (offsets.current[i] = y)} />
          </View>
        </>
      ) : (
        <>
          <Subtitle>Malay, English, Chinese and Iban mixed together → plain English.</Subtitle>
          <TextField
            label={timed ? `Recording transcript (${blocks.length} min)` : "Text in the client's words"}
            value={text}
            onChangeText={setText}
            editable={!timed}
            multiline
            placeholder="e.g. Anak aku sakit, nadai duit ke klinik, 没有钱"
            helper={timed ? undefined : 'Leave an empty line between parts of the conversation.'}
          />
          {!!error && <Text style={styles.error}>{error}</Text>}
          {result && (
            <>
              <OverviewList statements={result.statements} blocks={blocks} onOpen={open} />
              <Text style={styles.meta}>
                {result.engine === 'device' ? 'On this phone' : 'Hope Place server'} · {result.model} · {(result.ms / 1000).toFixed(1)} s
              </Text>
              {result.unclear.length > 0 && <Text style={styles.meta}>Not sure about: {result.unclear.join(', ')}</Text>}
              <Button label={showEnglish ? 'Hide full translation' : 'Show full translation'} variant="soft" style={{ marginTop: space.md }} onPress={() => setShowEnglish((v) => !v)} />
              {showEnglish && <Text style={styles.english}>{result.english}</Text>}
            </>
          )}
          <Helper style={{ marginTop: space.md }}>Machine translation can be wrong, especially for Iban. Go through the overview with the client before relying on it.</Helper>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  english: { fontFamily: font.regular, fontSize: fs(15), lineHeight: fs(22), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, marginTop: space.sm },
  error: { fontFamily: font.medium, fontSize: fs(13), color: color.danger, marginBottom: space.md },
});

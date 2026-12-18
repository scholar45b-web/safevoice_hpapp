import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, FloatingNav, MoodCheck, RecorderPanel, Screen, SpeechBubble, TextField, Title, useToast } from '@/components';
import { getConsent, getVisitNote, saveRow } from '@/db/repo';
import type { Mood } from '@/db/types';
import { parseJson } from '@/lib/json';
import { toolByKey } from '@/lib/tools';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space } from '@/theme/tokens';
import { savedMessage } from '@/features/decode/autoTranslate';

/**
 * Wireframes p12 (Three Houses), p21 (Elderly), p22-p23 (Special needs, recording + mood bar).
 * One question at a time in a speech bubble, Fjord One type, big touch targets. The worker types short notes.
 */
export default function ToolSession() {
  const { id, tool } = useLocalSearchParams<{ id: string; tool: string }>();
  const cfg = toolByKey(tool);
  const toast = useToast();
  const { data: consent } = useQuery(() => getConsent(id), [id]);
  const [noteId, setNoteId] = useState<string | undefined>();
  const [all, setAll] = useState<Record<string, Record<string, string>>>({});
  const [step, setStep] = useState(0);
  const [mood, setMood] = useState<Mood | null>(null);
  const [moodCheck, setMoodCheck] = useState<Mood | null>(null);
  /** Standard Interview opens on the emoji mood check; the questions start after it. */
  const [checkingMood, setCheckingMood] = useState(!!cfg?.moodFirst);
  const [showRec, setShowRec] = useState(false);

  useEffect(() => {
    getVisitNote(id).then((n) => {
      if (!n) return;
      setNoteId(n.id);
      setAll(parseJson(n.answers, {}));
      setMood(n.mood);
      setMoodCheck(n.mood_check);
    });
  }, [id]);

  if (!cfg) return <Screen><AppHeader action="Back" /><Title>Unknown tool</Title></Screen>;

  const answers = all[cfg.key] ?? {};
  const setAnswer = (t: string) => setAll({ ...all, [cfg.key]: { ...answers, [step]: t } });
  const last = step === cfg.questions.length - 1;

  const end = async () => {
    await saveRow('visit_notes', {
      ...(noteId ? { id: noteId } : {}),
      visit_id: id,
      tool: cfg.key,
      mood,
      ...(cfg.moodFirst ? { mood_check: moodCheck } : {}),
      answers: JSON.stringify(all),
    });
    toast('Session saved on this phone');
    router.back();
  };

  if (checkingMood) {
    return (
      <Screen
        overlay={<FloatingNav />}
        footer={
          <>
            <Button label="Start the interview" onPress={() => setCheckingMood(false)} disabled={!moodCheck} />
            <Button label="Skip, client prefers not to say" variant="secondary" onPress={() => setCheckingMood(false)} />
          </>
        }
      >
        <AppHeader action="Back" />
        <Text style={styles.title}>{cfg.title}</Text>
        <Text style={styles.progress}>Before we start</Text>
        <SpeechBubble active>How are you feeling today?</SpeechBubble>
        <Text style={styles.moodLabel}>Ask the client to point at a face.</Text>
        <MoodCheck value={moodCheck} onChange={setMoodCheck} size="large" />
      </Screen>
    );
  }

  return (
    <Screen
      background={color.bg}
      overlay={<FloatingNav />}
      footer={
        <View style={styles.row}>
          <Button label="Previous" variant="secondary" onPress={() => setStep(step - 1)} disabled={step === 0} style={styles.flex} />
          {last ? <Button label="End Session" onPress={end} style={styles.flex} /> : <Button label="Next" onPress={() => setStep(step + 1)} style={styles.flex} />}
        </View>
      }
    >
      <AppHeader action="Back" />
      <Text style={styles.title}>{cfg.title}</Text>
      <Text style={styles.progress}>
        Question {step + 1} of {cfg.questions.length}
      </Text>

      <SpeechBubble active>{cfg.questions[step]}</SpeechBubble>
      {!last && <SpeechBubble>{cfg.questions[step + 1]}</SpeechBubble>}

      <TextField label="What they said" value={answers[step] ?? ''} onChangeText={setAnswer} multiline placeholder="Short notes in their words" />

      {cfg.mood && (
        <>
          <Text style={styles.moodLabel}>How do they feel right now?</Text>
          <MoodCheck value={mood} onChange={setMood} />
        </>
      )}

      {consent?.agreed ? (
        showRec ? (
          <RecorderPanel visitId={id} onSaved={(rid, uri) => toast(savedMessage(rid, uri))} />
        ) : (
          <Button label="🎙 Record this session" variant="soft" onPress={() => setShowRec(true)} />
        )
      ) : (
        <Button label="🎙 Ask consent to record" variant="soft" onPress={() => router.push({ pathname: '/visit/[id]/consent', params: { id } })} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.story, fontSize: fs(30), color: color.text },
  progress: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted, marginBottom: space.lg },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  moodLabel: { fontFamily: font.story, fontSize: fs(18), color: color.text, marginBottom: space.sm },
});

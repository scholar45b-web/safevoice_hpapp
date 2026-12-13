import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, FloatingNav, RecorderPanel, Screen, SpeechBubble, TextField, Title, useToast } from '@/components';
import { getConsent, getVisitNote, saveRow } from '@/db/repo';
import type { Mood } from '@/db/types';
import { parseJson } from '@/lib/json';
import { toolByKey } from '@/lib/tools';
import { useQuery } from '@/lib/useQuery';
import { color, font, radius, space, touch } from '@/theme/tokens';

const MOODS: { key: Mood; face: string; label: string }[] = [
  { key: 'SAD', face: '☹️', label: 'Sad' },
  { key: 'NEUTRAL', face: '😐', label: 'Okay' },
  { key: 'HAPPY', face: '🙂', label: 'Happy' },
];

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
  const [showRec, setShowRec] = useState(false);

  useEffect(() => {
    getVisitNote(id).then((n) => {
      if (!n) return;
      setNoteId(n.id);
      setAll(parseJson(n.answers, {}));
      setMood(n.mood);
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
      answers: JSON.stringify(all),
    });
    toast('Session saved on this phone');
    router.back();
  };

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
          <View style={styles.moodBar}>
            {MOODS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setMood(m.key)}
                style={[styles.mood, mood === m.key && styles.moodOn]}
                accessibilityRole="radio"
                accessibilityState={{ selected: mood === m.key }}
                accessibilityLabel={m.label}
              >
                <Text style={styles.face}>{m.face}</Text>
                <Text style={styles.moodText}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {consent?.agreed ? (
        showRec ? (
          <RecorderPanel visitId={id} onSaved={() => toast('Recording saved on this phone')} />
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
  title: { fontFamily: font.story, fontSize: 30, color: color.text },
  progress: { fontFamily: font.medium, fontSize: 12, color: color.textMuted, marginBottom: space.lg },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  moodLabel: { fontFamily: font.story, fontSize: 18, color: color.text, marginBottom: space.sm },
  moodBar: { flexDirection: 'row', gap: space.sm, marginBottom: space.lg, backgroundColor: color.moodBar, borderRadius: radius.md, padding: space.sm },
  mood: { flex: 1, minHeight: touch.min + 24, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: 'rgba(255,255,255,0.6)' },
  moodOn: { backgroundColor: color.surface, borderWidth: 2, borderColor: color.text },
  face: { fontSize: 30 },
  moodText: { fontFamily: font.medium, fontSize: 12, color: color.text },
});

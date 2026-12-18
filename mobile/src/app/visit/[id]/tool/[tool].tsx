import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppHeader, Button, FloatingNav, MoodCheck, RecorderPanel, Screen, TextField, Title, useToast } from '@/components';
import { getConsent, getVisitNote, saveRow } from '@/db/repo';
import type { Mood } from '@/db/types';
import { parseJson } from '@/lib/json';
import { toolByKey } from '@/lib/tools';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space } from '@/theme/tokens';
import { savedMessage } from '@/features/decode/autoTranslate';

/**
 * One page per interview: notes, the client's mood and the recorder.
 * Phone test round 1: the question-by-question pages were removed at the caseworkers' request.
 * Notes are kept in answers[tool].notes so older saved sessions still read.
 */
export default function ToolSession() {
  const { id, tool } = useLocalSearchParams<{ id: string; tool: string }>();
  const cfg = toolByKey(tool);
  const toast = useToast();
  const { data: consent } = useQuery(() => getConsent(id), [id]);
  const [noteId, setNoteId] = useState<string | undefined>();
  const [all, setAll] = useState<Record<string, Record<string, string>>>({});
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

  const own = all[cfg.key] ?? {};
  // Older sessions saved one note per question; show them joined so nothing is lost.
  const notes = own.notes ?? Object.keys(own).sort().map((k) => own[k]).filter(Boolean).join('\n');
  const setNotes = (t: string) => setAll({ ...all, [cfg.key]: { notes: t } });

  const save = async () => {
    await saveRow('visit_notes', {
      ...(noteId ? { id: noteId } : {}),
      visit_id: id,
      tool: cfg.key,
      mood,
      ...(cfg.moodFirst ? { mood_check: mood } : {}),
      answers: JSON.stringify(all),
    });
    toast('Session saved on this phone');
    router.back();
  };

  return (
    <Screen background={color.bg} overlay={<FloatingNav />} footer={<Button label="Save session" onPress={save} />}>
      <AppHeader action="Back" />
      <Text style={styles.title}>{cfg.title}</Text>

      <Text style={styles.label}>How is the client feeling?</Text>
      <MoodCheck value={mood} onChange={setMood} />

      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="What the client said, in their words" />

      {consent?.agreed ? (
        showRec ? (
          <RecorderPanel visitId={id} onSaved={(rid, uri) => toast(savedMessage(rid, uri))} />
        ) : (
          <Button label="Record this session" variant="soft" onPress={() => setShowRec(true)} />
        )
      ) : (
        <Button label="Ask consent to record" variant="soft" onPress={() => router.push({ pathname: '/visit/[id]/consent', params: { id } })} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.story, fontSize: fs(28), color: color.text, marginBottom: space.lg },
  label: { fontFamily: font.story, fontSize: fs(18), color: color.text, marginBottom: space.sm },
});

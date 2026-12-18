import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, Checkbox, FloatingNav, Screen, Subtitle, Title } from '@/components';
import { saveRow } from '@/db/repo';
import { nowIso } from '@/lib/ids';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * Wireframe p10: interview consent. Hope Place asks twice (interview finding): once that the purpose was
 * explained, once that the client agrees to be recorded. Both must be ticked by the worker with the client.
 */
export default function Consent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [explained, setExplained] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);

  const confirm = async () => {
    setSaving(true);
    await saveRow('consents', { visit_id: id, type: 'RECORDING', agreed: 1, agreed_at: nowIso() });
    router.replace({ pathname: '/visit/[id]/record', params: { id } });
  };

  return (
    <Screen
      overlay={<FloatingNav />}
      footer={
        <>
          <Button label="Client agrees, start recording" onPress={confirm} disabled={!explained || !agreed} loading={saving} />
          <Button label="Client says no" variant="secondary" onPress={() => router.back()} />
        </>
      }
    >
      <AppHeader action="Back" />
      <Title>Interview Consent</Title>
      <Subtitle>Read this to the client in their language.</Subtitle>
      <View style={styles.script}>
        <Text style={styles.scriptText}>
          “I would like to record our talk so I don’t miss anything. Only Hope Place staff can hear it. It stays locked on this
          phone until it is sent to the office. You can say stop at any time and I will stop.”
        </Text>
      </View>
      <Checkbox checked={explained} onChange={setExplained} label="I explained why we record and who can hear it." />
      <Checkbox checked={agreed} onChange={setAgreed} label="The client said yes to being recorded today." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  script: { backgroundColor: color.toolCard, borderRadius: radius.sm, padding: space.lg, marginBottom: space.lg },
  scriptText: { fontFamily: font.story, fontSize: fs(18), lineHeight: fs(26), color: color.text },
});

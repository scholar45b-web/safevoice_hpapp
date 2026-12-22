import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ChipSelect, TextField } from '@/components';
import { cleanLabel, PRESET_LABELS } from '@/lib/volunteerLabels';
import { toggle } from '@/lib/search';
import { color, font, fs, space } from '@/theme/tokens';

/** Tap labels on or off; type a new one to add it. `known` are labels already used on other volunteers. */
export function LabelEditor({ value, onChange, known = [] }: { value: string[]; onChange: (l: string[]) => void; known?: string[] }) {
  const [typed, setTyped] = useState('');
  const options = [...new Set([...PRESET_LABELS, ...known, ...value])];
  const add = () => {
    const l = cleanLabel(typed);
    if (l && !value.includes(l)) onChange([...value, l]);
    setTyped('');
  };
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Labels</Text>
      <ChipSelect options={options} value={value} onChange={(l) => onChange(toggle(value, l))} />
      <TextField label="Add your own label" value={typed} onChangeText={setTyped} placeholder="Speaks Iban, has a van, cook…" onSubmitEditing={add} returnKeyType="done" containerStyle={styles.field} />
      {!!typed.trim() && <Button label={`+ Add “${cleanLabel(typed)}”`} variant="secondary" onPress={add} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg, gap: space.sm },
  label: { fontFamily: font.medium, fontSize: fs(14), color: color.text },
  field: { marginBottom: 0 },
});

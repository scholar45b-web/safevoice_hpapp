import { StyleSheet, Text, View } from 'react-native';
import { BRANCHES } from '@/lib/branches';
import { color, font, fs } from '@/theme/tokens';
import { RadioList } from './RadioList';

const OPTIONS = BRANCHES.map((b) => ({ value: b.name, title: b.name, sub: b.place }));

/** Pick the working branch from Hope Place's own list, each with where it is. */
export function BranchPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  return (
    <View>
      <RadioList label="Working branch" options={OPTIONS} value={value} onChange={onChange} />
      {!!value && !BRANCHES.some((b) => b.name === value) && <Text style={styles.old}>{`Saved before as “${value}”. Pick one of the branches above.`}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  old: { fontFamily: font.regular, fontSize: fs(13), color: color.danger, marginTop: -8, marginBottom: 16 },
});

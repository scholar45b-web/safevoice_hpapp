import { StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { color, font, fs, radius, space } from '@/theme/tokens';

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  helper?: string;
  containerStyle?: ViewStyle;
  right?: React.ReactNode;
}

/** Label always above the field (never placeholder-only), so it stays visible while typing. */
export function TextField({ label, error, helper, containerStyle, right, multiline, editable = true, style, ...rest }: Props) {
  return (
    <View style={[styles.wrap, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, multiline && styles.multi, !!error && styles.errorBox, !editable && styles.readOnly]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={color.textMuted}
          multiline={multiline}
          editable={editable}
          style={[styles.input, multiline && styles.inputMulti, style]}
          {...rest}
        />
        {right}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginBottom: 6 },
  box: {
    minHeight: 52,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
  },
  multi: { minHeight: 96, alignItems: 'flex-start', paddingVertical: space.md },
  errorBox: { borderColor: color.danger, borderWidth: 1.5 },
  readOnly: { backgroundColor: color.surfaceMuted },
  input: { flex: 1, fontFamily: font.regular, fontSize: fs(16), color: color.text, paddingVertical: 12 },
  inputMulti: { textAlignVertical: 'top', paddingVertical: 0 },
  error: { color: color.danger, fontFamily: font.medium, fontSize: fs(12), marginTop: 4 },
  helper: { color: color.textMuted, fontFamily: font.regular, fontSize: fs(12), marginTop: 4 },
});

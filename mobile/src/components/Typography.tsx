import { StyleSheet, Text, type TextStyle } from 'react-native';
import { color, fs, space, text } from '@/theme/tokens';

export const Title = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => (
  <Text style={[text.title, styles.title, style]} accessibilityRole="header">
    {children}
  </Text>
);
export const Subtitle = ({ children }: { children: React.ReactNode }) => <Text style={styles.subtitle}>{children}</Text>;
export const Heading = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => (
  <Text style={[text.heading, styles.heading, style]} accessibilityRole="header">
    {children}
  </Text>
);
export const Helper = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => (
  <Text style={[text.helper, style]}>{children}</Text>
);
export const Body = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[text.body, style]}>{children}</Text>;

const styles = StyleSheet.create({
  title: { marginBottom: space.xs },
  subtitle: { ...text.body, fontSize: fs(14), color: color.textMuted, marginBottom: space.lg },
  heading: { marginTop: space.lg, marginBottom: space.md },
});

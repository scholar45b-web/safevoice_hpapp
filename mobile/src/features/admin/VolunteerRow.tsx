import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, CallButton } from '@/components';
import type { HelpStatus, VolunteerForEvent } from '@/db/types';
import { labelsOf } from '@/lib/volunteerLabels';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

const DAY_NAMES: Record<string, string> = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' };
const STATUS: Record<HelpStatus, string> = { ASKED: 'Asked', CONFIRMED: 'Said yes', DECLINED: 'Said no' };

/** A volunteer with a call button. For a delivery or event, also Can help / Can't to record their answer. */
export function VolunteerRow({ v, forEvent, onAnswer, onCalled, onOpen }: { v: VolunteerForEvent; forEvent: boolean; onAnswer: (s: HelpStatus) => void; onCalled: () => void; onOpen?: () => void }) {
  const days = (v.available_days ?? '').split(',').filter(Boolean).map((d) => DAY_NAMES[d] ?? d).join(', ');
  const meta = [v.area, days ? `free ${days}` : null].filter(Boolean).join(' · ');
  const labels = labelsOf(v).join(' · ');
  return (
    <View style={[styles.card, v.help_status === 'CONFIRMED' && styles.yes]}>
      <View style={styles.row}>
        <Pressable onPress={onOpen} disabled={!onOpen} style={styles.open} accessibilityRole="button" accessibilityLabel={`${v.name}, open profile`}>
        <Avatar name={v.name} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{v.name}</Text>
          {!!meta && <Text style={styles.meta}>{meta}</Text>}
          {!!labels && <Text style={styles.labels}>{labels}</Text>}
          {forEvent && v.help_status && (
            <Text style={[styles.status, v.help_status === 'CONFIRMED' ? styles.ok : v.help_status === 'DECLINED' ? styles.no : styles.asked]}>
              {STATUS[v.help_status]}
              {v.called_at ? ` · called ${new Date(v.called_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : ''}
            </Text>
          )}
        </View>
        </Pressable>
        <CallButton phone={v.phone} name={v.name} onCalled={onCalled} />
      </View>
      {forEvent && (
        <View style={styles.answers}>
          <Answer label="Can help" on={v.help_status === 'CONFIRMED'} onPress={() => onAnswer('CONFIRMED')} />
          <Answer label="Can't" on={v.help_status === 'DECLINED'} onPress={() => onAnswer('DECLINED')} />
        </View>
      )}
    </View>
  );
}

function Answer({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.answer, on && styles.answerOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[styles.answerText, on && styles.answerTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, marginBottom: space.md, gap: space.md },
  yes: { borderColor: color.success },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  labels: { fontFamily: font.semibold, fontSize: fs(13), color: color.primary },
  name: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  status: { fontFamily: font.semibold, fontSize: fs(13), marginTop: 2 },
  ok: { color: color.success },
  no: { color: color.danger },
  asked: { color: color.bannerText },
  answers: { flexDirection: 'row', gap: space.md },
  answer: { flex: 1, minHeight: touch.min, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.primary, alignItems: 'center', justifyContent: 'center' },
  answerOn: { backgroundColor: color.primary },
  answerText: { fontFamily: font.semibold, fontSize: fs(15), color: color.primary },
  answerTextOn: { color: color.textOnPrimary },
});

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { needsHelp } from '@/db/adminRepo';
import type { EventWithHelp } from '@/db/types';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * A meeting, event or delivery. When it needs volunteers, a bar shows green when enough said yes and red when
 * someone is still needed; the red bar is the way into the volunteer list.
 */
export function EventCard({ event, onPress, onFindHelp }: { event: EventWithHelp; onPress: () => void; onFindHelp: () => void }) {
  const wants = event.volunteers_needed > 0;
  const short = needsHelp(event);
  const tone = !wants ? color.primary : short ? color.danger : color.success;
  const title = event.type === 'DELIVERY' && event.client_name ? `${event.title} → ${event.client_name}` : event.title;
  const helpLine = !wants
    ? null
    : short
      ? event.confirmed
        ? `${event.confirmed} of ${event.volunteers_needed} volunteers · tap to find more`
        : 'No volunteer yet · tap to find one'
      : event.volunteers_needed === 1
        ? `✓ ${event.helper_name ?? 'Volunteer'} confirmed`
        : `✓ ${event.confirmed} of ${event.volunteers_needed} volunteers`;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, { borderLeftColor: tone }, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${event.start_time ?? ''} ${title}. ${helpLine ?? ''}`}>
      <View style={styles.top}>
        <Text style={styles.time}>{event.start_time ?? 'Any time'}</Text>
        {!!event.location && (
          <Text style={styles.place} numberOfLines={1}>
            {event.location}
          </Text>
        )}
      </View>
      <Text style={styles.title}>{title}</Text>
      {!!event.goods_description && <Text style={styles.goods}>{event.goods_description}</Text>}
      {helpLine && (
        <Pressable
          onPress={onFindHelp}
          style={[styles.help, short ? styles.helpBad : styles.helpOk]}
          accessibilityRole="button"
          accessibilityHint={short ? 'Opens the volunteer list to call someone' : 'Opens the volunteer list'}
        >
          <Text style={[styles.helpText, { color: short ? color.danger : color.success }]}>{helpLine}</Text>
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.lg, borderLeftWidth: 6, padding: space.lg, marginBottom: space.md, gap: space.xs, elevation: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  time: { fontFamily: font.bold, fontSize: fs(15), color: color.primary },
  place: { flex: 1, fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  title: { fontFamily: font.semibold, fontSize: fs(17), color: color.text },
  goods: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  help: { marginTop: space.sm, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 40, justifyContent: 'center' },
  helpOk: { backgroundColor: color.primaryTint },
  helpBad: { backgroundColor: color.bannerBg },
  helpText: { fontFamily: font.semibold, fontSize: fs(14) },
});

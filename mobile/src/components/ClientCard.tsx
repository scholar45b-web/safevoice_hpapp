import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Client } from '@/db/types';
import { CASE_STATUS_LABEL } from '@/lib/caseStatus';
import { parseJson } from '@/lib/json';
import { color, font, fs, space, text } from '@/theme/tokens';
import { Avatar } from './Avatar';
import { CallButton } from './CallButton';
import { TagRow } from './Tag';

interface Props {
  client: Client;
  onPress?: () => void;
  showOverline?: boolean;
  large?: boolean;
  /** Show a call button in place of the picture (Client database list). */
  callButton?: boolean;
}

/** Client summary. The whole card is tappable (Task 3 fix: profile icon did nothing). */
export function ClientCard({ client, onPress, showOverline = true, large, callButton }: Props) {
  const tags = parseJson<string[]>(client.tags, []);
  if (client.community_project) tags.push(`Community: ${client.community_project}`);
  const status = `${CASE_STATUS_LABEL[client.case_status] ?? client.case_status}${client.archived_at ? ' · Archived' : ''}`;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${client.full_name}, client ${client.client_no ?? 'pending ID'}`}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.main}>
        {showOverline && <Text style={text.overline}>{client.synced ? 'OFFLINE DATABASE' : 'SAVED ON DEVICE'}</Text>}
        <Text style={[styles.name, large && styles.nameLarge]} numberOfLines={1}>
          {client.full_name}
        </Text>
        <TagRow tags={tags} />
        <Text style={styles.meta}>
          Client ID · {client.client_no ?? 'Pending ID'} · {status}
        </Text>
        {!!client.address && <Text style={styles.sub}>{client.address}</Text>}
      </View>
      {callButton ? <CallButton phone={client.phone} name={client.full_name} clientId={client.id} onMissing={onPress} /> : <Avatar name={client.full_name} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: color.divider },
  main: { flex: 1, paddingRight: space.md },
  name: { fontFamily: font.semibold, fontSize: fs(22), color: color.text, marginTop: 4 },
  nameLarge: { fontSize: fs(26) },
  meta: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginTop: 2 },
  sub: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, marginTop: 2 },
});

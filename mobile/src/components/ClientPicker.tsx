import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { listClients } from '@/db/repo';
import type { Client } from '@/db/types';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space, touch } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { TextField } from './TextField';

interface Props {
  visible: boolean;
  onClose: () => void;
  onPick: (c: Client) => void;
  title?: string;
  /** Also list archived (past) applicants, e.g. when linking a new applicant to a past family. */
  includeArchived?: boolean;
}

export function ClientPicker({ visible, onClose, onPick, title = 'Choose a client', includeArchived }: Props) {
  const [search, setSearch] = useState('');
  const { data = [] } = useQuery(() => listClients({ search, archive: includeArchived ? 'all' : 'active' }), [search, includeArchived]);
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <TextField label="Search" value={search} onChangeText={setSearch} placeholder="Name, client ID or IC" autoFocus />
      <FlatList
        style={{ maxHeight: 360 }}
        data={data}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              onPick(item);
              onClose();
            }}
            style={styles.row}
            accessibilityRole="button"
          >
            <View>
              <Text style={styles.name}>{item.full_name}</Text>
              <Text style={styles.meta}>
                {item.client_no ?? 'Pending ID'} · {item.area ?? ''}
                {item.archived_at ? ' · Archived' : ''}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: touch.min + 8, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: color.divider, paddingVertical: space.sm },
  name: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted },
});

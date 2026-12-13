import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { listClients } from '@/db/repo';
import type { Client } from '@/db/types';
import { useQuery } from '@/lib/useQuery';
import { color, font, space, touch } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { TextField } from './TextField';

export function ClientPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (c: Client) => void }) {
  const [search, setSearch] = useState('');
  const { data = [] } = useQuery(() => listClients(search), [search]);
  return (
    <Sheet visible={visible} title="Choose a client" onClose={onClose}>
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
  name: { fontFamily: font.semibold, fontSize: 16, color: color.text },
  meta: { fontFamily: font.regular, fontSize: 12, color: color.textMuted },
});

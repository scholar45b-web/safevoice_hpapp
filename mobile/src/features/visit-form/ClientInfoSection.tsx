import { StyleSheet, Text, View } from 'react-native';
import { LocationField, SectionHeader } from '@/components';
import { saveRow } from '@/db/repo';
import type { Client, VisitWithClient } from '@/db/types';
import { CASE_STATUS_LABEL } from '@/lib/caseStatus';
import { formatIc } from '@/lib/ic';
import { fullAddress, pinOf } from '@/lib/maps';
import { color, font, fs, radius, space } from '@/theme/tokens';

/** Section 1. Prefilled and read-only, except the map pin, which is easiest to drop while standing at the house. */
export function ClientInfoSection({ visit, client }: { visit: VisitWithClient; client: Client | null | undefined }) {
  const rows: [string, string][] = [
    ['Client', `${visit.client_name} · ${visit.client_no ?? 'Pending ID'}`],
    ['IC number', client?.ic_no ? formatIc(client.ic_no) : 'Not given'],
    ['Phone', client?.phone ?? 'Not given'],
    ['Address', visit.address ?? (client ? fullAddress(client) : null) ?? 'No address (drop a pin below)'],
    ...(client?.address_note ? ([['How to find the home', client.address_note]] as [string, string][]) : []),
    ['Case status', client ? CASE_STATUS_LABEL[client.case_status] : ''],
  ];
  if (client?.community_project) rows.push(['Community project', client.community_project]);
  return (
    <>
      <SectionHeader index={1} title="Client Info" hint="From the client's record. Edit it on their profile." done />
      <View style={styles.box}>
        {rows.map(([k, v]) => (
          <View key={k}>
            <Text style={styles.k}>{k}</Text>
            <Text style={styles.v}>{v}</Text>
          </View>
        ))}
      </View>
      {client && (
        <LocationField
          pin={pinOf(client)}
          address={client.address}
          onChange={(p) => void saveRow('clients', { id: client.id, latitude: p?.latitude ?? null, longitude: p?.longitude ?? null })}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.primaryTint, borderRadius: radius.sm, padding: space.lg, gap: space.sm, marginBottom: space.md },
  k: { fontFamily: font.medium, fontSize: fs(12), color: color.primary },
  v: { fontFamily: font.regular, fontSize: fs(15), color: color.text },
});

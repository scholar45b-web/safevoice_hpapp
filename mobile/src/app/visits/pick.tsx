import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader, Button, ClientPicker, EmptyState, FloatingNav, Heading, ListRow, Screen, Subtitle, Title } from '@/components';
import { listVisitsByDate, saveRow } from '@/db/repo';
import { longDate, todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';

/** Dashboard "House visit" / "Forms" both need a visit first: pick one of today's, or start an unplanned one. */
export default function PickVisit() {
  const { next } = useLocalSearchParams<{ next?: 'tools' | 'form' }>();
  const { staff } = useAuth();
  const today = todayKey();
  const { data: visits = [] } = useQuery(() => listVisitsByDate(today, staff?.id), [today, staff?.id]);
  const [picking, setPicking] = useState(false);

  const open = (id: string) =>
    router.replace(next === 'tools' ? { pathname: '/visit/[id]/tools', params: { id } } : { pathname: '/visit/[id]', params: { id } });

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Unplanned visit" variant="secondary" onPress={() => setPicking(true)} />}>
      <AppHeader action="Back" />
      <Title>{next === 'tools' ? 'House Visit' : 'Visit Forms'}</Title>
      <Subtitle>Which visit is this for?</Subtitle>
      <Heading>Today · {longDate(today)}</Heading>
      {visits.length === 0 && <EmptyState title="No visits booked today" hint="Use Unplanned visit for a walk-in or drop-by." />}
      {visits.map((v) => (
        <ListRow key={v.id} icon="🏠" title={v.client_name} subtitle={[v.time_slot, v.address].filter(Boolean).join(' · ')} onPress={() => open(v.id)} />
      ))}
      <ClientPicker
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={async (c) => {
          const id = await saveRow('visits', {
            client_id: c.id,
            staff_id: staff?.id ?? null,
            visit_date: today,
            time_slot: null,
            address: c.address,
            type: 'FOLLOW_UP',
            status: 'CONFIRMED',
            phone_confirmed: 0,
          });
          open(id);
        }}
      />
    </Screen>
  );
}

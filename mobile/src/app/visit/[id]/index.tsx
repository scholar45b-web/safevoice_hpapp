import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppHeader, Button, FloatingNav, Helper, Screen, Subtitle, Title, useToast } from '@/components';
import { getClient, getVisit, getVisitNote, listFamily, listMediaForClient, saveRow } from '@/db/repo';
import { ClientInfoSection } from '@/features/visit-form/ClientInfoSection';
import { ConsentSection } from '@/features/visit-form/ConsentSection';
import { FamilySection } from '@/features/visit-form/FamilySection';
import { emptyForm, fromNote, toRow, type SetField, type VisitFormValues } from '@/features/visit-form/form';
import { IncomeSection } from '@/features/visit-form/IncomeSection';
import { ObservationsSection } from '@/features/visit-form/ObservationsSection';
import { SopSection } from '@/features/visit-form/SopSection';
import { longDate } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { space } from '@/theme/tokens';

/**
 * Wireframe p7: Home Visit Form, split into the six sections Hope Place asked for in the interview:
 * Client Info, Family Background, Financial/Household Income, Observations, SOP criteria, Consent.
 */
export default function VisitForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const { data: visit } = useQuery(() => getVisit(id), [id]);
  const clientId = visit?.client_id;
  const { data: client } = useQuery(async () => (clientId ? getClient(clientId) : null), [clientId]);
  const { data: family = [] } = useQuery(async () => (clientId ? listFamily(clientId) : []), [clientId]);
  const { data: media = [] } = useQuery(async () => (clientId ? listMediaForClient(clientId) : []), [clientId]);
  const [noteId, setNoteId] = useState<string | undefined>();
  const [form, setForm] = useState<VisitFormValues>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getVisitNote(id).then((n) => {
      if (!n) return;
      setNoteId(n.id);
      setForm(fromNote(n));
    });
  }, [id]);

  const set: SetField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const nid = await saveRow('visit_notes', { ...(noteId ? { id: noteId } : {}), visit_id: id, ...toRow(form) });
      setNoteId(nid);
      toast('Saved on this phone');
      router.replace({ pathname: '/visit/[id]/tools', params: { id } });
    } finally {
      setSaving(false);
    }
  };

  if (!visit) return <Screen><AppHeader action="Back" /></Screen>;

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Save Locally" onPress={save} loading={saving} />}>
      <AppHeader action="Back" />
      <Title>Home Visit Form</Title>
      <Subtitle>
        {longDate(visit.visit_date)}
        {visit.time_slot ? ` · ${visit.time_slot}` : ''}
      </Subtitle>

      <ClientInfoSection visit={visit} client={client} />
      <FamilySection clientId={visit.client_id} clientIc={client?.ic_no ?? null} family={family} form={form} set={set} />
      <IncomeSection form={form} set={set} />
      <ObservationsSection form={form} set={set} clientId={visit.client_id} visitId={id} mediaCount={media.length} />
      <SopSection form={form} set={set} />
      <ConsentSection visitId={id} clientId={visit.client_id} />

      <Helper style={{ marginTop: space.lg }}>Everything stays on this phone until there is signal, then syncs.</Helper>
    </Screen>
  );
}

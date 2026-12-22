import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, View, type ScrollViewInstance } from 'react-native';
import { AppHeader, Button, FloatingNav, Helper, RecordingPill, Screen, SectionJump, Subtitle, Title, useToast, type JumpSection } from '@/components';
import { savedMessage } from '@/features/decode/autoTranslate';
import { RecordConsentSheet } from '@/features/recording/RecordConsentSheet';
import { useVisitRecorder } from '@/features/recording/useVisitRecorder';
import { nowIso } from '@/lib/ids';
import { getClient, getConsent, getVisit, getVisitNote, listFamily, listMediaForClient, saveRow } from '@/db/repo';
import { ClientInfoSection } from '@/features/visit-form/ClientInfoSection';
import { ConsentSection } from '@/features/visit-form/ConsentSection';
import { FamilySection } from '@/features/visit-form/FamilySection';
import { emptyForm, fromNote, progressOf, sectionProgress, toRow, type SetField, type VisitFormValues } from '@/features/visit-form/form';
import { IncomeSection } from '@/features/visit-form/IncomeSection';
import { ObservationsSection } from '@/features/visit-form/ObservationsSection';
import { SopSection } from '@/features/visit-form/SopSection';
import { longDate } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { space } from '@/theme/tokens';

/**
 * Wireframe p7: Home Visit Form, split into the six sections Hope Place asked for in the interview:
 * Client Info, Family Background, Financial/Household Income, Observations, SOP criteria, Consent.
 * The ‹ › handle replaces the scroll bar: it shows while scrolling, with the sections in red, yellow or green beside it.
 */
export default function VisitForm() {
  // interview=1: opened from Standard Interview, so it first asks whether to record.
  const { id, interview } = useLocalSearchParams<{ id: string; interview?: string }>();
  const toast = useToast();
  const [asking, setAsking] = useState(interview === '1');
  const rec = useVisitRecorder(id, (rid, uri) => toast(savedMessage(rid, uri)), { notice: true });
  const { data: visit } = useQuery(() => getVisit(id), [id]);
  const clientId = visit?.client_id;
  const { data: client } = useQuery(async () => (clientId ? getClient(clientId) : null), [clientId]);
  const { data: family = [] } = useQuery(async () => (clientId ? listFamily(clientId) : []), [clientId]);
  const { data: media = [] } = useQuery(async () => (clientId ? listMediaForClient(clientId) : []), [clientId]);
  const [noteId, setNoteId] = useState<string | undefined>();
  const [form, setForm] = useState<VisitFormValues>(emptyForm);
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<string, number>>({});
  const scrollY = useRef(new Animated.Value(0)).current;
  const [size, setSize] = useState({ contentH: 0, viewH: 0 });
  const onScrollSize = useCallback((contentH: number, viewH: number) => setSize({ contentH, viewH }), []);
  const drag = useCallback((y: number) => scrollRef.current?.scrollTo({ y, animated: false }), []);
  const { data: consents = [] } = useQuery(
    async () => Promise.all((['RECORDING', 'PHOTO', 'VIDEO', 'FORM'] as const).map((t) => getConsent(id, t))),
    [id],
  );

  useEffect(() => {
    getVisitNote(id).then((n) => {
      if (!n) return;
      setNoteId(n.id);
      setForm(fromNote(n));
    });
  }, [id]);

  useEffect(() => {
    if (rec.error) toast(rec.error);
  }, [rec.error]);

  const consentAndRecord = async () => {
    setAsking(false);
    await saveRow('consents', { visit_id: id, type: 'RECORDING', agreed: 1, agreed_at: nowIso() });
    await rec.start();
  };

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

  const p = sectionProgress(form, family.length);
  const [recConsent, photo, video, formConsent] = consents;
  const sections: JumpSection[] = [
    { key: 'info', title: 'Client Info', status: client ? 'done' : 'todo' },
    { key: 'family', title: 'Family Background', status: p.family },
    { key: 'income', title: 'Household Income', status: p.income },
    { key: 'observations', title: 'Observations', status: p.observations },
    { key: 'sop', title: 'SOP Criteria', status: p.sop },
    { key: 'consent', title: 'Consent', status: progressOf([formConsent, recConsent, photo ?? video].filter(Boolean).length, 3) },
  ];
  const part = (key: string, children: ReactNode) => (
    <View onLayout={(e) => (offsets.current[key] = e.nativeEvent.layout.y)}>{children}</View>
  );
  const jump = (key: string) => scrollRef.current?.scrollTo({ y: Math.max(0, (offsets.current[key] ?? 0) - 8), animated: true });

  return (
    <Screen
      scrollRef={scrollRef}
      onScroll={(y) => scrollY.setValue(y)}
      onScrollSize={onScrollSize}
      scrollOverlay={
        <SectionJump sections={sections} onJump={jump} scrollY={scrollY} {...size} offsets={offsets.current} onDrag={drag} />
      }
      header={rec.recording ? <RecordingPill seconds={rec.seconds} levels={rec.levels} onStop={rec.stop} /> : undefined}
      overlay={
        <>
          <FloatingNav />
          <RecordConsentSheet visible={asking} onConsent={consentAndRecord} onSkip={() => setAsking(false)} />
        </>
      }
      footer={<Button label="Save Locally" onPress={save} loading={saving} />}>
      <AppHeader action="Back" />
      <Title>Home Visit Form</Title>
      <Subtitle>
        {longDate(visit.visit_date)}
        {visit.time_slot ? ` · ${visit.time_slot}` : ''}
      </Subtitle>

      {part('info', <ClientInfoSection visit={visit} client={client} />)}
      {part('family', <FamilySection clientId={visit.client_id} clientIc={client?.ic_no ?? null} family={family} form={form} set={set} />)}
      {part('income', <IncomeSection form={form} set={set} />)}
      {part('observations', <ObservationsSection form={form} set={set} clientId={visit.client_id} visitId={id} mediaCount={media.length} />)}
      {part('sop', <SopSection form={form} set={set} />)}
      {part('consent', <ConsentSection visitId={id} clientId={visit.client_id} />)}

      <Helper style={{ marginTop: space.lg }}>Everything stays on this phone until there is signal, then syncs.</Helper>
    </Screen>
  );
}

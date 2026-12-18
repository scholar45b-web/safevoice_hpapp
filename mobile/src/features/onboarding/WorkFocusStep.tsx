import { ChoiceCard, Subtitle, Title } from '@/components';
import { getSetting, setSetting } from '@/db/repo';

/** What the caseworker mostly does, asked once at first sign-in and shown in Profile. */
export const WORK_FOCUS = [
  { id: 'home_visits', title: 'Home visits and case work', detail: 'Visiting families, interviews and visit forms' },
  { id: 'community', title: 'Community projects', detail: 'Programmes and outreach in one area' },
  { id: 'office', title: 'Office and records', detail: 'Registering clients, schedules and reports' },
  { id: 'supervisor', title: 'Supervising caseworkers', detail: 'Checking cases and the team’s visits' },
] as const;
export type WorkFocus = (typeof WORK_FOCUS)[number]['id'];

export const getWorkFocus = () => getSetting('profile.focus') as Promise<WorkFocus | null>;
export const setWorkFocus = (f: WorkFocus) => setSetting('profile.focus', f);
export const workFocusLabel = (f: string | null | undefined) => WORK_FOCUS.find((w) => w.id === f)?.title ?? null;

export function WorkFocusStep({ value, onChange }: { value: WorkFocus | null; onChange: (f: WorkFocus) => void }) {
  return (
    <>
      <Title>What is your main work?</Title>
      <Subtitle>Pick the one you do most. You can change it later in Profile.</Subtitle>
      {WORK_FOCUS.map((w) => (
        <ChoiceCard key={w.id} title={w.title} detail={w.detail} selected={value === w.id} onPress={() => onChange(w.id)} />
      ))}
    </>
  );
}

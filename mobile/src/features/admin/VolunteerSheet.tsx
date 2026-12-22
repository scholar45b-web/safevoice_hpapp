import { useEffect, useState } from 'react';
import { Button, ChipSelect, Sheet, TextField, useToast } from '@/components';
import { saveRow } from '@/db/repo';
import type { Volunteer } from '@/db/types';
import { phoneOk } from '@/lib/branches';
import { toggle } from '@/lib/search';
import { labelsOf, toStored } from '@/lib/volunteerLabels';
import { LabelEditor } from './LabelEditor';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
const DAY_LABELS = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' };

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Edit this volunteer; leave out to add a new one. */
  volunteer?: Volunteer | null;
  /** Labels used on other volunteers, offered as chips. */
  known?: string[];
  onSaved?: () => void;
}

/** Add or edit a volunteer's details and labels. They don't get an account; the admin calls them. */
export function VolunteerSheet({ visible, onClose, volunteer, known, onSaved }: Props) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [days, setDays] = useState<string[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  useEffect(() => {
    if (!visible) return;
    setName(volunteer?.name ?? '');
    setPhone(volunteer?.phone ?? '');
    setArea(volunteer?.area ?? '');
    setDays((volunteer?.available_days ?? '').split(',').filter(Boolean));
    setLabels(volunteer ? labelsOf(volunteer) : []);
    setNotes(volunteer?.notes ?? '');
  }, [visible, volunteer?.id]);
  const phoneBad = phone.trim().length > 0 && !phoneOk(phone);
  const ok = name.trim().length > 0 && phoneOk(phone);
  const save = async () => {
    await saveRow('volunteers', {
      ...(volunteer ? { id: volunteer.id } : { active: 1 }),
      name: name.trim(),
      phone: phone.trim(),
      area: area.trim() || null,
      available_days: days.length ? DAYS.filter((d) => days.includes(d)).join(',') : null,
      notes: notes.trim() || null,
      ...toStored(labels),
    });
    toast(volunteer ? 'Saved' : 'Volunteer added');
    onSaved?.();
    onClose();
  };
  return (
    <Sheet visible={visible} title={volunteer ? 'Edit volunteer' : 'Add a volunteer'} onClose={onClose} scroll>
      <TextField label="Name" value={name} onChangeText={setName} />
      <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={phoneBad ? 'Use 9 to 15 digits, like +60 12-345 6789' : null} />
      <TextField label="Area (optional)" value={area} onChangeText={setArea} placeholder="Batu Kawa, Kota Samarahan…" />
      <ChipSelect options={DAYS} value={days as (typeof DAYS)[number][]} onChange={(d) => setDays((cur) => toggle(cur, d))} labels={DAY_LABELS} />
      <LabelEditor value={labels} onChange={setLabels} known={known} />
      <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline placeholder="Can bring 2 helpers for big deliveries" />
      <Button label="Save volunteer" onPress={save} disabled={!ok} />
    </Sheet>
  );
}

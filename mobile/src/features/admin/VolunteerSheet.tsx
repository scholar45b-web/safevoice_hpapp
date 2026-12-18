import { useEffect, useState } from 'react';
import { Button, Checkbox, ChipSelect, Sheet, TextField, useToast } from '@/components';
import { saveRow } from '@/db/repo';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
const LABELS = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' };

/** Add someone to the volunteer list. They don't get an account; the admin calls them. */
export function VolunteerSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [car, setCar] = useState(false);
  const [days, setDays] = useState<string[]>([]);
  useEffect(() => {
    if (!visible) return;
    setName('');
    setPhone('');
    setArea('');
    setCar(false);
    setDays([]);
  }, [visible]);
  const ok = name.trim().length > 0 && phone.replace(/\D/g, '').length >= 7;
  const save = async () => {
    await saveRow('volunteers', {
      name: name.trim(),
      phone: phone.trim(),
      area: area.trim() || null,
      has_vehicle: car ? 1 : 0,
      available_days: days.length ? DAYS.filter((d) => days.includes(d)).join(',') : null,
      active: 1,
    });
    toast('Volunteer added');
    onClose();
  };
  return (
    <Sheet visible={visible} title="Add a volunteer" onClose={onClose} scroll>
      <TextField label="Name" value={name} onChangeText={setName} />
      <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <TextField label="Area (optional)" value={area} onChangeText={setArea} placeholder="Riverside, Kota Samarahan…" />
      <Checkbox label="Has a car for deliveries" checked={car} onChange={setCar} />
      <ChipSelect options={DAYS} value={days as (typeof DAYS)[number][]} onChange={(d) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]))} labels={LABELS} />
      <Button label="Save volunteer" onPress={save} disabled={!ok} />
    </Sheet>
  );
}

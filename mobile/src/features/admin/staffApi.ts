import { api } from '@/api/client';
import { updateLocalStaff } from '@/db/adminRepo';
import type { Staff } from '@/db/types';

/**
 * Staff accounts live on the server (passwords never reach phones), so these need signal.
 * In the offline demo there is no server: details change on this phone only, and passwords can't be set.
 */
export type Mode = 'server' | 'demo' | null;

type ServerStaff = Omit<Staff, 'active'> & { active: boolean };
const toLocal = (s: ServerStaff): Staff => ({ ...s, active: s.active ? 1 : 0 });

export async function updateStaff(mode: Mode, id: string, changes: Partial<Omit<Staff, 'active'>> & { active?: boolean }): Promise<void> {
  if (mode !== 'server') {
    const { active, ...rest } = changes;
    await updateLocalStaff({ id, ...rest, ...(active === undefined ? {} : { active: active ? 1 : 0 }) });
    return;
  }
  const res = await api<{ staff: ServerStaff }>(`/staff/${id}`, { method: 'PATCH', body: JSON.stringify(changes) });
  await updateLocalStaff(toLocal(res.staff));
}

export async function setPassword(mode: Mode, id: string, password: string): Promise<void> {
  if (mode !== 'server') throw new Error('The demo has no server, so there are no passwords to change.');
  await api(`/staff/${id}/password`, { method: 'POST', body: JSON.stringify({ password }) });
}

export interface NewStaff {
  name: string;
  email: string;
  phone: string | null;
  area: string | null;
  branch: string | null;
  staff_no: string | null;
  password: string;
}
export async function createStaff(mode: Mode, body: NewStaff): Promise<void> {
  if (mode !== 'server') throw new Error('The demo has no server, so new accounts can only be made when signed in for real.');
  const res = await api<{ staff: ServerStaff }>(`/staff`, { method: 'POST', body: JSON.stringify(body) });
  await updateLocalStaff(toLocal(res.staff));
}

/** A temporary password the admin reads out in person, for example "kch-48213-hope". */
export function tempPassword(): string {
  const n = Math.floor(10000 + Math.random() * 89999);
  const words = ['hope', 'kch', 'river', 'longhouse', 'kenyalang', 'padi'];
  const w = () => words[Math.floor(Math.random() * words.length)];
  return `${w()}-${n}-${w()}`;
}

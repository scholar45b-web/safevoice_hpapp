/**
 * KMK3323 Group G01, shown on Credits. Student emails only: the repo is public, so personal phone numbers
 * go in only once the team agrees they may be public.
 */
export interface TeamMember {
  id: string;
  name: string;
  /** What the team calls them. */
  short: string;
  email: string;
  phone?: string;
}

export const TEAM: TeamMember[] = [
  { id: 'youqi', name: 'Cheong You Qi', short: 'You Qi', email: '103642@siswa.unimas.my' },
  { id: 'elvik', name: 'Elvik Janien', short: 'Elvik', email: '103975@siswa.unimas.my' },
  { id: 'iffah', name: 'Iffah Hazwani Binti Hossen', short: 'Iffah Hazwani', email: '104375@siswa.unimas.my' },
  { id: 'nebline', name: 'Nebline Nelly Binti Zulhelmi', short: 'Nebline Nelly', email: '105362@siswa.unimas.my' },
  { id: 'zulia', name: 'Nurzulia Nabila Binti Zulhelmi', short: 'Zulia', email: '102907@siswa.unimas.my' },
  { id: 'najwa', name: 'Nurnajla Irtiyah Binti Mohd. Alif Hafiz', short: 'Najwa', email: '105856@siswa.unimas.my' },
];

/** The course lecturer, shown under Supervised by. Links are public profile pages the team gave. */
export const LECTURER = {
  id: 'kamal',
  name: 'Dr Mohd Kamal Othman',
  role: 'Course lecturer, KMK3323',
  links: [
    { label: 'UNIMAS Expert profile', url: 'https://expert.unimas.my/profile/854' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/mohd-kamal-othman-6bb30a106/' },
  ],
};

export const memberById = (id: string | undefined) => TEAM.find((m) => m.id === id);

export const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

import { PixelRatio } from 'react-native';

/**
 * SafeVoice design tokens, from the Task 2 style guide and Task 3 wireframes.
 * Screens never use raw hex codes or font names: import from here.
 */
const LIGHT = {
  primary: '#216A67',
  primaryPressed: '#1A5553',
  /** Submit, save and send buttons: blue, so they stand apart from other actions (5.0:1 with white). */
  submit: '#1F65C7',
  submitPressed: '#174F9E',
  /** Blue text and border on an outlined submit button. */
  submitOutline: '#1F65C7',
  primaryTint: '#D6E8E6',
  primarySoft: '#7FBFBB', // secondary action fill seen on Add Booking (pressed/disabled)
  bg: '#F8FFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F7F7',
  text: '#203238',
  textMuted: '#55666B', // 5.6:1 on bg
  textOnPrimary: '#FFFFFF',
  border: '#D6E0DF',
  divider: '#E6EEED',
  toolCard: '#D9D9D9',
  toolCardText: '#203238',
  toolCardBorder: '#C4C4C4',
  avatarBg: '#DCE3E3',
  bannerBg: '#FAF0DA',
  bannerText: '#865A15',
  danger: '#C8384A',
  success: '#2E7D57',
  warning: '#C9B83C',
  info: '#8FB8E6',
  moodBar: '#F08A3C',
  overlay: 'rgba(32, 50, 56, 0.45)',
  /** Behind the helper menu: the feed fades right back. */
  overlayStrong: 'rgba(32, 50, 56, 0.72)',
  onOverlay: '#FFFFFF',
  /** Behind partner logos, which come on white, in day and night mode. */
  logoCard: '#FFFFFF',
  logoCardText: '#55666B',
  footer: '#F1F5F5',
  shadow: '#000000',
};
export type Palette = typeof LIGHT;

/** Night mode: dark surfaces, the same cyan-green lifted so it stays readable. */
const DARK: Palette = {
  primary: '#4FB3AD',
  primaryPressed: '#3E9A94',
  submit: '#2F6FCF',
  submitPressed: '#2559A8',
  submitOutline: '#7FAAEB',
  primaryTint: '#1E3A39',
  primarySoft: '#2F6F6B',
  bg: '#0E1A1C',
  surface: '#172629',
  surfaceMuted: '#1C2E31',
  text: '#E4EFEF',
  textMuted: '#9DB1B4',
  textOnPrimary: '#0E1A1C',
  border: '#2C4044',
  divider: '#223539',
  toolCard: '#25373B',
  toolCardText: '#E4EFEF',
  toolCardBorder: '#33484C',
  avatarBg: '#2A3D41',
  bannerBg: '#3A2F17',
  bannerText: '#EBC67E',
  danger: '#EA7180',
  success: '#5CC08C',
  warning: '#D9C95A',
  info: '#8FB8E6',
  moodBar: '#F08A3C',
  overlay: 'rgba(0, 0, 0, 0.55)',
  overlayStrong: 'rgba(0, 0, 0, 0.8)',
  onOverlay: '#FFFFFF',
  /** Behind partner logos, which come on white, in day and night mode. */
  logoCard: '#FFFFFF',
  logoCardText: '#55666B',
  footer: '#132225',
  shadow: '#000000',
};

/**
 * Day or night, chosen in Profile and read once when the app opens. Styles are built when each screen's file
 * loads, so a change shows the next time SafeVoice is opened from scratch.
 */
export const SCHEME_KEY = 'sv.colorScheme';
function savedScheme(): 'light' | 'dark' {
  try {
    // Loaded lazily so tests and tools that never open the app don't need the native module.
    const { getItem } = require('expo-secure-store') as typeof import('expo-secure-store');
    return getItem(SCHEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
export const scheme = savedScheme();
export const color: Palette = scheme === 'dark' ? DARK : LIGHT;

/** Section progress on long forms: not started, in progress, done. Night mode uses deep fills with light text. */
const PROGRESS_DAY = {
  todo: { fg: '#C8384A', bg: '#FBE4E7', label: 'Not started' },
  part: { fg: '#8A6D0B', bg: '#FAF0DA', label: 'In progress' },
  done: { fg: '#2E7D57', bg: '#DFF1E6', label: 'Done' },
};
const PROGRESS_NIGHT: typeof PROGRESS_DAY = {
  todo: { fg: '#F2788A', bg: '#3A1F25', label: 'Not started' },
  part: { fg: '#E3C65B', bg: '#3A3218', label: 'In progress' },
  done: { fg: '#6FD19B', bg: '#1C3A2B', label: 'Done' },
};
export const progress = scheme === 'dark' ? PROGRESS_NIGHT : PROGRESS_DAY;
export type Progress = keyof typeof PROGRESS_DAY;

/** Schedule calendar: how booked a day is (mockup 2: blue free, green has bookings, orange full). */
const DAY_TONE_DAY = {
  free: { bg: '#DCE9F8', border: '#3A74C4', fg: '#1F3E66', label: 'Free' },
  some: { bg: '#DFF1E6', border: '#2E7D57', fg: '#1E5A3D', label: 'Has bookings' },
  full: { bg: '#FBE3C8', border: '#D9822B', fg: '#7A4210', label: 'Full (6 of 6)' },
};
const DAY_TONE_NIGHT: typeof DAY_TONE_DAY = {
  free: { bg: '#1C2D44', border: '#6D9EE0', fg: '#D3E3F8', label: 'Free' },
  some: { bg: '#1C3A2B', border: '#5CC08C', fg: '#CDEEDA', label: 'Has bookings' },
  full: { bg: '#40290F', border: '#E89A4C', fg: '#F7D6B2', label: 'Full (6 of 6)' },
};
export const dayTone = scheme === 'dark' ? DAY_TONE_NIGHT : DAY_TONE_DAY;
export type DayTone = keyof typeof DAY_TONE_DAY;

/** Visit cards: new intakes stay reddish, done visits fade back. */
const VISIT_TONE_DAY = {
  intakeBg: '#FBECEC',
  intakeTint: '#F7D4D7',
  intake: '#B3263A',
  doneText: '#8A9A9E',
  doneBar: '#8FBDBA',
  freeBg: '#DCE9F8',
  free: '#2C64B4',
};
const VISIT_TONE_NIGHT: typeof VISIT_TONE_DAY = {
  intakeBg: '#331C21',
  intakeTint: '#552832',
  intake: '#F28B99',
  doneText: '#7D9094',
  doneBar: '#4F7F7C',
  freeBg: '#1C2D44',
  free: '#8DB6EE',
};
export const visitTone = scheme === 'dark' ? VISIT_TONE_NIGHT : VISIT_TONE_DAY;

/** Brand colours from the ear-heart icon, used on the loading screen whatever the day or night setting. */
export const brand = {
  teal: '#2A7C77',
  tealDeep: '#1B4F4C',
  cream: '#FAF0DA',
  sage: '#9BB9AC',
  white: '#F5FCFC',
  ring: 'rgba(245, 252, 252, 0.18)',
  track: 'rgba(245, 252, 252, 0.22)',
  footer: 'rgba(245, 252, 252, 0.62)',
} as const;

export const radius = { sm: 8, md: 12, lg: 20, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const touch = { min: 48 } as const;

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  /** Only inside Home Visit tools: signals "a conversation, not a form". */
  story: 'FjordOne_400Regular',
} as const;

/**
 * Text size. Phones set to large text made screens crowded (labels wrapping mid-word), so the phone's text
 * size setting is followed only up to 1.1x. Every font size and line height goes through this.
 */
const MAX_TEXT_SCALE = 1.1;
const systemScale = PixelRatio.getFontScale();
const textFactor = systemScale > MAX_TEXT_SCALE ? MAX_TEXT_SCALE / systemScale : 1;
export const fs = (size: number) => Math.round(size * textFactor * 10) / 10;

export const text = {
  title: { fontFamily: font.semibold, fontSize: fs(28), color: color.text },
  heading: { fontFamily: font.semibold, fontSize: fs(18), color: color.text },
  body: { fontFamily: font.regular, fontSize: fs(16), color: color.text },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text },
  helper: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted },
  overline: { fontFamily: font.semibold, fontSize: fs(11), letterSpacing: 2, color: color.primary },
  story: { fontFamily: font.story, fontSize: fs(20), color: color.text, lineHeight: fs(28) },
} as const;

/** Client category tags. Colours live here so cards never style tags inline. */
export const tagStyle: Record<string, { bg: string; fg: string }> = {
  'Low Income Family': { bg: '#203238', fg: '#FFFFFF' },
  'Single Parent': { bg: '#E3ECF8', fg: '#1F3E66' },
  'Special Needs': { bg: '#F9D9E3', fg: '#7A1F3D' },
  OKU: { bg: '#F9D9E3', fg: '#7A1F3D' },
  'Mental Disability': { bg: '#C8384A', fg: '#FFFFFF' },
  'Critical Illness': { bg: '#FBE3C8', fg: '#7A4210' },
  Elderly: { bg: '#E4E0F5', fg: '#3D2F7A' },
};
export const defaultTag = { bg: color.primaryTint, fg: color.primary };
/** Community-project tags ("Community: Kampung Food Bank") share one colour. */
export const communityTag = { bg: '#FFF1C9', fg: '#6B4E00' };

export const CLIENT_TAGS = Object.keys(tagStyle);

/** Tools page tiles: one colour per kind of capture, so each is found at a glance (phone test round 3).
 * Every fill keeps white text at 4.4:1 or better, in day and night mode. */
export const toolTile = {
  on: '#FFFFFF',
  PHOTO: { fill: '#D2492A', tint: scheme === 'dark' ? '#3A211B' : '#FCE5DD' },
  VIDEO: { fill: '#7A4FD6', tint: scheme === 'dark' ? '#2A2140' : '#ECE4FB' },
  DOCUMENT: { fill: '#A86A00', tint: scheme === 'dark' ? '#3A2C10' : '#FBEFD6' },
  AUDIO: { fill: '#1F65C7', tint: scheme === 'dark' ? '#18283F' : '#DFEAFB' },
} as const;

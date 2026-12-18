import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { color } from '@/theme/tokens';

/**
 * One-colour line icons (Lucide, ISC licence, see assets/icons/LICENSE-lucide.txt), tinted with the app's
 * cyan-green so every screen matches. Keyed by the emoji the screens used before, so a label such as
 * "📷 Take photo" still works: the emoji becomes the icon.
 */
const ICONS = {
  '📅': require('../../assets/icons/calendar.png'),
  '👥': require('../../assets/icons/users.png'),
  '🏠': require('../../assets/icons/house.png'),
  '📊': require('../../assets/icons/chart-column.png'),
  '🤝': require('../../assets/icons/handshake.png'),
  '🌐': require('../../assets/icons/globe.png'),
  '⚙️': require('../../assets/icons/settings.png'),
  '⚠️': require('../../assets/icons/triangle-alert.png'),
  '📷': require('../../assets/icons/camera.png'),
  '📝': require('../../assets/icons/notebook-pen.png'),
  '🎙': require('../../assets/icons/mic.png'),
  '🧭': require('../../assets/icons/compass.png'),
  '☎️': require('../../assets/icons/phone.png'),
  '📞': require('../../assets/icons/phone.png'),
  '📍': require('../../assets/icons/map-pin.png'),
  '🏷': require('../../assets/icons/tag.png'),
  '👤': require('../../assets/icons/user.png'),
  '🔗': require('../../assets/icons/link.png'),
  '📖': require('../../assets/icons/book-open.png'),
  '📄': require('../../assets/icons/file-text.png'),
  '🎬': require('../../assets/icons/video.png'),
  '🔍': require('../../assets/icons/search.png'),
  '✎': require('../../assets/icons/pencil.png'),
  '☰': require('../../assets/icons/menu.png'),
  sun: require('../../assets/icons/sun.png'),
  moon: require('../../assets/icons/moon.png'),
} as const;

export type IconName = keyof typeof ICONS;

export const hasIcon = (s: string | undefined): s is IconName => !!s && s in ICONS;

/** Splits "📷 Take photo" into the icon and the words, or returns the label unchanged. */
export function splitIcon(label: string): { icon?: IconName; text: string } {
  const m = label.match(/^(\S+)\s+([\s\S]*)$/);
  return m && hasIcon(m[1]) ? { icon: m[1], text: m[2] } : { text: label };
}

export function Icon({ name, size = 22, tint = color.primary, style }: { name: IconName; size?: number; tint?: string; style?: StyleProp<ImageStyle> }) {
  return <Image source={ICONS[name]} style={[{ width: size, height: size, tintColor: tint }, style]} accessible={false} />;
}

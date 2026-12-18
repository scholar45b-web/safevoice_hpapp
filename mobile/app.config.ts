import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json.
 * - "preview" (the test APK) may talk to a laptop server over plain http on the same Wi-Fi.
 * - "development" is the live-edit version: it loads screens from `npx expo start` on the laptop. It installs
 *   beside the test APK as "SafeVoice Dev" with its own package name, so both can be on one phone.
 * Production builds keep Android's default and require an https server.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = process.env.APP_VARIANT;
  const dev = variant === 'development';
  const base = config as ExpoConfig;
  return {
    ...base,
    ...(dev && {
      name: 'SafeVoice Dev',
      android: { ...base.android, package: `${base.android?.package}.dev` },
    }),
    plugins: [
      ...(config.plugins ?? []),
      ['expo-build-properties', { android: { usesCleartextTraffic: dev || variant === 'preview' } }],
    ],
  };
};

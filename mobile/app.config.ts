import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json.
 * - "preview" (the test APK) may talk to a laptop server over plain http on the same Wi-Fi.
 * - "development" is the live-edit version: it loads screens from `npx expo start` on the laptop. It installs
 *   beside the test APK as "SafeVoice Dev" with its own package name, so both can be on one phone.
 * Production builds keep Android's default and require an https server.
 *
 * Over-the-air updates: once the app is linked to an Expo project (extra.eas.projectId), the test APK checks the
 * "preview" channel each time it opens and loads the newest published screens. runtimeVersion must change whenever
 * a native package is added, so an update never reaches an app that lacks the parts it needs.
 */
export const RUNTIME_VERSION = '1.0.0';

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = process.env.APP_VARIANT;
  const dev = variant === 'development';
  const base = config as ExpoConfig;
  const projectId = (base.extra?.eas as { projectId?: string } | undefined)?.projectId ?? process.env.EAS_PROJECT_ID;
  const otaOn = !!projectId && !dev;
  return {
    ...base,
    runtimeVersion: RUNTIME_VERSION,
    updates: otaOn
      ? {
          url: `https://u.expo.dev/${projectId}`,
          requestHeaders: { 'expo-channel-name': 'preview' },
          checkAutomatically: 'ON_LOAD',
          // Wait up to 10 seconds for a new update when the app opens, then fall back to the copy it has.
          fallbackToCacheTimeout: 10000,
        }
      : { enabled: false },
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

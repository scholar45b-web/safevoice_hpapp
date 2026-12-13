import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json. The "preview" build (the demo APK) may talk to a laptop server over plain http on the
 * same Wi-Fi. Production builds keep Android's default and require an https server.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const preview = process.env.APP_VARIANT === 'preview';
  return {
    ...(config as ExpoConfig),
    plugins: [
      ...(config.plugins ?? []),
      ['expo-build-properties', { android: { usesCleartextTraffic: preview } }],
    ],
  };
};

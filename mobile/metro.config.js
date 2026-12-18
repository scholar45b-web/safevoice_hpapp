// Default Expo config, plus one redirect: whisper.rn's safe-buffer import goes to a small shim,
// because safe-buffer needs Node's "buffer" module, which isn't in the phone's JavaScript engine.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const shim = path.resolve(__dirname, 'src/lib/shims/safe-buffer.ts');
const fromWhisper = (origin) => origin.includes(`${path.sep}whisper.rn${path.sep}`);
const previous = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, name, platform) => {
  if (name === 'safe-buffer' && fromWhisper(context.originModulePath)) return { type: 'sourceFile', filePath: shim };
  return (previous ?? context.resolveRequest)(context, name, platform);
};

module.exports = config;

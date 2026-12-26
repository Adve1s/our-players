const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// zod exports all its languages from one file, and Metro bundles the 63 the app never uses: 285 KB run at every
// start. English isn't among them: zod's schemas import it on their own.
config.resolver.resolveRequest = (context, name, platform) =>
  name === '../locales/index.js' && /[\\/]zod[\\/]v4[\\/]/.test(context.originModulePath)
    ? { type: 'empty' }
    : context.resolveRequest(context, name, platform);

module.exports = config;

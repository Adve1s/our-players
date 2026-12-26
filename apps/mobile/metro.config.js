const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// zod exports all its languages from one file, and Metro bundles all 63: 285 KB run at every start. English
// stays: zod's schemas import it on their own.
config.resolver.resolveRequest = (context, name, platform) =>
  /^\.\.\/locales\/index\.c?js$/.test(name) && /[\\/]zod[\\/]v4[\\/]/.test(context.originModulePath)
    ? { type: 'empty' }
    : context.resolveRequest(context, name, platform);

module.exports = config;

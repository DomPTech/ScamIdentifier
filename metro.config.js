// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);
// Added this for the spellcheck to work
config.resolver.assetExts.push('aff', 'dic');

module.exports = config;

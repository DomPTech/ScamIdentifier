// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Enable bundling the Mirage .cact model weights and .wasm binaries
config.resolver.assetExts.push('cact', 'wasm');

module.exports = config;

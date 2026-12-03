const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// Copies the Mirage page and engine files from public/cactus into the Android app's assets
module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (config) => {
      const source = path.join(config.modRequest.projectRoot, 'public', 'cactus');
      const target = path.join(config.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets', 'cactus');
      fs.cpSync(source, target, { recursive: true });
      return config;
    },
  ]);

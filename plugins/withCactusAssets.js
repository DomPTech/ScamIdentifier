/*
  This bundles the Cactus page, engine and model files into the native apps as a folder
  named "cactus" so the hidden WebView can load the cactus runtime HTML file. 
*/

const { withDangerousMod, withXcodeProject } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const FOLDER = path.join('public', 'cactus');

// Android: copy the folder into the app's assets, which is read at file:///android_asset/cactus/
const withAndroidAssets = (config) =>
  withDangerousMod(config, [
    'android',
    (config) => {
      const source = path.join(config.modRequest.projectRoot, FOLDER);
      const target = path.join(config.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets', 'cactus');
      fs.cpSync(source, target, { recursive: true });
      return config;
    },
  ]);

// iOS: add the folder to the Xcode project as a folder reference
const withIosAssets = (config) =>
  withXcodeProject(config, (config) => {
    const project = config.modResults;
    const source = path.join(config.modRequest.projectRoot, FOLDER);
    const file = project.addResourceFile(path.relative(config.modRequest.platformProjectRoot, source), {
      lastKnownFileType: 'folder',
      target: project.getTarget('com.apple.product-type.application')?.uuid,
    });

    if (file) {
      // Remove the unset fields that the xcode library writes as the text "undefined"
      const entry = project.pbxFileReferenceSection()[file.fileRef];
      delete entry.fileEncoding;
      delete entry.explicitFileType;
    }
    return config;
  });

module.exports = (config) => withIosAssets(withAndroidAssets(config));

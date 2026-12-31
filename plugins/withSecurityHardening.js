const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Plugin de Expo para endurecimiento de seguridad en Android:
 * - allowBackup="false": impide respaldos automáticos no cifrados (ADB / nube).
 * - usesCleartextTraffic="false": bloquea conexiones HTTP sin cifrar (solo HTTPS).
 */
module.exports = function withSecurityHardening(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application?.[0];
    if (application && application.$) {
      application.$['android:allowBackup'] = 'false';
      application.$['android:usesCleartextTraffic'] = 'false';
    }
    return modConfig;
  });
};

const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Plugin de Expo para firmar el APK de release con una clave estable.
 *
 * En CI (GitHub Actions) se definen las variables:
 * - ANDROID_KEYSTORE_PATH: ruta al keystore decodificado desde un secreto
 * - ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD
 *
 * Cuando ANDROID_KEYSTORE_PATH está presente, el build de release usa la
 * firma estable en lugar de la firma de depuración. Sin esa variable
 * (desarrollo local), todo sigue usando la firma de depuración.
 *
 * Opcionalmente, ANDROID_VERSION_CODE fija el versionCode del APK.
 */
module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;

    const versionCode = process.env.ANDROID_VERSION_CODE;
    if (/^\d+$/.test(versionCode || '')) {
      contents = contents.replace(/(\bversionCode\s+)\d+/, `$1${versionCode}`);
    }

    if (
      process.env.ANDROID_KEYSTORE_PATH &&
      !contents.includes('signingConfigs.release')
    ) {
      contents = contents.replace(
        /(signingConfigs\s*\{\s*debug\s*\{[^}]*\}\s*)\}/,
        `$1
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }`
      );

      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)(signingConfig\s+signingConfigs\.debug)/,
        '$1signingConfig signingConfigs.release'
      );
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
};

// Expo config plugin for ekyc-id-react-native. Add "ekyc-id-react-native" to `plugins` in app.json.
//
// - Android: the native SDK (com.github.EKYCSolutions:ekyc-id-android) is published on JitPack,
//   which apps must list as a repository; also declares the CAMERA permission.
// - Android: sets `android.uniquePackageNames=false`. The SDK's TensorFlow Lite support library
//   resolves to com.google.ai.edge.litert:litert-support and litert-support-api, which share the
//   namespace org.tensorflow.lite.support; AGP 9 rejects that by default. AGP 10 will make the
//   check mandatory, so the lasting fix is in the native SDK's dependencies.
// - iOS: camera and microphone (liveness video recording) usage descriptions.
//
// The iOS deployment target needs no change: Expo SDK 58 already requires 16.4, above EkycID's 15.5.
const {
  AndroidConfig,
  createRunOncePlugin,
  withGradleProperties,
  withInfoPlist,
  withProjectBuildGradle,
} = require('expo/config-plugins');

const pkg = require('./package.json');

const JITPACK = "maven { url 'https://jitpack.io' }";

const CAMERA_DEFAULT = 'Allow $(PRODUCT_NAME) to use the camera to scan your identity documents and face.';
const MICROPHONE_DEFAULT = 'Allow $(PRODUCT_NAME) to use the microphone while recording the liveness check.';

function addJitPack(buildGradle) {
  if (/jitpack\.io/.test(buildGradle)) {
    return buildGradle;
  }
  const allProjects = /allprojects\s*\{\s*repositories\s*\{/;
  if (!allProjects.test(buildGradle)) {
    throw new Error(
      'ekyc-id-react-native: could not find `allprojects { repositories { ... } }` in android/build.gradle. ' +
        `Add ${JITPACK} to your project repositories manually.`
    );
  }
  return buildGradle.replace(allProjects, (match) => `${match}\n    ${JITPACK}`);
}

/**
 * @param {import('expo/config-plugins').ExpoConfig} config
 * @param {{ cameraPermission?: string | false, microphonePermission?: string | false }} [props]
 */
function withEkycId(config, props = {}) {
  config = withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('ekyc-id-react-native: only a Groovy android/build.gradle is supported.');
    }
    cfg.modResults.contents = addJitPack(cfg.modResults.contents);
    return cfg;
  });

  config = withGradleProperties(config, (cfg) => {
    const key = 'android.uniquePackageNames';
    cfg.modResults = cfg.modResults.filter((item) => !(item.type === 'property' && item.key === key));
    cfg.modResults.push({ type: 'property', key, value: 'false' });
    return cfg;
  });

  config = AndroidConfig.Permissions.withPermissions(config, ['android.permission.CAMERA']);

  config = withInfoPlist(config, (cfg) => {
    const { cameraPermission, microphonePermission } = props;
    if (cameraPermission !== false) {
      cfg.modResults.NSCameraUsageDescription =
        cameraPermission || cfg.modResults.NSCameraUsageDescription || CAMERA_DEFAULT;
    }
    if (microphonePermission !== false) {
      cfg.modResults.NSMicrophoneUsageDescription =
        microphonePermission || cfg.modResults.NSMicrophoneUsageDescription || MICROPHONE_DEFAULT;
    }
    return cfg;
  });

  return config;
}

module.exports = createRunOncePlugin(withEkycId, pkg.name, pkg.version);
module.exports.addJitPack = addJitPack;

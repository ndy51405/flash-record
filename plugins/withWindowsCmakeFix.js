const { withAppBuildGradle } = require("@expo/config-plugins");

/**
 * Shortens CMake staging and object paths on Windows so Ninja does not hit MAX_PATH (260 chars).
 */
module.exports = function withWindowsCmakeFix(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      return mod;
    }

    let contents = mod.modResults.contents;
    if (contents.includes("CMAKE_OBJECT_PATH_MAX")) {
      return mod;
    }

    const defaultConfigAnchor = "defaultConfig {";
    if (contents.includes(defaultConfigAnchor)) {
      contents = contents.replace(
        defaultConfigAnchor,
        `${defaultConfigAnchor}
        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=220"
            }
        }`
      );
    }

    const androidAnchor = "android {";
    if (contents.includes(androidAnchor)) {
      contents = contents.replace(
        androidAnchor,
        `${androidAnchor}
    if (System.getProperty("os.name").toLowerCase().contains("windows")) {
        externalNativeBuild {
            cmake {
                buildStagingDirectory new File("C:/Temp/fr-cxx")
            }
        }
    }`
      );
    }

    mod.modResults.contents = contents;
    return mod;
  });
};

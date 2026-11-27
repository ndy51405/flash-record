const { withProjectBuildGradle } = require("@expo/config-plugins");

/**
 * Shortens CMake staging and object paths on Windows across all Android subprojects
 * (including :app and native modules like react-native-reanimated) so Ninja does not
 * hit MAX_PATH (260 chars).
 */
module.exports = function withWindowsCmakeFix(config) {
  return withProjectBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      return mod;
    }

    let contents = mod.modResults.contents;
    if (contents.includes("CMAKE_OBJECT_PATH_MAX")) {
      return mod;
    }

    const snippet = `
if (System.getProperty("os.name").toLowerCase().contains("windows")) {
  subprojects { subproject ->
    def configureWindowsCmake = {
      def androidExt = subproject.extensions.findByName("android")
      if (androidExt != null) {
        if (androidExt.externalNativeBuild?.cmake != null) {
          androidExt.externalNativeBuild.cmake.buildStagingDirectory = new File("C:/t", subproject.name)
        }
        if (androidExt.defaultConfig?.externalNativeBuild?.cmake != null) {
          androidExt.defaultConfig.externalNativeBuild.cmake.arguments("-DCMAKE_OBJECT_PATH_MAX=240")
        }
      }
    }
    subproject.plugins.withId("com.android.application") { configureWindowsCmake() }
    subproject.plugins.withId("com.android.library") { configureWindowsCmake() }
  }
}
`;

    const anchor = 'apply plugin: "expo-root-project"';
    if (contents.includes(anchor)) {
      contents = contents.replace(anchor, `${snippet.trimStart()}\n${anchor}`);
    } else {
      contents = `${contents.trimEnd()}\n${snippet}`;
    }

    mod.modResults.contents = contents;
    return mod;
  });
};

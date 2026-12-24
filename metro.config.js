const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

config.resolver.extraNodeModules = {
  context: __dirname + "/src/context",
  components: __dirname + "/src/components",
  constants: __dirname + "/src/constants",
  navigation: __dirname + "/src/navigation",
  styles: __dirname + "/src/styles",
  api: __dirname + "/src/api",
  screens: __dirname + "/src/screens",
  profile: __dirname + "/src/profile"
};

module.exports = config;

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "module-resolver",
        {
          root: ["./src"],
          alias: {
            "@": "./src",
            "@/components": "./src/components",
            "@/screens": "./src/screens",
            "@/db": "./src/db",
            "@/repositories": "./src/repositories",
            "@/store": "./src/store",
            "@/navigation": "./src/navigation",
            "@/services": "./src/services",
            "@/utils": "./src/utils",
            "@/models": "./src/models",
            "@/theme": "./src/theme",
          },
        },
      ],
      // Reanimated plugin must be listed last
      "react-native-reanimated/plugin",
    ],
  };
};

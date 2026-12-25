module.exports = function (api) {
  api.cache(true);
  return {
    // babel-preset-expo includes expo-router's transforms (the old "expo-router/babel" plugin was removed).
    presets: ["babel-preset-expo"],
  };
};

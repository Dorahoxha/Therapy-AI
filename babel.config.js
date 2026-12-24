module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./src'],   // base folder for absolute imports
          alias: {
            components: './src/components',
            constants: './src/constants',
            context: './src/context',
            screens: './src/screens',
            assets: './assets',
            navigation: './src/navigation',
            styles: './src/styles',
            profile: './src/profile',
            api: './src/api',
          },
          extensions: ['.js', '.ts', '.tsx', '.json']
        }
      ]
    ]
  };
};

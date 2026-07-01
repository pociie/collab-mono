import globals from 'globals';

export const configurationRuntimeFiles = {
  files: ['config/**/*.js'],
  languageOptions: {
    globals: {
      ...globals.es2022,
      ...globals.node,
    },
  },
};

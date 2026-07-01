import globals from 'globals';

export const nodeRuntimeScripts = {
  files: ['**/*.mjs'],
  languageOptions: {
    globals: {
      ...globals.es2022,
      ...globals.node,
    },
  },
};

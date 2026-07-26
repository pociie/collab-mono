import globals from 'globals';

export const nodeRuntimeScripts = {
  files: ['**/*.{js,mjs,cjs}'],
  languageOptions: {
    globals: {
      ...globals.es2022,
      ...globals.node,
      AbortController: 'readonly',
      fetch: 'readonly',
    },
  },
};

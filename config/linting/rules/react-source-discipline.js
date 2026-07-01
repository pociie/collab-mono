import globals from 'globals';
import { backendSourceRules } from '@collab/config/linting/rules/backend-source-discipline';

export const reactSourceDiscipline = {
  files: ['src/**/*.{ts,tsx}'],
  languageOptions: {
    globals: {
      ...globals.browser,
      ...globals.es2022,
    },
    parserOptions: {
      ecmaFeatures: { jsx: true },
    },
  },
  rules: backendSourceRules,
};

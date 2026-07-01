import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';
import { reactAppLintScope } from '@collab/config/linting/rules/react-app-lint-scope';
import { reactSourceDiscipline } from '@collab/config/linting/rules/react-source-discipline';
import { reactRenderingRuntime } from '@collab/config/linting/rules/react-rendering-runtime';
import { reactProjectBoundaries } from '@collab/config/linting/rules/react-project-boundaries';

export default tseslint.config(
  reactAppLintScope,
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,
  reactSourceDiscipline,
  reactRenderingRuntime,
  ...reactProjectBoundaries,
);

import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';
import { workspaceLintScope } from '@collab/config/linting/rules/workspace-lint-scope';
import { configurationRuntimeFiles } from '@collab/config/linting/rules/configuration-runtime-files';
import { nodeRuntimeScripts } from '@collab/config/linting/rules/node-runtime-scripts';
import { backendSourceDiscipline } from '@collab/config/linting/rules/backend-source-discipline';
import { nestjsDependencyInjectionBoundary } from '@collab/config/linting/rules/nestjs-dependency-injection-boundary';

export default tseslint.config(
  workspaceLintScope,
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,
  configurationRuntimeFiles,
  nodeRuntimeScripts,
  backendSourceDiscipline,
  nestjsDependencyInjectionBoundary,
);

# Linting Configuration

This directory owns workspace-wide ESLint policy.

Root `eslint.config.js` is kept as the standard ESLint discovery entrypoint and
delegates to `@collab/config/linting`. React keeps a local
`apps/web/react/eslint.config.js` entrypoint for package-local execution, but its
rules are maintained here through `@collab/config/linting/react-app`.

Rule files are named by responsibility rather than by technology alone:

- `workspace-lint-scope.js`: repository-wide source inclusion and exclusions.
- `configuration-runtime-files.js`: Node globals for shared config modules.
- `node-runtime-scripts.js`: Node globals for executable `.mjs` scripts.
- `backend-source-discipline.js`: TypeScript import and source hygiene policy.
- `nestjs-dependency-injection-boundary.js`: NestJS runtime/DI exceptions.
- `react-app-lint-scope.js`: React app source inclusion and exclusions.
- `react-source-discipline.js`: browser TypeScript source hygiene policy.
- `react-rendering-runtime.js`: React Hooks and Vite refresh checks.
- `react-project-boundaries.js`: React app import boundary rules.

export const qualityPaths = {
  formatting: {
    config: 'config/formatting/prettier.config.js',
    ignore: 'config/formatting/prettierignore',
    runner: 'config/formatting/run-prettier.mjs',
    readme: 'config/formatting/README.md',
  },
  linting: {
    config: 'config/linting/eslint.config.js',
    reactAppConfig: 'config/linting/react-app.config.js',
    rulesRoot: 'config/linting/rules',
    readme: 'config/linting/README.md',
  },
  discoveryEntrypoints: {
    eslint: 'eslint.config.js',
    prettier: 'prettier.config.js',
    reactAppEslint: 'apps/web/react/eslint.config.js',
  },
  packageSurface: {
    manifest: 'config/package.json',
  },
};

export function collectQualityContractPaths() {
  return collectStringLeaves(qualityPaths);
}

function collectStringLeaves(value) {
  if (typeof value === 'string') return [value];
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(collectStringLeaves);
}

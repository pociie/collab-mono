const componentModule = '^apps/components/[^/]+/[^/]+/';
const testPath = '(^|/)(test|tests|fixtures)/|\\.(test|spec)\\.[^/]+$';

module.exports = {
  forbidden: [
    {
      name: 'no-circular-dependencies',
      severity: 'error',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'domain-must-not-depend-on-adapters',
      severity: 'error',
      from: {
        path: `${componentModule}domain/`,
      },
      to: {
        path: `${componentModule}adapters/`,
      },
    },
    {
      name: 'domain-must-not-depend-on-composition',
      severity: 'error',
      from: {
        path: `${componentModule}domain/`,
      },
      to: {
        path: `${componentModule}composition/`,
      },
    },
    {
      name: 'application-must-not-depend-on-adapter-implementation',
      severity: 'warn',
      from: {
        path: `${componentModule}application/`,
        pathNot: testPath,
      },
      to: {
        path: `${componentModule}adapters/`,
      },
    },
    {
      name: 'supporting-domain-must-not-access-core-domain-internals',
      severity: 'error',
      from: {
        path: '^apps/components/supporting-domain/',
      },
      to: {
        path: '^apps/components/core-domain/[^/]+/(domain|application|adapters|composition)/',
      },
    },
    {
      name: 'production-code-must-not-import-tests',
      severity: 'error',
      from: {
        pathNot: testPath,
      },
      to: {
        path: testPath,
      },
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: './tsconfig.json',
    },
    doNotFollow: {
      path: 'node_modules',
    },
    exclude: {
      path: '(^|/)(dist|coverage|generated|node_modules|rag_storage)/',
    },
  },
};

const componentModule = '^apps/components/[^/]+/[^/]+/';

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
        pathNot: '(test|tests|fixtures)/',
      },
      to: {
        path: '(test|tests|fixtures)/',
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
      path: '(^|/)(dist|coverage|node_modules|rag_storage)/',
    },
  },
};

export const moduleBoundaries = [
  {
    key: 'engine',
    layer: 'engine',
    currentPath: 'shared',
    targetPath: 'shared',
    packageName: '@collab/engine',
    deprecatedPackageNames: [],
  },
  {
    key: 'feature-agent-runtime',
    layer: 'feature',
    currentPath: 'core-domain/agent-runtime',
    targetPath: 'core-domain/agent-runtime',
    packageName: '@collab/feature-agent-runtime',
    deprecatedPackageNames: ['@collab/feature-agent'],
  },
  {
    key: 'feature-conversation',
    layer: 'feature',
    currentPath: 'core-domain/conversation',
    targetPath: 'core-domain/conversation',
    packageName: '@collab/feature-conversation',
    deprecatedPackageNames: ['@collab/feature-chat'],
  },
  {
    key: 'feature-team-collaboration',
    layer: 'feature',
    currentPath: 'core-domain/team-collaboration',
    targetPath: 'core-domain/team-collaboration',
    packageName: '@collab/feature-team-collaboration',
    deprecatedPackageNames: ['@collab/feature-team'],
    contractSchemaFactory: 'createTeamInboundJsonSchemas',
    legacyKeys: ['team'],
  },
  {
    key: 'feature-workspace-model',
    layer: 'feature',
    currentPath: 'core-domain/workspace',
    targetPath: 'core-domain/workspace',
    packageName: '@collab/feature-workspace-model',
    deprecatedPackageNames: ['@collab/feature-workspace'],
    contractSchemaFactory: 'createWorkspaceInboundJsonSchemas',
    legacyKeys: ['workspace'],
  },
  {
    key: 'service-reporting',
    layer: 'service',
    currentPath: 'generic-sub-domain/reporting',
    targetPath: 'generic-sub-domain/reporting',
    packageName: '@collab/service-reporting',
    deprecatedPackageNames: ['@collab/service-report'],
  },
  {
    key: 'service-provenance',
    layer: 'service',
    currentPath: 'generic-sub-domain/provenance',
    targetPath: 'generic-sub-domain/provenance',
    packageName: '@collab/service-provenance',
    deprecatedPackageNames: ['@collab/service-tracker'],
  },
  {
    key: 'service-plugin-catalog',
    layer: 'service',
    currentPath: 'generic-sub-domain/plugin-catalog',
    targetPath: 'generic-sub-domain/plugin-catalog',
    packageName: '@collab/service-plugin-catalog',
    deprecatedPackageNames: ['@collab/service-plugin-settings'],
  },
  {
    key: 'e2e',
    layer: 'test',
    currentPath: 'e2e',
    targetPath: 'e2e',
    packageName: '@collab/e2e',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-chat-gateway',
    layer: 'app-service',
    currentPath: 'apps/components/chat-gateway',
    targetPath: 'apps/components/chat-gateway',
    packageName: '@collab/app-chat-gateway',
    deprecatedPackageNames: ['@collab/app-chat'],
    daprAppId: 'app-chat',
  },
  {
    key: 'app-team-api',
    layer: 'app-service',
    currentPath: 'apps/components/admin',
    targetPath: 'apps/components/admin',
    packageName: '@collab/app-team-api',
    deprecatedPackageNames: ['@collab/app-team'],
  },
  {
    key: 'app-workspace-api',
    layer: 'app-service',
    currentPath: 'apps/components/board',
    targetPath: 'apps/components/board',
    packageName: '@collab/app-workspace-api',
    deprecatedPackageNames: ['@collab/app-workspace'],
    daprAppId: 'app-workspace',
  },
  {
    key: 'app-report',
    layer: 'app-service',
    currentPath: 'apps/components/report',
    targetPath: 'apps/components/report',
    packageName: '@collab/app-report',
    deprecatedPackageNames: ['@collab/app-report-sidecar'],
    daprAppId: 'app-report',
  },
  {
    key: 'app-provenance',
    layer: 'app-service',
    currentPath: 'apps/components/provenance',
    targetPath: 'apps/components/provenance',
    packageName: '@collab/app-provenance',
    deprecatedPackageNames: ['@collab/app-tracker', '@collab/app-provenance-sidecar'],
    daprAppId: 'app-provenance',
  },
  {
    key: 'app-plugin-catalog',
    layer: 'app-service',
    currentPath: 'apps/components/plugin-catalog',
    targetPath: 'apps/components/plugin-catalog',
    packageName: '@collab/app-plugin-catalog',
    deprecatedPackageNames: ['@collab/app-plugin-settings', '@collab/app-plugin-catalog-sidecar'],
  },
  {
    key: 'app-web-shared',
    layer: 'web-lib',
    currentPath: 'apps/web/shared',
    targetPath: 'apps/web/shared',
    packageName: '@collab/web-shared',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-web-react',
    layer: 'web-app',
    currentPath: 'apps/web/react',
    targetPath: 'apps/web/react',
    packageName: '@collab/app-web',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-metrix-observer',
    layer: 'web-app',
    currentPath: 'apps/web/metrix-observer',
    targetPath: 'apps/web/metrix-observer',
    packageName: '@collab/app-metrix-observer',
    deprecatedPackageNames: [],
  },
];

const aliases = new Map();
for (const boundary of moduleBoundaries) {
  aliases.set(boundary.key, boundary);
  aliases.set(boundary.packageName, boundary);
  boundary.legacyKeys?.forEach(key => aliases.set(key, boundary));
}

export const moduleBoundary = key => {
  const boundary = aliases.get(key);
  if (!boundary) {
    throw new Error(`Unknown module boundary: ${key}`);
  }
  return boundary;
};

export const modulePath = key => moduleBoundary(key).currentPath;

export const moduleTargetPath = key => moduleBoundary(key).targetPath;

export const moduleFile = (key, path = '') => {
  const root = modulePath(key);
  return path ? `${root}/${path}` : root;
};

export const packageNameByPath = path => {
  const boundary = moduleBoundaries.find(item => item.currentPath === path);
  return boundary?.packageName;
};

export const expectedPackageNames = () => (
  new Map(moduleBoundaries.map(({ currentPath, packageName }) => [currentPath, packageName]))
);

export const deprecatedPackageNames = () => (
  moduleBoundaries.flatMap(({ deprecatedPackageNames = [] }) => deprecatedPackageNames)
);

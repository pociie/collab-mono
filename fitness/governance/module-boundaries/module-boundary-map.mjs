export const moduleBoundaries = [
  {
    key: 'engine',
    layer: 'engine',
    currentPath: 'engine',
    targetPath: 'engine',
    packageName: '@collab/engine',
    deprecatedPackageNames: [],
  },
  {
    key: 'feature-agent-runtime',
    layer: 'feature',
    currentPath: 'features/agent-runtime',
    targetPath: 'features/agent-runtime',
    packageName: '@collab/feature-agent-runtime',
    deprecatedPackageNames: ['@collab/feature-agent'],
  },
  {
    key: 'feature-conversation',
    layer: 'feature',
    currentPath: 'features/conversation',
    targetPath: 'features/conversation',
    packageName: '@collab/feature-conversation',
    deprecatedPackageNames: ['@collab/feature-chat'],
  },
  {
    key: 'feature-team-collaboration',
    layer: 'feature',
    currentPath: 'features/team-collaboration',
    targetPath: 'features/team-collaboration',
    packageName: '@collab/feature-team-collaboration',
    deprecatedPackageNames: ['@collab/feature-team'],
    contractSchemaFactory: 'createTeamInboundJsonSchemas',
    legacyKeys: ['team'],
  },
  {
    key: 'feature-workspace-model',
    layer: 'feature',
    currentPath: 'features/workspace-model',
    targetPath: 'features/workspace-model',
    packageName: '@collab/feature-workspace-model',
    deprecatedPackageNames: ['@collab/feature-workspace'],
    contractSchemaFactory: 'createWorkspaceInboundJsonSchemas',
    legacyKeys: ['workspace'],
  },
  {
    key: 'service-reporting',
    layer: 'service',
    currentPath: 'services/reporting',
    targetPath: 'services/reporting',
    packageName: '@collab/service-reporting',
    deprecatedPackageNames: ['@collab/service-report'],
  },
  {
    key: 'service-provenance',
    layer: 'service',
    currentPath: 'services/provenance',
    targetPath: 'services/provenance',
    packageName: '@collab/service-provenance',
    deprecatedPackageNames: ['@collab/service-tracker'],
  },
  {
    key: 'service-plugin-catalog',
    layer: 'service',
    currentPath: 'services/plugin-catalog',
    targetPath: 'services/plugin-catalog',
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
    key: 'team-contracts',
    layer: 'service',
    currentPath: 'services/team-contracts',
    targetPath: 'services/team-contracts',
    packageName: '@collab/team-contracts',
    deprecatedPackageNames: ['@collab/service-team'],
  },
  {
    key: 'workspace-contracts',
    layer: 'service',
    currentPath: 'services/workspace-contracts',
    targetPath: 'services/workspace-contracts',
    packageName: '@collab/workspace-contracts',
    deprecatedPackageNames: ['@collab/service-workspace'],
  },
  {
    key: 'app-chat-gateway',
    layer: 'app-service',
    currentPath: 'apps/services/chat-gateway',
    targetPath: 'apps/services/chat-gateway',
    packageName: '@collab/app-chat-gateway',
    deprecatedPackageNames: ['@collab/app-chat'],
    daprAppId: 'app-chat',
  },
  {
    key: 'app-team-api',
    layer: 'app-service',
    currentPath: 'apps/services/team-api',
    targetPath: 'apps/services/team-api',
    packageName: '@collab/app-team-api',
    deprecatedPackageNames: ['@collab/app-team'],
  },
  {
    key: 'app-workspace-api',
    layer: 'app-service',
    currentPath: 'apps/services/workspace-api',
    targetPath: 'apps/services/workspace-api',
    packageName: '@collab/app-workspace-api',
    deprecatedPackageNames: ['@collab/app-workspace'],
    daprAppId: 'app-workspace',
  },
  {
    key: 'app-report',
    layer: 'app-service',
    currentPath: 'apps/services/report',
    targetPath: 'apps/services/report',
    packageName: '@collab/app-report',
    deprecatedPackageNames: ['@collab/app-report-sidecar'],
    daprAppId: 'app-report',
  },
  {
    key: 'app-provenance',
    layer: 'app-service',
    currentPath: 'apps/services/provenance-app',
    targetPath: 'apps/services/provenance-app',
    packageName: '@collab/app-provenance',
    deprecatedPackageNames: ['@collab/app-tracker', '@collab/app-provenance-sidecar'],
    daprAppId: 'app-provenance',
  },
  {
    key: 'app-plugin-catalog',
    layer: 'app-service',
    currentPath: 'apps/services/plugin-catalog-app',
    targetPath: 'apps/services/plugin-catalog-app',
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

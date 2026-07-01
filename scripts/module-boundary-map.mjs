export const moduleBoundaries = [
  {
    key: 'feature-agent-runtime',
    layer: 'feature',
    currentPath: 'core/agent-runtime',
    targetPath: 'core/agent-runtime',
    packageName: '@collab/feature-agent-runtime',
    deprecatedPackageNames: ['@collab/feature-agent'],
  },
  {
    key: 'feature-conversation',
    layer: 'feature',
    currentPath: 'core/conversation',
    targetPath: 'core/conversation',
    packageName: '@collab/feature-conversation',
    deprecatedPackageNames: ['@collab/feature-chat'],
  },
  {
    key: 'feature-team-collaboration',
    layer: 'feature',
    currentPath: 'core/team-collaboration',
    targetPath: 'core/team-collaboration',
    packageName: '@collab/feature-team-collaboration',
    deprecatedPackageNames: ['@collab/feature-team'],
    contractSchemaFactory: 'createTeamInboundJsonSchemas',
    legacyKeys: ['team'],
  },
  {
    key: 'feature-workspace-model',
    layer: 'feature',
    currentPath: 'core/workspace-model',
    targetPath: 'core/workspace-model',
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
    currentPath: 'apps/components/team-api',
    targetPath: 'apps/components/team-api',
    packageName: '@collab/app-team-api',
    deprecatedPackageNames: ['@collab/app-team'],
  },
  {
    key: 'app-workspace-api',
    layer: 'app-service',
    currentPath: 'apps/components/workspace-api',
    targetPath: 'apps/components/workspace-api',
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

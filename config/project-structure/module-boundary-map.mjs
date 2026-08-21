export const moduleBoundaries = [
  {
    key: 'config',
    layer: 'config',
    currentPath: 'config',
    targetPath: 'config',
    packageName: '@collab/config',
    deprecatedPackageNames: [],
  },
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
    currentPath: 'apps/components/core-domain/agent-runtime',
    targetPath: 'apps/components/core-domain/agent-runtime',
    packageName: '@collab/feature-agent-runtime',
    deprecatedPackageNames: ['@collab/feature-agent'],
    governance: {
      contextMapPolicy: {
        forbiddenPackageDependencies: ['@collab/feature-conversation'],
      },
      packageExportPolicy: {
        allowedExports: [
          '.',
          './inbound',
          './read-model',
          './runtime-orchestration',
          './composition',
        ],
      },
      compositionSurfacePolicy: {
        allowedExports: [
          'DynamicWorkflowPreparationUseCases',
          'NegotiationSessionUseCases',
          'RuntimeContextDiscoveryUseCases',
          'RuntimeContextDiscoveryUseCasesInput',
          'RuntimeExecutionPreparationUseCases',
          'RuntimeModelAdapters',
          'RuntimeModeUseCases',
          'RuntimeSessionAdapters',
          'WorkflowPlanningUseCases',
          'dynamicWorkflowPreparationUseCases',
          'modelInteractionUseCases',
          'negotiationSessionUseCases',
          'qualityObservationUseCases',
          'runtimeContextDiscoveryUseCases',
          'runtimeExecutionPreparationUseCases',
          'runtimeModelAdapters',
          'runtimeModeUseCases',
          'runtimeSessionAdapters',
          'workflowPlanningUseCases',
        ],
        forbiddenExports: [
          'AgentDefinitionRepository',
          'AgentExecutionSelection',
          'AgentRuntimeDriver',
          'AgentRuntimeDriverBuilderRegistry',
          'CreateAgentRuntimeDriverInput',
          'CreateSqliteSessionStoreInput',
          'CreateWorkflowAIClientInput',
          'ExecutionSurface',
          'HarnessMetricConfigRepository',
          'LocalCliAgentRuntimeDriver',
          'ModelInteractionFactories',
          'ModelInteractionInput',
          'ModelInteractionUseCases',
          'NodeCliCommandRunner',
          'QualityObservationRepositories',
          'QualityObservationUseCases',
          'RuntimePreparationOptions',
          'RuntimePreparationUseCases',
          'RuntimeSurfaceDriverBuilder',
          'SessionRecallPort',
          'WorkflowAIClientCreation',
          'WorkflowQualityProfileRepository',
          'modelProviderAuthAliases',
          'nodeWorkspaceContextHydrator',
          'qualityProfileWithRuntimeProposals',
          'runtimeAgentClaimForChat',
          'runtimeAgentProfileSummary',
          'runtimeContextRefsWithinBudget',
          'runtimeFilesystemSandboxForChat',
          'runtimeToolPolicyForChat',
        ],
      },
      shapePolicy: {
        allowedChildDirectories: {
          application: ['model-execution', 'tool-runtime'],
        },
      },
      rootFacadePolicy: {
        forbiddenSpecifiers: ['./runtime-orchestration'],
      },
    },
  },
  {
    key: 'feature-conversation',
    layer: 'feature',
    currentPath: 'apps/components/core-domain/conversation',
    targetPath: 'apps/components/core-domain/conversation',
    packageName: '@collab/feature-conversation',
    deprecatedPackageNames: ['@collab/feature-chat'],
    governance: {
      contextMapPolicy: {
        forbiddenPackageDependencies: ['@collab/feature-agent-runtime'],
      },
      packageExportPolicy: {
        allowedExports: ['.', './inbound', './read-model', './composition'],
      },
      compositionSurfacePolicy: {
        allowedExports: [
          'ConversationEventPublishers',
          'ConversationShareSessionStores',
          'ConversationWorkflowRegistries',
          'composeConversationModule',
          'conversationEventPublishers',
          'conversationShareSessionStores',
          'conversationWorkflowRegistries',
          'coordinationFlowUseCases',
          'instructionRoutingUseCases',
          'routeQualityRecommendationsFor',
        ],
        forbiddenExports: [
          'AdjustmentResolver',
          'ExecutionEvent',
          'InstructionProcessor',
          'Memory',
          'PlanExecution',
          'SingleExecution',
          'WorkflowRegistry',
        ],
      },
      rootFacadePolicy: {
        forbiddenSpecifiers: ['./chat-session', './coordination', './routing'],
      },
    },
  },
  {
    key: 'feature-team-collaboration',
    layer: 'feature',
    currentPath: 'apps/components/core-domain/team-collaboration',
    targetPath: 'apps/components/core-domain/team-collaboration',
    packageName: '@collab/feature-team-collaboration',
    deprecatedPackageNames: ['@collab/feature-team'],
    contractSchemaFactory: 'createTeamInboundJsonSchemas',
    legacyKeys: ['team'],
  },
  {
    key: 'feature-workspace-model',
    layer: 'feature',
    currentPath: 'apps/components/core-domain/workspace',
    targetPath: 'apps/components/core-domain/workspace',
    packageName: '@collab/feature-workspace-model',
    deprecatedPackageNames: ['@collab/feature-workspace'],
    contractSchemaFactory: 'createWorkspaceInboundJsonSchemas',
    legacyKeys: ['workspace'],
  },
  {
    key: 'service-reporting',
    layer: 'service',
    currentPath: 'apps/components/generic-sub-domain/reporting',
    targetPath: 'apps/components/generic-sub-domain/reporting',
    packageName: '@collab/service-reporting',
    deprecatedPackageNames: ['@collab/service-report'],
    governance: {
      shapePolicy: {
        allowedRootFiles: [
          '.gitignore',
          'app.module.ts',
          'client.ts',
          'engine.ts',
          'main.ts',
          'nest-cli.json',
          'prisma.config.ts',
          'report-http.controller.ts',
          'report.controller.ts',
          'ui.ts',
        ],
        allowedRootDirectories: ['generated', 'prisma'],
      },
    },
  },
  {
    key: 'service-provenance',
    layer: 'service',
    currentPath: 'apps/components/generic-sub-domain/provenance',
    targetPath: 'apps/components/generic-sub-domain/provenance',
    packageName: '@collab/service-provenance',
    deprecatedPackageNames: ['@collab/service-tracker'],
    governance: {
      shapePolicy: {
        allowedRootFiles: ['engine.ts', 'main.ts'],
      },
    },
  },
  {
    key: 'service-plugin-catalog',
    layer: 'service',
    currentPath: 'apps/components/generic-sub-domain/plugin-catalog',
    targetPath: 'apps/components/generic-sub-domain/plugin-catalog',
    packageName: '@collab/service-plugin-catalog',
    deprecatedPackageNames: [],
    governance: {
      shapePolicy: {
        allowedRootFiles: ['engine.ts'],
        optionalPortDirections: ['inbound'],
      },
    },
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
    key: 'app-infra',
    layer: 'infra',
    currentPath: 'apps/infra',
    targetPath: 'apps/infra',
    packageName: '@collab/app-infra',
    deprecatedPackageNames: [],
  },
  {
    key: 'collab-agent-mcp',
    layer: 'tool',
    currentPath: 'apps/agent/collab-agent-mcp',
    targetPath: 'apps/agent/collab-agent-mcp',
    packageName: '@collab/artifact-collab-agent-mcp',
    deprecatedPackageNames: [],
    governance: {
      role: 'agent-tool-host',
      shape: 'tool',
    },
  },
  {
    key: 'woodpecker-gateway',
    layer: 'infra',
    currentPath: 'apps/infra/woodpecker-gateway',
    targetPath: 'apps/infra/woodpecker-gateway',
    packageName: '@collab/woodpecker-gateway',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-chat-gateway',
    layer: 'app-service',
    currentPath: 'apps/components/generic-sub-domain/chat-gateway',
    targetPath: 'apps/components/generic-sub-domain/chat-gateway',
    packageName: '@collab/app-chat-gateway',
    deprecatedPackageNames: ['@collab/app-chat'],
    daprAppId: 'app-chat',
  },
  {
    key: 'app-admin',
    layer: 'app-service',
    currentPath: 'apps/components/generic-sub-domain/admin',
    targetPath: 'apps/components/generic-sub-domain/admin',
    packageName: '@collab/app-admin',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-board',
    layer: 'app-service',
    currentPath: 'apps/components/generic-sub-domain/board',
    targetPath: 'apps/components/generic-sub-domain/board',
    packageName: '@collab/app-board',
    deprecatedPackageNames: [],
    daprAppId: 'app-workspace',
  },
  {
    key: 'app-plugin-catalog',
    layer: 'app-service',
    currentPath: 'apps/components/supporting-domain/plugin-catalog',
    targetPath: 'apps/components/supporting-domain/plugin-catalog',
    packageName: '@collab/app-plugin-catalog',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-design-preview',
    layer: 'supporting-app',
    currentPath: 'apps/components/supporting-domain/design-preview',
    targetPath: 'apps/components/supporting-domain/design-preview',
    packageName: '@collab/app-design-preview',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-design-tooling',
    layer: 'supporting-app',
    currentPath: 'apps/components/supporting-domain/design-tooling',
    targetPath: 'apps/components/supporting-domain/design-tooling',
    packageName: '@collab/app-design-tooling',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-display-system',
    layer: 'supporting-app',
    currentPath: 'apps/components/supporting-domain/display-system',
    targetPath: 'apps/components/supporting-domain/display-system',
    packageName: '@collab/app-display-system',
    deprecatedPackageNames: [],
  },
  {
    key: 'app-tool-runtime',
    layer: 'supporting-app',
    currentPath: 'apps/components/supporting-domain/tool-runtime',
    targetPath: 'apps/components/supporting-domain/tool-runtime',
    packageName: '@collab/app-tool-runtime',
    deprecatedPackageNames: [],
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
  {
    key: 'tool-agent-runtime-observer',
    layer: 'tool',
    currentPath: 'apps/tools/agent-runtime-observer',
    targetPath: 'apps/tools/agent-runtime-observer',
    packageName: '@collab/tool-agent-runtime-observer',
    deprecatedPackageNames: [],
  },
  {
    key: 'tool-design-editor',
    layer: 'tool',
    currentPath: 'apps/tools/design-editor',
    targetPath: 'apps/tools/design-editor',
    packageName: '@collab/tool-design-editor',
    deprecatedPackageNames: [],
  },
  {
    key: 'tool-loop-operation-modeling',
    layer: 'tool',
    currentPath: 'apps/tools/loop-operation-modeling',
    targetPath: 'apps/tools/loop-operation-modeling',
    packageName: '@collab/tool-loop-operation-modeling',
    deprecatedPackageNames: [],
  },
  {
    key: 'tool-surface-doctor',
    layer: 'tool',
    currentPath: 'apps/tools/tool-surface-doctor',
    targetPath: 'apps/tools/tool-surface-doctor',
    packageName: '@collab/tool-surface-doctor',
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

export const expectedPackageNames = () =>
  new Map(moduleBoundaries.map(({ currentPath, packageName }) => [currentPath, packageName]));

export const deprecatedPackageNames = () =>
  moduleBoundaries.flatMap(({ deprecatedPackageNames = [] }) => deprecatedPackageNames);

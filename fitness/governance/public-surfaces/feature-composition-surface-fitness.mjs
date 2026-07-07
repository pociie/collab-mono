#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

const forbiddenCompositionExports = [
  {
    file: 'core-domain/conversation/composition/index.ts',
    names: [
      'AdjustmentResolver',
      'ExecutionEvent',
      'InstructionProcessor',
      'Memory',
      'PlanExecution',
      'SingleExecution',
      'WorkflowRegistry',
    ],
  },
  {
    file: 'core-domain/agent-runtime/composition/index.ts',
    names: [
      'AgentDefinitionRepository',
      'AgentExecutionSelection',
      'AgentRuntimeDriver',
      'AgentRuntimeDriverBuilderRegistry',
      'CreateAgentRuntimeDriverInput',
      'CreateSqliteSessionStoreInput',
      'CreateWorkflowAIClientInput',
      'ModelInteractionFactories',
      'ModelInteractionInput',
      'ModelInteractionUseCases',
      'HarnessMetricConfigRepository',
      'LocalCliAgentRuntimeDriver',
      'NodeCliCommandRunner',
      'QualityObservationRepositories',
      'QualityObservationUseCases',
      'ExecutionSurface',
      'RuntimeSurfaceDriverBuilder',
      'RuntimePreparationOptions',
      'RuntimePreparationUseCases',
      'SessionRecallPort',
      'WorkflowQualityProfileRepository',
      'WorkflowAIClientCreation',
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
];

const allowedCompositionExports = [
  {
    file: 'core-domain/conversation/composition/index.ts',
    names: [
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
  },
  {
    file: 'core-domain/agent-runtime/composition/index.ts',
    names: [
      'RuntimeModelAdapters',
      'RuntimeSessionAdapters',
      'DynamicWorkflowPreparationUseCases',
      'NegotiationSessionUseCases',
      'RuntimeExecutionPreparationUseCases',
      'WorkflowPlanningUseCases',
      'dynamicWorkflowPreparationUseCases',
      'modelInteractionUseCases',
      'negotiationSessionUseCases',
      'qualityObservationUseCases',
      'runtimeModelAdapters',
      'runtimeExecutionPreparationUseCases',
      'runtimeSessionAdapters',
      'workflowPlanningUseCases',
    ],
  },
];

const forbiddenExportNamePatterns = [
  {
    pattern: /^create[A-Za-z0-9]+UseCase$/,
    reason: 'use-case factories must stay behind module-level composition bundles',
  },
  {
    pattern: /^[A-Za-z0-9]+Factories$/,
    reason: 'public composition entries should expose collaboration bundles, not factory bags',
  },
];

const violations = [];

for (const entry of forbiddenCompositionExports) {
  const file = resolve(projectRoot, entry.file);
  const source = readFileSync(file, 'utf8');
  for (const name of entry.names) {
    if (isExported(source, name)) {
      violations.push(`${entry.file}: must not re-export ${name} from feature composition surface`);
    }
  }
  for (const exportName of exportedNames(source)) {
    const forbidden = forbiddenExportNamePatterns.find(item => item.pattern.test(exportName));
    if (forbidden) {
      violations.push(`${entry.file}: must not export ${exportName}; ${forbidden.reason}`);
    }
  }
}

for (const entry of allowedCompositionExports) {
  const file = resolve(projectRoot, entry.file);
  const actual = [...new Set(exportedNames(readFileSync(file, 'utf8')))].sort();
  const allowed = [...entry.names].sort();
  const unexpected = actual.filter(name => !allowed.includes(name));
  const missing = allowed.filter(name => !actual.includes(name));
  if (unexpected.length > 0) {
    violations.push(`${entry.file}: unexpected public composition exports: ${unexpected.join(', ')}`);
  }
  if (missing.length > 0) {
    violations.push(`${entry.file}: missing expected public composition exports: ${missing.join(', ')}`);
  }
}

if (violations.length > 0) {
  console.error('Feature composition surface fitness failed.');
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log('Feature composition surface fitness passed');

function isExported(source, name) {
  const escaped = escapeRegExp(name);
  return new RegExp(`export\\s+(?:type\\s+)?\\{[\\s\\S]*?\\b${escaped}\\b[\\s\\S]*?\\}\\s+from\\s+['"]`, 'm').test(source)
    || new RegExp(`export\\s+(?:class|function|const|let|var|interface|type)\\s+${escaped}\\b`, 'm').test(source);
}

function exportedNames(source) {
  const names = [];
  for (const match of source.matchAll(/export\s+(?:type\s+)?\{([\s\S]*?)\}\s+from\s+['"]/gm)) {
    names.push(...namesFromExportList(match[1]));
  }
  for (const match of source.matchAll(/export\s+(?:class|function|const|let|var|interface|type)\s+([A-Za-z0-9_]+)/gm)) {
    names.push(match[1]);
  }
  return names;
}

function namesFromExportList(list) {
  return list
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
    .map(item => item.split(/\s+as\s+/).pop().trim())
    .filter(Boolean);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

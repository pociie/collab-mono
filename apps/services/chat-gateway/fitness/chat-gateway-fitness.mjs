import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

function read(relativePath) {
  return readFileSync(resolve(root, relativePath), 'utf8');
}

function exists(relativePath) {
  return existsSync(resolve(root, relativePath));
}

function assert(condition, message) {
  if (!condition) {
    console.error(`[chat-gateway fitness] ${message}`);
    process.exitCode = 1;
  }
}

function sourceFilesUnder(relativeDir) {
  const dir = resolve(root, relativeDir);
  if (!existsSync(dir)) {
    return [];
  }

  const files = [];
  const visit = current => {
    for (const entry of readdirSync(current)) {
      const path = resolve(current, entry);
      const stat = statSync(path);
      if (stat.isDirectory()) {
        visit(path);
      }
      if (stat.isFile() && path.endsWith('.ts')) {
        files.push(path);
      }
    }
  };
  visit(dir);
  return files;
}

function relativeSource(file) {
  return file.slice(root.length + 1);
}

function assertNoPattern(files, pattern, message) {
  for (const file of files) {
    assert(!pattern.test(read(relativeSource(file))), `${message}: ${relativeSource(file)}`);
  }
}

const appModule = read('app.module.ts');
const gateway = read('adapters/inbound/websocket/chat.gateway.ts');
const chatPromptWorkflow = read('application/use-cases/chat-prompt/chat-prompt-workflow.service.ts');
const runRegistry = read('application/use-cases/chat-prompt/run-registry.service.ts');
const cqrsIndex = read('adapters/inbound/cqrs/index.ts');
const pkg = JSON.parse(read('package.json'));

const applicationFiles = sourceFilesUnder('application');
const inboundAdapterFiles = sourceFilesUnder('adapters/inbound');
const compositionFiles = sourceFilesUnder('composition');

[
  'composition/chat-gateway.tokens.ts',
  'composition/chat-gateway.providers.ts',
  'adapters/inbound/websocket/chat.gateway.ts',
  'adapters/inbound/cqrs/commands/resolve-workspace-approval.command.ts',
  'adapters/inbound/cqrs/events/workspace-approval-resolved.event.ts',
  'adapters/inbound/cqrs/handlers/resolve-workspace-approval.handler.ts',
  'adapters/inbound/cqrs/handlers/workspace-approval-events.handler.ts',
  'application/ports/outbound/chat-prompt-ports.ts',
  'application/use-cases/chat-prompt/chat-prompt-workflow.service.ts',
  'application/use-cases/chat-prompt/run-registry.service.ts',
  'application/use-cases/approvals/approval-registry.service.ts',
  'application/use-cases/approvals/workspace-approval-workflow.service.ts',
  'application/use-cases/workflow-modification/workflow-modification.service.ts',
  'application/services/context/context-hydration.ts',
  'application/services/context/workspace-path.ts',
  'application/services/prompt/chat-prompt-composer.ts',
  'application/services/session/session-persistence.ts',
  'application/services/workspace-edit/workspace-edit-application.ts',
  'application/services/workspace-edit/workspace-edit-plan.ts',
  'application/services/types.ts',
  'adapters/outbound/socket/chat-prompt-client-publisher.service.ts',
  'adapters/outbound/socket/run-gateway-publisher.service.ts',
  'adapters/outbound/socket/chat-socket-emitter.service.ts',
  'adapters/outbound/session/run-session-persistence.service.ts',
  'adapters/outbound/memory/run-store.service.ts',
  'adapters/outbound/quality/run-quality-observer.service.ts',
  'adapters/outbound/model/server-ai-clients.ts',
  'adapters/outbound/team-settings/team-settings-client.ts',
  'adapters/outbound/agent-profile/file-agent-runtime-profile-reader.ts',
  'adapters/outbound/context-reviewer/context-reviewer-client.ts',
  'adapters/outbound/workflow-modification/workflow-modification-parser.ts',
  'adapters/outbound/workspace-document/workspace-document-client.ts',
].forEach(file => assert(exists(file), `required hexagonal file exists: ${file}`));

assert(!exists('runtime'), 'legacy runtime directory must not exist after hexagonal restructure.');
assert(!exists('providers'), 'legacy providers directory must not exist after hexagonal restructure.');
assert(!exists('ai'), 'legacy ai directory must not exist after hexagonal restructure.');
assert(!exists('cqrs'), 'legacy cqrs directory must not exist after hexagonal restructure.');

assert(
  !appModule.includes('@collab/feature-conversation/openai') &&
    !appModule.includes('@dapr/dapr') &&
    !appModule.includes('createChatComposition') &&
    appModule.includes('CHAT_GATEWAY_PROVIDERS') &&
    appModule.includes('CqrsModule') &&
    appModule.includes('chatCommandHandlers') &&
    appModule.includes('chatEventHandlers'),
  'AppModule must stay a Nest composition root that imports provider arrays and registered CQRS handlers.',
);

assert(
  read('composition/chat-gateway.tokens.ts').includes('RESOLVE_COORDINATION_APPROVAL') &&
    read('composition/chat-gateway.tokens.ts').includes('CHAT_COMPOSITION') &&
    read('composition/chat-gateway.providers.ts').includes('createResolveCoordinationApprovalUseCase') &&
    read('composition/chat-gateway.providers.ts').includes('useFactory'),
  'composition must own Nest DI tokens and concrete provider factories.',
);

assertNoPattern(
  compositionFiles,
  /adapters\/inbound\/websocket|adapters\/inbound\/cqrs/,
  'composition must not import inbound adapters',
);

assertNoPattern(
  inboundAdapterFiles,
  /adapters\/outbound\/model|adapters\/outbound\/team-settings|adapters\/outbound\/agent-profile|node:fs\/promises|node:child_process/,
  'inbound adapters must not create outbound infrastructure directly',
);

assert(!/@Inject\(['"`]/.test(gateway), 'ChatGateway must use symbol DI tokens, not string @Inject tokens.');

assert(
  !gateway.includes('createSqliteSessionStore') &&
    !gateway.includes("from '@collab/feature-agent-runtime/session-store'") &&
    !gateway.includes('createChatComposition') &&
    !gateway.includes('@collab/feature-conversation/openai') &&
    !gateway.includes('nodeWorkspaceContextHydrator') &&
    !gateway.includes("from '@collab/feature-agent-runtime/model-execution'") &&
    !gateway.includes('fetchDocumentBody') &&
    !gateway.includes('applyWorkspaceEditPlan') &&
    !gateway.includes('summarizeGitDiff') &&
    !gateway.includes('createServerAIClient') &&
    !gateway.includes('fetchTeamModelSettings') &&
    !gateway.includes('parseWorkflowModification') &&
    !/new Map<string, (?:ApprovalRequestDto|PendingWorkspaceApproval|OrchestratorRunDto|SubAgentRunDto|RunTraceEventDto)>/.test(gateway),
  'ChatGateway must stay a WebSocket inbound adapter and delegate business/runtime behavior.',
);

assert(
  chatPromptWorkflow.includes('createRouteInstructionRequestUseCase') &&
    !/createClassifyInstructionIntentUseCase|function isStatusQuery|isWorkspaceEditRequest|function dryRunRouteFor|function requestRefFor/.test(chatPromptWorkflow),
  'Chat prompt workflow must consume conversation request routing instead of owning request refs or route language.',
);

assert(
  chatPromptWorkflow.includes('selectRuntimeAgentClaim') &&
    chatPromptWorkflow.includes('resolveChatRuntimeToolPolicy') &&
    !/function authAliases|function chatToolPolicy|function inferRequestedWorkAreas|function selectClaimedAgent|const DEFAULT_CHAT_TOOL_POLICY/.test(chatPromptWorkflow),
  'Chat prompt workflow must consume agent-runtime execution policy instead of owning tool policy or agent claim selection.',
);

assert(
  chatPromptWorkflow.includes('compactChatRuntimeContextRefs') &&
    chatPromptWorkflow.includes('inferChatRuntimeTaskClass') &&
    chatPromptWorkflow.includes('createChatRuntimeManifestSnapshot') &&
    !/function compactContextRefs|function applyCompaction|function refPrimaryContentLength|function confidenceTransitionSummary|function confidenceTaskClass|function traceStatusForConfidenceDecision/.test(chatPromptWorkflow),
  'Chat prompt workflow must consume agent-runtime context compaction, manifest, and confidence classification helpers.',
);

assert(
  chatPromptWorkflow.includes('CHAT_PROMPT_CLIENT_PUBLISHER') &&
    chatPromptWorkflow.includes('clientPublisher') &&
    !/client\.emit\(|function emitStreamEvent/.test(chatPromptWorkflow) &&
    read('adapters/outbound/socket/chat-prompt-client-publisher.service.ts').includes('client.emit'),
  'Chat prompt workflow must publish socket events through ChatPromptClientPublisher outbound port.',
);

assert(
  chatPromptWorkflow.includes('@Inject(TEAM_MODEL_SETTINGS_READER)') &&
    chatPromptWorkflow.includes('@Inject(MODEL_CLIENT_FACTORY)') &&
    chatPromptWorkflow.includes('@Inject(AGENT_RUNTIME_PROFILE_READER)') &&
    chatPromptWorkflow.includes('@Inject(CHAT_CONTEXT_REVIEWER_FACTORY)') &&
    chatPromptWorkflow.includes('@Inject(WORKSPACE_DOCUMENT_READER)') &&
    !/createServerAIClient|fetchTeamModelSettings|createChatContextReviewer|fetchDocumentBody|from 'node:fs\/promises'|from 'node:path'/.test(chatPromptWorkflow),
  'Chat prompt workflow must use DI ports for team settings, model client creation, context review, and workspace document reading.',
);

assert(
  runRegistry.includes('@Inject(RUN_STORE)') &&
    runRegistry.includes('@Inject(RUN_GATEWAY_PUBLISHER)') &&
    runRegistry.includes('@Inject(RUN_SESSION_PERSISTENCE)') &&
    runRegistry.includes('@Inject(RUN_QUALITY_OBSERVER)') &&
    !/RunStoreService|RunGatewayPublisherService|RunSessionPersistenceService|RunQualityObserverService/.test(runRegistry) &&
    !/new InMemory|createValidateAgentConsensusUseCase|createRecordWorkflowObservationUseCase|runPersistence|client\.emit\(/.test(runRegistry),
  'RunRegistryService must be a hexagonal facade over store, publisher, persistence, and quality observer ports.',
);

assert(
  read('adapters/outbound/socket/run-gateway-publisher.service.ts').includes('client.emit') &&
    read('adapters/outbound/session/run-session-persistence.service.ts').includes('runPersistence') &&
    read('adapters/outbound/quality/run-quality-observer.service.ts').includes('createValidateAgentConsensusUseCase'),
  'Run side effects must live in dedicated outbound adapters/observers.',
);

assert(
  read('application/use-cases/approvals/workspace-approval-workflow.service.ts').includes('applyWorkspaceEditPlan') &&
    read('application/use-cases/approvals/workspace-approval-workflow.service.ts').includes('summarizeGitDiff') &&
    appModule.includes('WorkspaceApprovalWorkflowService'),
  'Workspace edit execution and verification must be owned by the approval workflow use-case.',
);

assert(
  gateway.includes('commandBus.execute') &&
    gateway.includes('ResolveWorkspaceApprovalCommand') &&
    cqrsIndex.includes('ResolveWorkspaceApprovalHandler') &&
    cqrsIndex.includes('WorkspaceApprovalAcceptedHandler') &&
    cqrsIndex.includes('WorkspaceApprovalRejectedHandler'),
  'Approval coordination must flow through CommandBus and registered CQRS event handlers.',
);

assert(
  read('adapters/inbound/cqrs/handlers/resolve-workspace-approval.handler.ts').includes('RESOLVE_COORDINATION_APPROVAL') &&
    read('adapters/inbound/cqrs/handlers/resolve-workspace-approval.handler.ts').includes('resolveCoordinationApproval.conduct'),
  'ResolveWorkspaceApprovalHandler must use the conversation coordination approval use-case before mutating runtime approval state.',
);

assertNoPattern(
  applicationFiles,
  /adapters\//,
  'application must depend on outbound ports, not adapter implementations',
);

assert(
  read('application/use-cases/workflow-modification/workflow-modification.service.ts').includes('@Inject(WORKFLOW_MODIFICATION_PARSER)') &&
    !/parseWorkflowModification|createServerAIClient|fetchTeamModelSettings/.test(read('application/use-cases/workflow-modification/workflow-modification.service.ts')),
  'WorkflowModificationService must use parser, model, and team settings ports instead of outbound implementations.',
);

assert(
  appModule.includes('WORKFLOW_MODIFICATION_PARSER') &&
    appModule.includes('WORKSPACE_DOCUMENT_READER') &&
    appModule.includes('CHAT_CONTEXT_REVIEWER_FACTORY') &&
    appModule.includes('RUN_STORE') &&
    appModule.includes('RUN_GATEWAY_PUBLISHER') &&
    appModule.includes('RUN_SESSION_PERSISTENCE') &&
    appModule.includes('RUN_QUALITY_OBSERVER'),
  'AppModule must bind chat-gateway outbound ports to adapter implementations.',
);

assert(pkg.scripts?.fitness === 'node fitness/chat-gateway-fitness.mjs', 'package.json must expose the chat-gateway fitness script.');

if (!process.exitCode) {
  console.log('[chat-gateway fitness] ok');
}

#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const roots = [
  'apps/components/generic-sub-domain/chat-gateway/application',
  'apps/components/generic-sub-domain/chat-gateway/adapters',
  'apps/components/generic-sub-domain/chat-gateway/composition',
  'apps/components/generic-sub-domain/chat-gateway/app.module.ts',
];
const domainRoots = ['apps/components/generic-sub-domain/chat-gateway/domain'];
const ignoredSegments = new Set(['.git', '.turbo', 'dist', 'node_modules', 'coverage']);
const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts']);
const legacyPortImportPattern =
  /from\s+['"][^'"]*application\/ports\/outbound\/chat-prompt-ports\.js['"]|from\s+['"][^'"]*ports\/outbound\/chat-prompt-ports\.js['"]/;
const applicationContractsPattern = /application\/contracts|contracts\//;
const featureCompositionImportPattern =
  /from\s+['"]@collab\/feature-[^'"]+\/composition['"]|import\(\s*['"]@collab\/feature-[^'"]+\/composition['"]\s*\)/g;
const importSpecifierPattern = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
const namedTypeImportPattern =
  /import\s+type\s*{(?<names>[\s\S]*?)}\s+from\s+['"](?<specifier>[^'"]+)['"]/g;
const typeReexportBlockPattern = /export\s+type\s*{/;
const utilityDerivedContractPattern =
  /\b(?:Pick|Omit|Partial|ReturnType|Parameters)<|(?:export\s+)?type\s+[A-Za-z0-9_]+\s*=\s*typeof\s+[A-Za-z0-9_]/;
const nestApplicationDecoratorPattern = /@Injectable\s*\(|@Inject\s*\(/;
const lowLevelPromptRunProjectionPattern = /\bPromptRunRuntimeStreamProjection\b/;
const domainFactoryNamingPattern = /\b[A-Za-z0-9_]*Factory\b/;
const legacyPromptSubmissionAliasPattern = /\bSendChatPromptDto\b|\bChatPromptRequestSnapshot\b/;
const legacyApprovalRequesterAliasPattern =
  /application\/use-cases\/approvals\/resolution\/workspace-approval-resolution-requester/;
const legacyConversationRefTypesPattern = /application\/ports\/inbound\/conversation-ref-types/;
const legacyOutboundApprovalRecordPattern = /application\/ports\/outbound\/run\/approval-record/;
const legacyOutboundCoordinationRecordPattern =
  /application\/ports\/outbound\/run\/coordination-record/;
const approvalUseCasePortAliasPattern =
  /\bApprovalRequestDto\b|\bPendingWorkspaceApproval\b|\bApprovalResolution\b/;
const negotiationUseCasePortAliasPattern = /\bNegotiationSessionDto\b/;
const coordinationUseCasePortAliasPattern = /\bCoordinationRequestDto\b/;
const promptRunRefDtoAliasPattern =
  /\bChatRequestRefDto\b|\bChatTaskRefDto\b|\bChatContextRefDto\b/;
const runProjectionDtoAliasPattern =
  /\bOrchestratorRunDto\b|\bSubAgentRunDto\b|\bRunTraceEventDto\b/;
const runtimeReadModelDtoAliasPattern =
  /\bRuntimeManifestSnapshotDto\b|\bCollabAgentEntryDto\b|\bLocalWorkflowDeclarationDto\b/;
const useCaseDtoNamePattern = /\b[A-Za-z0-9]+Dto\b/;
const dtoVariableNamePattern = /\bdto\b/;
const runStatusAliasDefinitionPattern =
  /export\s+type\s+RunStatus\s*=\s*PromptRunLifecycleStatus\b|export\s+type\s+RunStatus\s*=\s*['"]queued['"]/;
const runStatusCompatibilityClassPattern = /export\s+class\s+RunStatus\b/;
const adapterRunStatusDecisionPattern = /\bisActiveRunStatus\b/;
const runLifecycleStatusComparisonPattern =
  /\b(?:run\.)?status\s*(?:===|!==)\s*['"](?:queued|running|waiting_approval|completed|failed|cancelled)['"]/;
const applicationRuntimeManifestDecisionPattern =
  /\b(?:prepared\.)?manifest\.(?:assembly|loadedContext|handoffPackage|handoff)\b/;
const exportedSimpleTypeAliasPattern =
  /export\s+type\s+([A-Z][A-Za-z0-9]+)\s*=\s*([A-Z][A-Za-z0-9]+)\s*;/g;
const registryServiceReferencePattern = /\b[A-Za-z0-9]+RegistryService\b/;
const chatClientRoleAliasPattern =
  /export\s+type\s+(?:ChatPromptClientConnectionPort|ChatRunClientPort|ApprovalWorkflowClientPort|NegotiationWorkflowClientPort)\s*=/;
const cancellationRequestAliasPattern =
  /export\s+type\s+CancelPromptRunRequest\s*=\s*PromptRunCancellationRequestInput\b/;
const preExecutionResponseInputAliasPattern =
  /export\s+type\s+(?:WorkspaceEditPreExecutionInterruptionInput|ModelReplyPreExecutionInterruptionInput|StatusReportPreExecutionInterruptionInput)\s*=\s*PublishPromptRunPreExecutionInterruptionInput\b/;
const useCaseRoleAliasPattern =
  /export\s+type\s+(?:RuntimeClaimSelectionResult|PrepareRuntimeManifest|WorkspaceEditApprovalGateDecision)\s*=/;
const contextEvidenceInspectionProjectionAliasPattern =
  /export\s+type\s+(?:ContextEvidenceStatus|EvidenceCandidateKind|ContextRequirementProjection|EvidenceCandidateProjection|EvidenceResolutionProjection|CoordinationContinuationProjection|ContextEvidenceProjection)\s*=/;
const promptRunGitDiffFileSummaryAliasPattern =
  /export\s+type\s+GitDiffFileSummary\s*=\s*PromptRunGitDiffFileSummary\b/;
const promptRunCancellationStatusAliasPattern =
  /export\s+type\s+PromptRunCancellationStatus\s*=\s*PromptRunLifecycleStatus\b/;
const promptRunRouteRelabelingAliasPattern =
  /export\s+type\s+(?:StructuredRouterGate\s*=\s*PromptRunStructuredRouterGate|RuntimeExecutionRoute\s*=\s*PromptRuntimeRoute|StructuredRouteJudgementResult\s*=\s*PromptRunStructuredRouteJudgementResult)\b/;
const runStateSingleCapabilityAliasPattern =
  /export\s+type\s+(?:SubAgentRunOpeningCollaboration\s*=\s*SubAgentRunCreator|RunTraceCollaboration\s*=\s*RunTraceRecorder|OrchestratorRunCompletionCollaboration\s*=\s*OrchestratorRunWriter)\b/;
const coordinationNegotiationActionAliasPattern =
  /export\s+type\s+NegotiationResolutionAction\s*=\s*CoordinationDecisionAction\b/;
const promptRunModelReadinessResultAliasPattern =
  /export\s+type\s+PromptRunModelReadinessResult\s*=\s*PromptRunModelExecutionReadiness\b/;
const promptRunHydratableContextRefAliasPattern =
  /export\s+type\s+PromptRunHydratableContextRef\s*=\s*PromptRunMaterializedContextRef\b/;
const promptRunContextRefAnonymousVariantPattern =
  /export\s+type\s+PromptRunContextRef\s*=\s*(?:\|?\s*)?\{\s*readonly\s+kind:/;
const promptRunMaterializedContextRefAnonymousVariantPattern =
  /export\s+type\s+PromptRunMaterializedContextRef\s*=\s*(?:\|?\s*)?\{\s*readonly\s+kind:/;
const inlinePromptRunHistoryEntryPattern =
  /readonly\s+history\??:\s+readonly\s+\{\s*(?:readonly\s+)?role:\s+['"]user['"]\s*\|\s*['"]assistant['"];\s*(?:readonly\s+)?content:\s+string;\s*}\[]/;
const inlinePromptRunFileAttachmentPattern =
  /readonly\s+attachments\??:\s+readonly\s+\{\s*(?:readonly\s+)?path:\s+string;\s*(?:readonly\s+)?name:\s+string;\s*(?:readonly\s+)?content\?:\s+string;\s*}\[]/;
const inlinePromptRunAttachmentPattern =
  /readonly\s+attachments\??:\s+readonly\s+\{\s*(?:readonly\s+)?path\?:\s+string;\s*(?:readonly\s+)?name:\s+string;\s*(?:readonly\s+)?content\?:\s+string;\s*}\[]/;
const promptRunWorkspaceContextRefExtractAliasPattern =
  /export\s+type\s+PromptRunWorkspaceContextRef\s*=\s*Extract</;
const promptRunHydratedWorkspaceContextRefIntersectionPattern =
  /export\s+type\s+PromptRunHydratedWorkspaceContextRef\s*=[^;]*&\s*\{/;
const inlineRuntimeManifestLoadedContextPattern =
  /loadedContext\?:\s*(?:readonly\s+)?(?:Array<\{|readonly\s+\{|\{)/;
const runStatusProjectionBooleanLifecycleBucketPattern =
  /projectionState\(\)\.belongsTo(?:ActiveSnapshot|RecentCompletedSnapshot|RecentFailedSnapshot)\(\)/;
const mutableRunStatusSnapshotArrayPattern =
  /readonly\s+(?:activeOrchestratorRuns|activeSubAgentRuns|recentCompletedOrchestratorRuns|recentCompletedSubAgentRuns|pendingApprovals|activeCoordinations|recentResolvedCoordinations|activeNegotiationSessions|recentResolvedNegotiationSessions):\s+(?!readonly\b)[A-Za-z0-9_<>| ]+\[];/;
const mutableRunStatusSnapshotRecordPattern =
  /readonly\s+(?:tracesByRunId|manifestsById):\s+(?!Readonly<)Record</;
const mutableRunStoreReadCollectionPattern =
  /(?:tracesFor\s*\(\s*runId:\s*string\s*\):\s*RunTraceEvent\[]|consensusOutputsFor\s*\(\s*orchestratorRun:\s*OrchestratorRun\s*\):\s*SubAgentRun\[])/;
const mutableApprovalReadCollectionPattern =
  /pending(?:WorkspaceApprovalEntries|Approvals)\s*\(\s*\):\s*(?:PendingWorkspaceEditApproval|WorkspaceEditApprovalRequest)\[]/;
const mutableNegotiationReadCollectionPattern =
  /(?:activeSessions|recentResolvedSessions)\s*\(\s*\):\s*CoordinationNegotiationSessionRecord\[]/;
const mutableTeamModelSettingsPropertyPattern = /^\s+(?!readonly\b)[A-Za-z0-9_]+\??:\s/m;
const runtimeClaimRelabelingAliasPattern =
  /(?:export\s+)?type\s+(?:ModelReplyRuntimeClaim|WorkspaceEditRuntimeClaim|StatusReportRuntimeClaim|PromptRunRuntimeClaim|PromptRunRouteExecutionClaim)\s*=\s*ChatRuntimeAgentClaim\b/;
const sessionPersistenceStringRunStatusPattern =
  /readonly\s+status:\s+string;|updateRunStatus\s*\(\s*runId:\s*string,\s*status:\s*string\s*\)/;
const sessionPersistenceTypeAliasPattern = /export\s+type\s+SessionPersistence\s*=/;
const sessionPersistenceUnknownManifestPattern =
  /readonly\s+(?:loadedContext|handoff|budgetReport)\?:\s+unknown;/;
const sessionPersistenceStringTracePattern =
  /readonly\s+type:\s+string;\s*readonly\s+status\?:\s+string;/;
const sessionPersistenceInlineMessageRolePattern =
  /readonly\s+role:\s+['"]user['"]\s*\|\s*['"]assistant['"];/;
const publicRunProjectionStringStatusPattern =
  /export\s+interface\s+PromptRunPublic(?:OrchestratorRun|SubAgentRun)\s*{[^}]*readonly\s+status:\s+string;/g;
const publicApprovalStringStatusPattern =
  /export\s+interface\s+PromptRunPublicApproval\s*{[^}]*readonly\s+status:\s+string;/g;
const publicApprovalStringActionPattern =
  /export\s+interface\s+PromptRunPublicApproval\s*{[^}]*readonly\s+action:\s+string;/g;
const publicCoordinationStringVocabularyPattern =
  /export\s+interface\s+PromptRunPublic(?:Coordination|NegotiationSession|NegotiationView)\s*{[^}]*(?:readonly\s+kind\?:\s+string;|readonly\s+status\?:\s+string;|readonly\s+recommendedAction\?:\s+string;)/g;
const unknownPublicStatusViewPattern =
  /publicStatusView\s*\(\s*snapshot:\s*RunStatusSnapshot\s*\)\s*:\s*unknown|current\s*\(\s*\)\s*:\s*unknown|readonly\s+publicStatusView:\s*unknown|readonly\s+status:\s*unknown;/;
const localContextSufficiencyVerdictPattern = /export\s+interface\s+ContextSufficiencyVerdict\b/;
const localContextReviewLoadedItemPattern = /export\s+interface\s+ContextReviewLoadedItem\b/;
const localRuntimePreparationTraceItemPattern =
  /export\s+(?:interface|type)\s+RuntimePreparationTraceItem\b/;
const exportedDomainObjectTypeAliasPattern =
  /^export\s+type\s+[A-Z][A-Za-z0-9]+(?:<[^=;]+>)?\s*=\s*{/m;
const exportedObjectTypeAliasPattern = /^export\s+type\s+[A-Z][A-Za-z0-9]+(?:<[^=;]+>)?\s*=\s*{/m;
const outboundRunCollaborationIntersectionAliasPattern =
  /^export\s+type\s+[A-Z][A-Za-z0-9]*Collaboration\s*=\s*[A-Z][A-Za-z0-9]+(?:\s*&\s*[A-Z][A-Za-z0-9]+)+\s*;/m;
const continuationCommandUseCaseReexportPattern =
  /use-cases\/negotiation\/resolution\/negotiation-resolution-workflow\.service/;
const runRecordPortImportPattern =
  /application\/ports\/outbound\/run\/run-record|ports\/outbound\/run\/run-record|\.\/run-record\.js/;
const promptRunCancellationRequestReexportPattern =
  /export\s+type\s*{\s*PromptRunCancellationRequestInput\s*,?\s*}/s;
const workflowModificationReexportPattern =
  /export\s+type\s*{[^}]*WorkflowModification(?:StepContext)?[^}]*}/s;
const publisherSharedShapeReexportPattern =
  /export\s+type\s*{[^}]*(?:ChatPromptClient(?:Connection)?Port|PromptRunRuntimeInspectionResult|PromptRunSessionSearchResults)[^}]*}/s;
const ambiguousCoordinationPortInputPattern =
  /export\s+interface\s+(?:CoordinationResolutionInput|NegotiationResolutionInput|CoordinationResponseSubmissionInput)\b/;
const promptSubmissionRequestAliasPattern = /export\s+type\s+Submitted?PromptRequest\s*=/;
const promptRunLookupAliasPattern = /export\s+type\s+PromptRunLookup\s*=/;
const useCasePortTypeReexportPattern = /export\s+type\s*{[\s\S]*}\s+from\s+['"][^'"]*ports\//;
const useCaseCanonicalTypeReexportPattern =
  /export\s+type\s*{[^}]*(?:ChatRunClientPort|RunStatusSnapshot|PromptRunContextRef|RuntimeManifestSnapshot|PromptRunRequestRef|PromptRunTaskRef)[^}]*}/s;
const negotiationSettlementUseCaseReexportPattern =
  /export\s+type\s*{[^}]*(?:NegotiationResolutionWorkflowResult|NegotiationWorkflowClientPort|NegotiationWorkflowRunPort)[^}]*}\s+from\s+['"]\.\.\/settlement\/coordination-resolution-settlement\.js['"]/s;
const forbiddenDomainImports = [
  '@nestjs/',
  'socket.io',
  '@dapr/',
  'node:fs',
  'fs',
  'node:path',
  'path',
  'node:child_process',
  'child_process',
  '@openai/',
  'openai',
  '@anthropic/',
  '@strands-agents/',
  '@modelcontextprotocol/',
];

const violations = [];

for (const root of roots) {
  for (const file of sourceFiles(root)) {
    const source = readFileSync(file, 'utf8');
    if (!legacyPortImportPattern.test(source)) continue;
    violations.push(
      `${relative(projectRoot, file)}: use capability-specific outbound port files instead of chat-prompt-ports.ts`,
    );
  }
}

assertNoApplicationContractsBoundary();
assertFeatureCompositionImportsStayInComposition();
assertInboundAdaptersDoNotImportUseCaseImplementations();
assertInboundAdaptersDoNotImportOutboundAdapters();
assertInboundAdaptersDoNotImportOutboundPorts();
assertInboundAdaptersDoNotImportComposition();
assertOutboundAdaptersDoNotImportUseCaseImplementations();
assertOutboundAdaptersDoNotImportInboundAdapters();
assertOutboundAdaptersDoNotImportComposition();
assertOutboundAdaptersUseResponseNamesForExternalPayloads();
assertAdaptersDoNotImportApplicationPortDtoAliases();
assertApplicationPortsDoNotCrossDirections();
assertSharedApplicationPortsStayNeutral();
assertApplicationPortsUseFeatureImportsOnlyAtBoundary();
assertApplicationPortReexportsStayExplicitBoundaries();
assertUseCaseFilesDoNotReexportSharedContracts();
assertApplicationUseCasesUsePromptRunRefPublicSurface();
assertProductionContractsAreNamedExplicitly();
assertDomainDoesNotImportOutboundAdapters();
assertUseCasesDoNotImportFeatureImplementations();
assertUseCasesUseGatewayFeaturePorts();
assertApplicationLayerIsFrameworkIndependent();
assertApplicationUsesPromptRunReadObjects();
assertRemovedCompatibilityAliasesStayRemoved();
assertApprovalUseCasesUseWorkspaceEditApprovalDomainNames();
assertNegotiationUseCasesUseCoordinationSessionDomainName();
assertCoordinationUseCasesUseCoordinationRequestDomainName();
assertPromptRunUseCasesUsePromptRunRefNames();
assertUseCasesUseRunProjectionNames();
assertUseCasesUseRuntimeReadModelNames();
assertUseCasesDoNotUseDtoNames();
assertApplicationUseCasesHideRegistryImplementations();
assertApplicationPortsDoNotUseDtoNames();
assertApplicationAndDomainDoNotUseDtoVariableNames();
assertRunLifecycleStatusDecisionsStayInDomain();
assertApplicationUsesManifestReadObjects();
assertGatewaySharedShapesStayCanonical();
assertApplicationReadCollectionsStayReadonly();
assertTeamModelSettingsReadContractsStayReadonly();
assertApplicationPortsUsePromptRunPublicSurface();
assertAdaptersUseGatewayDomainPublicSurfaces();
assertPromptRunRecordsStayReadonly();
assertPromptRunReadCollectionsStayReadonly();
assertPromptRunStatusProjectionCollectionsStayReadonly();
assertPromptRunContextAndLifecycleReadObjectsStayCanonical();
assertPromptRunPromptMaterialUsesCanonicalTypes();
assertApplicationPortObjectShapesUseInterfaces();
assertOutboundRunCollaborationRolesUseInterfaces();
assertApplicationUseCaseObjectShapesUseInterfaces();
assertDomainFactoryNamesStayRootFocused();
assertDomainDoesNotImportDtoAliases();
assertDomainUsesFeatureReadModelsOnly();
assertDomainObjectShapesUseInterfaces();

for (const root of domainRoots) {
  for (const file of sourceFiles(root)) {
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!isForbiddenDomainImport(specifier)) continue;
      violations.push(`${relative(projectRoot, file)}: domain layer must not import ${specifier}`);
    }
  }
}

assertThinChatGatewayAppModule();

if (violations.length > 0) {
  console.error('Chat gateway port boundary fitness failed.');
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log('Chat gateway port boundary fitness passed');

function sourceFiles(root) {
  const abs = resolve(projectRoot, root);
  if (!existsSync(abs)) return [];
  if (statSync(abs).isFile()) return [abs];
  return visit(abs);
}

function visit(directory) {
  return readdirSync(directory).flatMap(entry => {
    if (ignoredSegments.has(entry)) return [];
    const path = resolve(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) return visit(path);
    if (!stat.isFile()) return [];
    return sourceExtensions.has(extname(entry)) && !entry.endsWith('.d.ts') ? [path] : [];
  });
}

function productionSourceFiles(root) {
  return sourceFiles(root).filter(file => !file.endsWith('.test.ts') && !file.endsWith('.spec.ts'));
}

function importSpecifiers(source) {
  return [...source.matchAll(importSpecifierPattern)].map(match => match[1]);
}

function isForbiddenDomainImport(specifier) {
  return forbiddenDomainImports.some(
    forbidden => specifier === forbidden || specifier.startsWith(forbidden),
  );
}

function assertThinChatGatewayAppModule() {
  const file = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/app.module.ts',
  );
  if (!existsSync(file)) return;
  const source = readFileSync(file, 'utf8');
  if (/\bprovide\s*:|\buseFactory\s*:|\buseClass\s*:/.test(source)) {
    violations.push(
      'apps/components/generic-sub-domain/chat-gateway/app.module.ts: provider bindings must live in composition provider files',
    );
  }
  for (const specifier of importSpecifiers(source)) {
    if (
      specifier.includes('/application/use-cases/') ||
      specifier.includes('/application/ports/') ||
      specifier.includes('/adapters/outbound/')
    ) {
      violations.push(
        `apps/components/generic-sub-domain/chat-gateway/app.module.ts: app module must not import provider implementation detail: ${specifier}`,
      );
    }
  }
}

function assertNoApplicationContractsBoundary() {
  const gatewayRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway');
  const compositionTokens = resolve(gatewayRoot, 'composition/chat-gateway.tokens.ts');
  if (existsSync(compositionTokens)) {
    const source = readFileSync(compositionTokens, 'utf8');
    const conversationCapabilityTokens = [
      'OPEN_CHAT_SESSION',
      'PUBLISH_MESSAGE',
      'RECEIVE_INSTRUCTION',
      'HALT_EXECUTION',
      'CONFIRM_PLAN',
      'SUBMIT_ADJUSTMENT',
      'CLOSE_DISCUSSION',
      'RESOLVE_COORDINATION_APPROVAL',
    ];
    for (const token of conversationCapabilityTokens) {
      if (!source.includes(token)) continue;
      violations.push(
        `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway.tokens.ts: ${token} is an inbound conversation capability token and must live in application/ports/inbound/chat-conversation-use-case-ports.ts`,
      );
    }
  }
  if (existsSync(resolve(gatewayRoot, 'application/ports/run'))) {
    violations.push(
      'apps/components/generic-sub-domain/chat-gateway/application/ports/run: alias-only shared port bucket is not allowed; use domain value objects or a concrete port direction',
    );
  }
  const forbiddenAliasOnlyPorts = [
    'application/ports/client/chat-client-projection.ts',
    'application/ports/outbound/run/run-client-port.ts',
    'application/ports/outbound/run/run-record.ts',
    'application/ports/outbound/run/run-quality-snapshot.ts',
    'application/ports/outbound/run/run-status-snapshot.ts',
    'application/ports/outbound/runtime/runtime-manifest-snapshot.ts',
    'application/ports/outbound/runtime/workflow-ai-client.ts',
  ];
  for (const file of forbiddenAliasOnlyPorts) {
    if (existsSync(resolve(gatewayRoot, file))) {
      violations.push(
        `apps/components/generic-sub-domain/chat-gateway/${file}: alias-only port files are not allowed; import the canonical domain/read-model surface directly`,
      );
    }
  }
  for (const file of sourceFiles(gatewayRoot)) {
    const relativePath = relative(projectRoot, file);
    if (
      relativePath.includes(
        'apps/components/generic-sub-domain/chat-gateway/application/contracts/',
      )
    ) {
      violations.push(
        `${relativePath}: application/contracts is not an allowed chat-gateway boundary`,
      );
      continue;
    }
    const source = readFileSync(file, 'utf8');
    if (applicationContractsPattern.test(source)) {
      violations.push(
        `${relativePath}: move shared contract imports to domain snapshots or application ports`,
      );
    }
  }
}

function assertFeatureCompositionImportsStayInComposition() {
  const gatewayRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway');
  for (const file of sourceFiles(gatewayRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(featureCompositionImportPattern)) {
      if (relativePath.startsWith('apps/components/generic-sub-domain/chat-gateway/composition/'))
        continue;
      const line = source.slice(0, match.index).split(/\r?\n/).length;
      violations.push(
        `${relativePath}:${line}: feature composition imports must stay at the chat-gateway composition edge`,
      );
    }
  }
}

function assertInboundAdaptersDoNotImportUseCaseImplementations() {
  const inboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/inbound',
  );
  for (const file of sourceFiles(inboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!specifier.includes('/application/use-cases/')) continue;
      violations.push(
        `${relativePath}: inbound adapters must depend on application ports, not use-case implementations: ${specifier}`,
      );
    }
  }
}

function assertInboundAdaptersDoNotImportOutboundAdapters() {
  const inboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/inbound',
  );
  for (const file of sourceFiles(inboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsOutboundAdapter(specifier)) continue;
      violations.push(
        `${relativePath}: inbound adapters must depend on application ports, not outbound adapter implementations: ${specifier}`,
      );
    }
  }
}

function assertInboundAdaptersDoNotImportOutboundPorts() {
  const inboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/inbound',
  );
  for (const file of sourceFiles(inboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsPortDirection(specifier, 'outbound')) continue;
      violations.push(
        `${relativePath}: inbound adapters must depend on inbound, client, or shared application ports, not outbound ports: ${specifier}`,
      );
    }
  }
}

function assertInboundAdaptersDoNotImportComposition() {
  const inboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/inbound',
  );
  for (const file of sourceFiles(inboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsComposition(specifier)) continue;
      violations.push(
        `${relativePath}: inbound adapters must depend on application ports, not composition wiring: ${specifier}`,
      );
    }
  }
}

function assertOutboundAdaptersDoNotImportUseCaseImplementations() {
  const outboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/outbound',
  );
  for (const file of sourceFiles(outboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!specifier.includes('/application/use-cases/')) continue;
      violations.push(
        `${relativePath}: outbound adapters must implement application ports, not depend on use-case implementations: ${specifier}`,
      );
    }
  }
}

function assertOutboundAdaptersDoNotImportInboundAdapters() {
  const outboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/outbound',
  );
  for (const file of sourceFiles(outboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsInboundAdapter(specifier)) continue;
      violations.push(
        `${relativePath}: outbound adapters must not depend on inbound adapter implementations: ${specifier}`,
      );
    }
  }
}

function assertOutboundAdaptersDoNotImportComposition() {
  const outboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/outbound',
  );
  for (const file of sourceFiles(outboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsComposition(specifier)) continue;
      violations.push(
        `${relativePath}: outbound adapters must not depend on composition wiring: ${specifier}`,
      );
    }
  }
}

function assertAdaptersDoNotImportApplicationPortDtoAliases() {
  const adaptersRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters',
  );
  for (const file of sourceFiles(adaptersRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(namedTypeImportPattern)) {
      const specifier = match.groups?.specifier ?? '';
      if (!specifier.includes('/application/ports/') && !specifier.includes('application/ports/'))
        continue;
      const importedNames = match.groups?.names ?? '';
      const dtoNames = importedNames
        .split(',')
        .map(name => name.trim())
        .filter(name => /\b[A-Za-z0-9]+Dto\b/.test(name));
      if (dtoNames.length === 0) continue;
      violations.push(
        `${relativePath}: adapters must import canonical application port names, not DTO aliases: ${dtoNames.join(', ')}`,
      );
    }
  }
}

function assertOutboundAdaptersUseResponseNamesForExternalPayloads() {
  const outboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters/outbound',
  );
  for (const file of productionSourceFiles(outboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!useCaseDtoNamePattern.test(source)) continue;
    violations.push(
      `${relativePath}: outbound adapter external payload mirrors should use Response/Payload names instead of *Dto names`,
    );
  }
}

function assertDomainDoesNotImportOutboundAdapters() {
  const domainRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway/domain');
  for (const file of sourceFiles(domainRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsOutboundAdapter(specifier)) continue;
      violations.push(
        `${relativePath}: domain objects must not import concrete outbound adapters: ${specifier}`,
      );
    }
  }
}

function assertUseCasesDoNotImportFeatureImplementations() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsFeatureModule(specifier)) continue;
      if (importsAllowedFeatureBoundary(specifier)) continue;
      violations.push(
        `${relativePath}: application use cases must collaborate through feature public ports/read models, not deep feature implementations: ${specifier}`,
      );
    }
  }
}

function assertUseCasesUseGatewayFeaturePorts() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of productionSourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsFeatureModule(specifier)) continue;
      violations.push(
        `${relativePath}: production use cases must use gateway-local conversation/runtime ports instead of importing feature package entries directly: ${specifier}`,
      );
    }
  }
}

function assertApplicationLayerIsFrameworkIndependent() {
  const applicationRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application',
  );
  for (const file of productionSourceFiles(applicationRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (
        specifier === '@nestjs/common' ||
        specifier === '@nestjs/cqrs' ||
        specifier.startsWith('@nestjs/')
      ) {
        violations.push(
          `${relativePath}: application layer must stay framework-independent; move Nest wiring to composition or inbound adapters: ${specifier}`,
        );
      }
    }
    if (nestApplicationDecoratorPattern.test(source)) {
      violations.push(
        `${relativePath}: application layer must not use Nest decorators; use composition provider factories instead`,
      );
    }
  }
}

function assertApplicationUsesPromptRunReadObjects() {
  const applicationRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application',
  );
  for (const file of productionSourceFiles(applicationRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!lowLevelPromptRunProjectionPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application layer must use prompt-run read objects instead of low-level PromptRunRuntimeStreamProjection`,
    );
  }
}

function assertRemovedCompatibilityAliasesStayRemoved() {
  const gatewayRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway');
  for (const file of sourceFiles(gatewayRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (legacyPromptSubmissionAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: use SubmitPromptRequest/SubmittedPromptRequest from the inbound prompt submission port instead of legacy prompt aliases`,
      );
    }
    if (
      legacyApprovalRequesterAliasPattern.test(relativePath) ||
      legacyApprovalRequesterAliasPattern.test(source)
    ) {
      violations.push(
        `${relativePath}: workspace approval resolution requester belongs to the inbound application port, not a use-case compatibility re-export`,
      );
    }
    if (
      legacyConversationRefTypesPattern.test(relativePath) ||
      legacyConversationRefTypesPattern.test(source)
    ) {
      violations.push(
        `${relativePath}: prompt run refs are domain value objects; import them from domain/prompt-run instead of an inbound port re-export`,
      );
    }
    if (
      legacyOutboundApprovalRecordPattern.test(relativePath) ||
      legacyOutboundApprovalRecordPattern.test(source)
    ) {
      violations.push(
        `${relativePath}: approval records are prompt-run domain value objects; import them from domain/prompt-run instead of outbound/run compatibility re-exports`,
      );
    }
    if (
      legacyOutboundCoordinationRecordPattern.test(relativePath) ||
      legacyOutboundCoordinationRecordPattern.test(source)
    ) {
      violations.push(
        `${relativePath}: coordination records are coordination domain value objects; import them from domain/coordination instead of outbound/run compatibility re-exports`,
      );
    }
    if (runStatusAliasDefinitionPattern.test(source)) {
      violations.push(
        `${relativePath}: use PromptRunLifecycleStatus directly instead of reintroducing a RunStatus alias`,
      );
    }
    if (runStatusCompatibilityClassPattern.test(source)) {
      violations.push(
        `${relativePath}: use PromptRunStatusView directly instead of reintroducing a RunStatus compatibility wrapper`,
      );
    }
    if (chatClientRoleAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: chat client collaboration roles must be explicit interfaces, not type aliases to another client port`,
      );
    }
    if (cancellationRequestAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: cancel prompt run input must be an inbound request role extending the domain cancellation input, not a direct alias`,
      );
    }
    if (preExecutionResponseInputAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: pre-execution response inputs must be explicit use-case role interfaces, not direct aliases to the shared interruption input`,
      );
    }
    if (useCaseRoleAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: use-case collaboration roles must be explicit interfaces when they name a local behavior/result surface`,
      );
    }
    if (contextEvidenceInspectionProjectionAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: context evidence inspection should return domain projection names directly instead of relabeling them in application code`,
      );
    }
    if (promptRunGitDiffFileSummaryAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: use PromptRunGitDiffFileSummary directly instead of re-exporting a shorter git diff alias`,
      );
    }
    if (promptRunCancellationStatusAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: use PromptRunLifecycleStatus directly for cancellable run status instead of a cancellation status alias`,
      );
    }
    if (promptRunRouteRelabelingAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: use canonical prompt-run route/readiness type names directly instead of local relabeling aliases`,
      );
    }
    if (runStateSingleCapabilityAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: single-capability run collaboration roles must be explicit interfaces, not direct aliases`,
      );
    }
    if (coordinationNegotiationActionAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: negotiation sessions should use CoordinationDecisionAction directly instead of re-labeling the coordination outcome action`,
      );
    }
    if (promptRunModelReadinessResultAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: use PromptRunModelExecutionReadiness directly instead of relabeling model readiness result`,
      );
    }
    if (promptRunHydratableContextRefAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: hydrate PromptRunMaterializedContextRef directly instead of relabeling it as hydratable context ref`,
      );
    }
    if (runtimeClaimRelabelingAliasPattern.test(source)) {
      violations.push(
        `${relativePath}: use ChatRuntimeAgentClaim directly or promote gateway-specific claim behavior into a prompt-run domain object instead of relabeling it`,
      );
    }
    if (
      relativePath.startsWith('apps/components/generic-sub-domain/chat-gateway/adapters/') &&
      adapterRunStatusDecisionPattern.test(source)
    ) {
      violations.push(
        `${relativePath}: run status projection decisions belong to PromptRunLifecycle domain read objects, not adapter helpers`,
      );
    }
  }
}

function assertApprovalUseCasesUseWorkspaceEditApprovalDomainNames() {
  const roots = [
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/approvals',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt',
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/workspace-approval-resolution-request-ports.ts',
    'apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cqrs',
  ];
  for (const root of roots) {
    for (const file of sourceFiles(root)) {
      const relativePath = relative(projectRoot, file);
      const source = readFileSync(file, 'utf8');
      if (!approvalUseCasePortAliasPattern.test(source)) continue;
      violations.push(
        `${relativePath}: workspace approval boundaries must use workspace edit approval domain names instead of shared run port DTO aliases`,
      );
    }
  }
}

function assertNegotiationUseCasesUseCoordinationSessionDomainName() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!negotiationUseCasePortAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application use cases must use CoordinationNegotiationSessionRecord instead of client-facing NegotiationSessionDto`,
    );
  }
}

function assertCoordinationUseCasesUseCoordinationRequestDomainName() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!coordinationUseCasePortAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application use cases must use CoordinationRequest instead of client-facing CoordinationRequestDto`,
    );
  }
}

function assertPromptRunUseCasesUsePromptRunRefNames() {
  const roots = [
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  ];
  for (const root of roots) {
    for (const file of sourceFiles(root)) {
      const relativePath = relative(projectRoot, file);
      const source = readFileSync(file, 'utf8');
      if (!promptRunRefDtoAliasPattern.test(source)) continue;
      violations.push(
        `${relativePath}: application boundaries must use PromptRunRequestRef/PromptRunTaskRef/PromptRunContextRef domain value object names instead of Chat*RefDto aliases`,
      );
    }
  }
}

function assertUseCasesUseRunProjectionNames() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!runProjectionDtoAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application use cases must use OrchestratorRun/SubAgentRun/RunTraceEvent application port names instead of client-facing *Dto aliases`,
    );
  }
}

function assertUseCasesUseRuntimeReadModelNames() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!runtimeReadModelDtoAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application use cases must use RuntimeManifestSnapshot/CollabAgentEntry/LocalWorkflowDeclaration read model names instead of *Dto aliases`,
    );
  }
}

function assertUseCasesDoNotUseDtoNames() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!useCaseDtoNamePattern.test(source)) continue;
    violations.push(
      `${relativePath}: application use cases must speak in domain and application port names, not DTO names`,
    );
  }
}

function assertApplicationUseCasesHideRegistryImplementations() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of productionSourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    if (
      relativePath.includes('/registry/') ||
      relativePath.endsWith('/run/run-registry.service.ts')
    ) {
      continue;
    }
    const source = readFileSync(file, 'utf8');
    if (!registryServiceReferencePattern.test(source)) continue;
    violations.push(
      `${relativePath}: production workflows must depend on gateway registry roles, not RegistryService implementation types`,
    );
  }
}

function assertApplicationPortsDoNotUseDtoNames() {
  const portsRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports',
  );
  for (const file of sourceFiles(portsRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!useCaseDtoNamePattern.test(source)) continue;
    violations.push(
      `${relativePath}: application ports must use canonical domain/application port names, not DTO compatibility aliases`,
    );
  }
}

function assertApplicationAndDomainDoNotUseDtoVariableNames() {
  const roots = [
    'apps/components/generic-sub-domain/chat-gateway/application',
    'apps/components/generic-sub-domain/chat-gateway/domain',
    'apps/components/generic-sub-domain/chat-gateway/adapters',
  ];
  for (const root of roots) {
    for (const file of sourceFiles(root)) {
      const relativePath = relative(projectRoot, file);
      const source = readFileSync(file, 'utf8');
      if (!dtoVariableNamePattern.test(source)) continue;
      violations.push(
        `${relativePath}: chat-gateway code must use request/input/command/domain names instead of lowercase dto variables`,
      );
    }
  }
}

function assertRunLifecycleStatusDecisionsStayInDomain() {
  const roots = [
    'apps/components/generic-sub-domain/chat-gateway/application',
    'apps/components/generic-sub-domain/chat-gateway/adapters',
  ];
  for (const root of roots) {
    for (const file of productionSourceFiles(root)) {
      const relativePath = relative(projectRoot, file);
      const source = readFileSync(file, 'utf8');
      if (!runLifecycleStatusComparisonPattern.test(source)) continue;
      violations.push(
        `${relativePath}: run lifecycle status decisions belong to PromptRunLifecycle domain read objects`,
      );
    }
  }
}

function assertApplicationUsesManifestReadObjects() {
  const applicationRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application',
  );
  for (const file of productionSourceFiles(applicationRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!applicationRuntimeManifestDecisionPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application use cases must use domain manifest read objects instead of reading runtime manifest internals directly`,
    );
  }
}

function assertGatewaySharedShapesStayCanonical() {
  const chatPromptWorkflow = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/chat-prompt-workflow.service.ts',
  );
  if (existsSync(chatPromptWorkflow)) {
    const source = readFileSync(chatPromptWorkflow, 'utf8');
    if (continuationCommandUseCaseReexportPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/chat-prompt-workflow.service.ts: import ContextEvidenceContinuationCommand from the coordination domain surface instead of a negotiation workflow re-export',
      );
    }
  }

  const sessionPersistencePort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/session/session-persistence.ts',
  );
  if (existsSync(sessionPersistencePort)) {
    const source = readFileSync(sessionPersistencePort, 'utf8');
    if (sessionPersistenceStringRunStatusPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/session/session-persistence.ts: persisted run lifecycle status must use PromptRunLifecycleStatus instead of string',
      );
    }
    if (sessionPersistenceTypeAliasPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/session/session-persistence.ts: SessionPersistence is an outbound session collaboration contract and must stay an interface, not an alias-only object type',
      );
    }
    if (sessionPersistenceUnknownManifestPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/session/session-persistence.ts: persisted runtime manifest fields must use prompt-run manifest domain types instead of unknown',
      );
    }
    if (sessionPersistenceStringTracePattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/session/session-persistence.ts: persisted run trace fields must use RunTraceEvent vocabulary instead of string',
      );
    }
    if (sessionPersistenceInlineMessageRolePattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/session/session-persistence.ts: persisted message roles must use PromptRunPromptHistoryEntry vocabulary instead of inline literals',
      );
    }
  }
  const publicStatusView = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/prompt-run-public-status-view.ts',
  );
  if (existsSync(publicStatusView)) {
    const source = readFileSync(publicStatusView, 'utf8');
    if (publicRunProjectionStringStatusPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/prompt-run-public-status-view.ts: public run projections must keep PromptRunLifecycleStatus for orchestrator/sub-agent run status',
      );
    }
    if (publicApprovalStringStatusPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/prompt-run-public-status-view.ts: public approval projections must keep WorkspaceEditApprovalStatus instead of string',
      );
    }
    if (publicApprovalStringActionPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/prompt-run-public-status-view.ts: public approval actions must use the workspace approval action vocabulary instead of string',
      );
    }
    if (publicCoordinationStringVocabularyPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/prompt-run-public-status-view.ts: public coordination projections must use coordination domain vocabulary instead of string',
      );
    }
  }
  const publicStatusViewBoundaries = [
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/run-store.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/run-state-collaboration.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-registry-status-projection.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-status-workflow.service.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/status-report/status-report-public-status-view.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/status-report/status-report-chat-input.ts',
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/prompt-run-runtime-inspection.ts',
  ];
  for (const path of publicStatusViewBoundaries) {
    const file = resolve(projectRoot, path);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (unknownPublicStatusViewPattern.test(source)) {
      violations.push(
        `${path}: public status view collaboration must use PromptRunPublicStatusViewSnapshot instead of unknown`,
      );
    }
  }

  const contextReviewerPort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/context/context-reviewer.ts',
  );
  if (existsSync(contextReviewerPort)) {
    const source = readFileSync(contextReviewerPort, 'utf8');
    if (localContextSufficiencyVerdictPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/context/context-reviewer.ts: ContextSufficiencyVerdict is owned by agent-runtime read-model; the gateway reviewer port should expose only its local review result',
      );
    }
    if (localContextReviewLoadedItemPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/context/context-reviewer.ts: loaded context item shape is owned by agent-runtime read-model; import LoadedContextItem through the runtime read-model port',
      );
    }
  }

  const canonicalSharedShapes = [
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/run-status-snapshot-projection.ts',
      names: ['RunStatusSnapshotProjection'],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/model-settings/team-model-settings.ts',
      names: [],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/run-quality-observer.ts',
      names: [],
      source: '@collab/feature-agent-runtime',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/routing/routing-knowledge-retriever.ts',
      names: [],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/session/session-persistence.ts',
      names: [],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/agent-artifact/mcp-descriptor-approval-cache.ts',
      names: [],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-edit-applier.ts',
      names: [],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-document-reader.ts',
      names: [],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/prompt-run-cancellation-use-case-ports.ts',
      names: [],
      source: 'domain/prompt-run',
    },
    {
      file: 'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/agent-runtime-driver.ts',
      names: [
        'ExecutionSurface',
        'RuntimeExecutionRoute',
        'RuntimeOutputContract',
        'AgentExecutionSelection',
        'AgentRuntimeDriverCapabilities',
        'AgentRuntimeDriverExecutionInput',
        'AgentRuntimeOutput',
        'AgentRuntimeDriverResult',
        'AgentRuntimeDriver',
      ],
      source: '@collab/feature-agent-runtime/runtime-orchestration',
    },
  ];

  for (const rule of canonicalSharedShapes) {
    const file = resolve(projectRoot, rule.file);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, 'utf8');
    const relativePath = relative(projectRoot, file);
    if (!source.includes(rule.source)) {
      violations.push(`${relativePath}: gateway shared shapes must be sourced from ${rule.source}`);
    }
    for (const name of rule.names) {
      const localDefinition = new RegExp(
        `export\\s+(?:interface\\s+${name}\\b|type\\s+${name}\\s*=\\s*\\{)`,
      );
      if (!localDefinition.test(source)) continue;
      violations.push(
        `${relativePath}: ${name} must be aliased from its canonical source, not redefined in an application port`,
      );
    }
    if (rule.names.length > 0) continue;
    for (const match of source.matchAll(exportedSimpleTypeAliasPattern)) {
      violations.push(
        `${relativePath}: ${match[1]} must use its canonical domain/read-model name directly instead of aliasing ${match[2]}`,
      );
    }
  }

  const gatewayRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway');
  for (const file of sourceFiles(gatewayRoot)) {
    const relativePath = relative(projectRoot, file);
    if (
      relativePath.startsWith('apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/')
    )
      continue;
    const source = readFileSync(file, 'utf8');
    if (runRecordPortImportPattern.test(source)) {
      violations.push(
        `${relativePath}: run record snapshots must be imported from the prompt-run domain surface, not an application port alias`,
      );
    }
  }

  const cancellationPort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/prompt-run-cancellation-use-case-ports.ts',
  );
  if (existsSync(cancellationPort)) {
    const source = readFileSync(cancellationPort, 'utf8');
    if (promptRunCancellationRequestReexportPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/prompt-run-cancellation-use-case-ports.ts: do not re-export PromptRunCancellationRequestInput from the inbound port; import the domain input directly',
      );
    }
  }

  const workflowParserPort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workflow/workflow-modification-parser.ts',
  );
  if (existsSync(workflowParserPort)) {
    const source = readFileSync(workflowParserPort, 'utf8');
    if (workflowModificationReexportPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workflow/workflow-modification-parser.ts: do not re-export workflow modification domain types from the parser port',
      );
    }
  }

  const publisherPort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/publisher/chat-prompt-client-publisher.ts',
  );
  if (existsSync(publisherPort)) {
    const source = readFileSync(publisherPort, 'utf8');
    if (publisherSharedShapeReexportPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/publisher/chat-prompt-client-publisher.ts: publisher ports must not re-export client or prompt-run read shapes; import canonical surfaces directly',
      );
    }
  }

  const coordinationPort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/coordination-use-case-ports.ts',
  );
  if (existsSync(coordinationPort)) {
    const source = readFileSync(coordinationPort, 'utf8');
    if (ambiguousCoordinationPortInputPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/coordination-use-case-ports.ts: inbound coordination transport requests must use *CommandRequest names so they do not collide with coordination domain input objects',
      );
    }
  }

  const promptSubmissionPort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/prompt-submission-use-case-ports.ts',
  );
  if (existsSync(promptSubmissionPort)) {
    const source = readFileSync(promptSubmissionPort, 'utf8');
    if (promptSubmissionRequestAliasPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/prompt-submission-use-case-ports.ts: prompt submission request contracts are inbound command interfaces, not object type aliases',
      );
    }
  }

  const promptRunLookupPort = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-lookup.ts',
  );
  if (existsSync(promptRunLookupPort)) {
    const source = readFileSync(promptRunLookupPort, 'utf8');
    if (promptRunLookupAliasPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-lookup.ts: PromptRunLookup is an outbound run collaboration contract and must stay an interface, not an object type alias',
      );
    }
  }
}

function assertApplicationReadCollectionsStayReadonly() {
  const runStoreFiles = [
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/run-store.ts',
    'apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/run-store.service.ts',
  ];
  for (const path of runStoreFiles) {
    const file = resolve(projectRoot, path);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (mutableRunStoreReadCollectionPattern.test(source)) {
      violations.push(
        `${path}: run store read collections must be readonly so callers cannot depend on mutable gateway state`,
      );
    }
  }

  const approvalReadFiles = [
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/approvals/registry/approval-registry.service.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-status-workflow.service.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/collaboration/prompt-run-approval-collaborations.ts',
  ];
  for (const path of approvalReadFiles) {
    const file = resolve(projectRoot, path);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (mutableApprovalReadCollectionPattern.test(source)) {
      violations.push(`${path}: approval queue read collections must be readonly read objects`);
    }
  }

  const negotiationReadFiles = [
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/negotiation/registry/negotiation-registry.service.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-status-workflow.service.ts',
  ];
  for (const path of negotiationReadFiles) {
    const file = resolve(projectRoot, path);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (mutableNegotiationReadCollectionPattern.test(source)) {
      violations.push(
        `${path}: negotiation registry read collections must be readonly read objects`,
      );
    }
  }
}

function assertTeamModelSettingsReadContractsStayReadonly() {
  const path =
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/model-settings/team-model-settings.ts';
  const file = resolve(projectRoot, path);
  if (!existsSync(file)) return;
  const source = readFileSync(file, 'utf8');
  if (mutableTeamModelSettingsPropertyPattern.test(source)) {
    violations.push(
      `${path}: team model settings and runtime artifact read contracts must expose readonly properties`,
    );
  }
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    const property = line.match(/^\s+readonly\s+[A-Za-z0-9_]+\??:\s*(?<type>[^;]+);?$/);
    if (!property?.groups) continue;
    const typeExpression = property.groups.type.trim();
    if (
      typeExpression.includes('[]') &&
      !typeExpression.startsWith('readonly ') &&
      !typeExpression.startsWith('Readonly<')
    ) {
      violations.push(
        `${path}:${index + 1}: team model settings and runtime artifact arrays must be readonly`,
      );
    }
    if (typeExpression.startsWith('Record<')) {
      violations.push(
        `${path}:${index + 1}: team model settings and runtime artifact records must be Readonly<Record<...>>`,
      );
    }
  }
}

function assertApplicationPortsUsePromptRunPublicSurface() {
  const portsRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports',
  );
  for (const file of sourceFiles(portsRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!specifier.includes('domain/prompt-run/')) continue;
      if (specifier.endsWith('domain/prompt-run/index.js')) continue;
      violations.push(
        `${relativePath}: application ports must import prompt-run domain values from domain/prompt-run/index.js, not internal prompt-run subpaths: ${specifier}`,
      );
    }
  }
}

function assertAdaptersUseGatewayDomainPublicSurfaces() {
  const adapterRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/adapters',
  );
  const internalGatewayDomainSegments = ['domain/prompt-run/', 'domain/coordination/'];
  for (const file of productionSourceFiles(adapterRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!internalGatewayDomainSegments.some(segment => specifier.includes(segment))) continue;
      if (specifier.endsWith('domain/prompt-run/index.js')) continue;
      if (specifier.endsWith('domain/coordination/index.js')) continue;
      violations.push(
        `${relativePath}: adapters must import gateway domain values from public domain index surfaces, not internal domain subpaths: ${specifier}`,
      );
    }
  }
}

function assertPromptRunRecordsStayReadonly() {
  const path =
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/snapshot/prompt-run-record.ts';
  const file = resolve(projectRoot, path);
  if (!existsSync(file)) return;
  const source = readFileSync(file, 'utf8');
  for (const interfaceName of ['OrchestratorRun', 'SubAgentRun', 'RunTraceEvent']) {
    const block = interfaceBlock(source, interfaceName);
    if (!block) continue;
    for (const [index, line] of block.split(/\r?\n/).entries()) {
      if (!/^\s+[A-Za-z0-9_]+\??:/.test(line)) continue;
      violations.push(
        `${path}:${index + 1}: ${interfaceName} is a prompt-run snapshot record and must expose readonly properties`,
      );
    }
    for (const [index, line] of block.split(/\r?\n/).entries()) {
      const property = line.match(/^\s+readonly\s+[A-Za-z0-9_]+\??:\s*(?<type>[^;]+);?$/);
      if (!property?.groups) continue;
      const typeExpression = property.groups.type.trim();
      if (typeExpression.includes('[]') && !typeExpression.startsWith('readonly ')) {
        violations.push(
          `${path}:${index + 1}: ${interfaceName} array properties must be readonly arrays`,
        );
      }
    }
  }
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    const patchArray = line.match(
      /^\s+readonly\s+(?:contextRefs|subAgentRunIds|boundFlowIds)\??:\s*(?<type>[^;]+);?$/,
    );
    if (!patchArray?.groups) continue;
    const typeExpression = patchArray.groups.type.trim();
    if (typeExpression.includes('[]') && !typeExpression.startsWith('readonly ')) {
      violations.push(`${path}:${index + 1}: prompt-run patch arrays must be readonly arrays`);
    }
  }
}

function interfaceBlock(source, interfaceName) {
  const match = new RegExp(
    `export\\s+interface\\s+${interfaceName}\\s*{(?<body>[\\s\\S]*?)\\n}`,
  ).exec(source);
  return match?.groups?.body;
}

function assertPromptRunReadCollectionsStayReadonly() {
  const readCollectionFiles = new Map([
    [
      'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/snapshot/prompt-run-snapshot.ts',
      [/candidatesMatching\s*\([^)]*\):\s*SubAgentRun\[]/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/domain/run-quality/handoff/handoff-reload-request-ledger.ts',
      [
        /all\s*\(\s*\):\s*HandoffReloadRequest\[]/,
        /prepareEvidenceGateEvaluations\s*\([^)]*\):\s*HandoffEvidenceGateEvaluation\[]/,
      ],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/dynamic-workflow/dynamic-workflow-run-materializer.ts',
      [/materializeDynamicWorkflowCompanionRuns\s*\([\s\S]*?\):\s*SubAgentRun\[]/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/dynamic-workflow/dynamic-workflow-companion-executor.ts',
      [/runDynamicWorkflowCompanions\s*\([\s\S]*?\):\s*Promise<SubAgentRun\[]>/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-dynamic-workflow-review-collaborators.ts',
      [
        /\(input:\s*DynamicWorkflowCompanionMaterializationInput\):\s*SubAgentRun\[]/,
        /\(input:\s*DynamicWorkflowCompanionExecutionInput\):\s*Promise<SubAgentRun\[]>/,
      ],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/use-cases/approvals/registry/approval-registry.service.ts',
      [/cancelWorkspaceApprovalsForRun\s*\([\s\S]*?\):\s*WorkspaceEditApprovalRequest\[]/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-cancellation-workflow.service.ts',
      [/cancelWorkspaceApprovalsForRun\s*\([\s\S]*?\):\s*WorkspaceEditApprovalRequest\[]/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-ref-compaction.ts',
      [/readonly\s+refs:\s*TContextRef\[]/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-hydration-types.ts',
      [
        /type\s+PromptRunWorkspaceDirectoryContextFiles\s*=\s*PromptRunWorkspaceDirectoryContextFile\[]/,
      ],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-evidence-materialization-types.ts',
      [/readonly\s+contextFiles\??:\s*PromptRunWorkspaceDirectoryContextFile\[]/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-edit-plan.ts',
      [/readonly\s+files:\s*WorkspaceEditFileChange\[]/, /readonly\s+verification\??:\s*string\[]/],
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/run-quality-observer.ts',
      [/\):\s*ConsensusAgentOutput\[]/],
    ],
  ]);
  for (const [path, patterns] of readCollectionFiles.entries()) {
    const file = resolve(projectRoot, path);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, 'utf8');
    for (const pattern of patterns) {
      if (!pattern.test(source)) continue;
      violations.push(`${path}: read collection results must use readonly arrays`);
    }
  }
}

function assertPromptRunStatusProjectionCollectionsStayReadonly() {
  const path =
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/prompt-run-status-view.ts';
  const file = resolve(projectRoot, path);
  if (!existsSync(file)) return;
  const source = readFileSync(file, 'utf8');
  const mutableStatusProjectionPatterns = [
    /readonly\s+(?:activeCoordinations|recentResolvedCoordinations|activeNegotiationSessions|recentResolvedNegotiationSessions):\s*(?!readonly\b)[A-Za-z0-9_]+\[]/,
    /coordinationsFromSessions:\s*\(sessions:\s*readonly\s+TSession\[]\)\s*=>\s*TCoordination\[]/,
  ];
  for (const pattern of mutableStatusProjectionPatterns) {
    if (!pattern.test(source)) continue;
    violations.push(`${path}: status negotiation projection collections must use readonly arrays`);
  }
}

function assertPromptRunContextAndLifecycleReadObjectsStayCanonical() {
  const contextRefFile = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-ref.ts',
  );
  if (existsSync(contextRefFile)) {
    const source = readFileSync(contextRefFile, 'utf8');
    if (promptRunContextRefAnonymousVariantPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-ref.ts: PromptRunContextRef must compose named context ref value objects instead of anonymous union object variants',
      );
    }
  }

  const materializationTypesFile = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-evidence-materialization-types.ts',
  );
  if (existsSync(materializationTypesFile)) {
    const source = readFileSync(materializationTypesFile, 'utf8');
    if (promptRunMaterializedContextRefAnonymousVariantPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-evidence-materialization-types.ts: PromptRunMaterializedContextRef must compose named context ref value objects instead of anonymous union object variants',
      );
    }
  }

  const hydrationTypesFile = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-hydration-types.ts',
  );
  if (existsSync(hydrationTypesFile)) {
    const source = readFileSync(hydrationTypesFile, 'utf8');
    if (promptRunWorkspaceContextRefExtractAliasPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-hydration-types.ts: PromptRunWorkspaceContextRef must be sourced from named workspace context ref value objects, not Extract<>',
      );
    }
    if (promptRunHydratedWorkspaceContextRefIntersectionPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-hydration-types.ts: hydrated workspace context refs must use named file/directory interfaces instead of an intersection object alias',
      );
    }
  }

  const manifestOwnerFiles = [
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-manifest.ts',
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-evidence-inspection-types.ts',
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-edit-approval-request-types.ts',
  ];
  for (const fileName of manifestOwnerFiles) {
    const file = resolve(projectRoot, fileName);
    if (!existsSync(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (!source.includes('RuntimeManifestLoadedContext')) {
      violations.push(
        `${fileName}: runtime manifest loaded context must use the RuntimeManifestLoadedContext value object instead of an inline loadedContext shape`,
      );
    }
    if (inlineRuntimeManifestLoadedContextPattern.test(source)) {
      violations.push(
        `${fileName}: loadedContext must use RuntimeManifestLoadedContext instead of an inline object shape`,
      );
    }
  }

  const runStatusSnapshotProjection = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/run-status-snapshot-projection.ts',
  );
  if (existsSync(runStatusSnapshotProjection)) {
    const source = readFileSync(runStatusSnapshotProjection, 'utf8');
    if (runStatusProjectionBooleanLifecycleBucketPattern.test(source)) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/run-status-snapshot-projection.ts: run status snapshot projection should classify lifecycle status through projectionState().bucket() instead of repeated boolean questions',
      );
    }
  }
  const runStatusSnapshot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/run-status-snapshot.ts',
  );
  if (existsSync(runStatusSnapshot)) {
    const source = readFileSync(runStatusSnapshot, 'utf8');
    if (
      mutableRunStatusSnapshotArrayPattern.test(source) ||
      mutableRunStatusSnapshotRecordPattern.test(source)
    ) {
      violations.push(
        'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/reply/run-status-snapshot.ts: RunStatusSnapshot is a read object and must expose readonly arrays/records',
      );
    }
  }
}

function assertPromptRunPromptMaterialUsesCanonicalTypes() {
  const rootsToCheck = [
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
    'apps/components/generic-sub-domain/chat-gateway/application/ports',
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run',
  ];
  const allowedOwners = new Set([
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/support/prompt-run-prompt-material.ts',
  ]);
  for (const root of rootsToCheck) {
    for (const file of productionSourceFiles(root)) {
      const relativePath = relative(projectRoot, file);
      if (allowedOwners.has(relativePath)) continue;
      const source = readFileSync(file, 'utf8');
      if (inlinePromptRunHistoryEntryPattern.test(source)) {
        violations.push(
          `${relativePath}: prompt history entries should use PromptRunPromptHistoryEntry instead of inline user/assistant message shapes`,
        );
      }
      if (
        inlinePromptRunFileAttachmentPattern.test(source) ||
        inlinePromptRunAttachmentPattern.test(source)
      ) {
        violations.push(
          `${relativePath}: prompt attachments should use PromptRunPromptAttachment or PromptRunPromptFileAttachment instead of inline attachment shapes`,
        );
      }
    }
  }
}

function assertDomainFactoryNamesStayRootFocused() {
  const domainRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway/domain');
  for (const file of productionSourceFiles(domainRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!domainFactoryNamingPattern.test(source)) continue;
    violations.push(
      `${relativePath}: domain Factory names are reserved for root creation or rehydration; use domain plan/projection/service names for helper objects`,
    );
  }
}

function assertDomainDoesNotImportDtoAliases() {
  const domainRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway/domain');
  for (const file of sourceFiles(domainRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (useCaseDtoNamePattern.test(source)) {
      violations.push(
        `${relativePath}: domain objects must use domain value object names, not DTO aliases`,
      );
    }
    for (const match of source.matchAll(namedTypeImportPattern)) {
      const importedNames = match.groups?.names ?? '';
      const dtoNames = importedNames
        .split(',')
        .map(name => name.trim())
        .filter(name => /\b[A-Za-z0-9]+Dto\b/.test(name));
      if (dtoNames.length === 0) continue;
      violations.push(
        `${relativePath}: domain objects must use canonical domain names, not DTO alias imports: ${dtoNames.join(', ')}`,
      );
    }
  }
}

function assertDomainUsesFeatureReadModelsOnly() {
  const domainRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway/domain');
  const allowedReadModelBoundaryFiles = new Set([
    'apps/components/generic-sub-domain/chat-gateway/domain/coordination/request/coordination-conversation-snapshots.ts',
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-snapshots.ts',
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/snapshot/prompt-run-conversation-snapshots.ts',
    'apps/components/generic-sub-domain/chat-gateway/domain/run-quality/snapshot/run-quality-conversation-snapshots.ts',
    'apps/components/generic-sub-domain/chat-gateway/domain/run-quality/snapshot/run-quality-runtime-snapshots.ts',
  ]);
  for (const file of productionSourceFiles(domainRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (localRuntimePreparationTraceItemPattern.test(source)) {
      violations.push(
        `${relativePath}: gateway domain must not redefine RuntimePreparationTraceItem; use a PromptRun-prefixed projection name or import the runtime read-model through an allowed snapshot boundary`,
      );
    }
    for (const specifier of importSpecifiers(source)) {
      if (!importsFeatureModule(specifier)) continue;
      if (
        (specifier === '@collab/feature-conversation/read-model' ||
          specifier === '@collab/feature-agent-runtime/read-model') &&
        allowedReadModelBoundaryFiles.has(relativePath)
      ) {
        continue;
      }
      violations.push(
        `${relativePath}: domain feature imports must stay in explicit read-model snapshot boundary files, not regular domain objects: ${specifier}`,
      );
    }
  }
}

function assertDomainObjectShapesUseInterfaces() {
  const domainRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway/domain');
  for (const file of sourceFiles(domainRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!exportedDomainObjectTypeAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: exported domain object shapes should be interfaces; keep type aliases for unions, literals, intersections, mapped, or indexed-access types`,
    );
  }
}

function assertApplicationPortObjectShapesUseInterfaces() {
  const portRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports',
  );
  for (const file of sourceFiles(portRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!exportedObjectTypeAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application port object contracts should be interfaces; keep type aliases for unions, literals, intersections, mapped, or indexed-access types`,
    );
  }
}

function assertOutboundRunCollaborationRolesUseInterfaces() {
  const runPortRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run',
  );
  for (const file of sourceFiles(runPortRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!outboundRunCollaborationIntersectionAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: outbound run collaboration roles should be interfaces extending their required capabilities, not intersection type aliases`,
    );
  }
}

function assertApplicationUseCaseObjectShapesUseInterfaces() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!exportedObjectTypeAliasPattern.test(source)) continue;
    violations.push(
      `${relativePath}: application use-case object contracts should be interfaces; keep type aliases for unions, literals, intersections, mapped, or indexed-access types`,
    );
  }
}

function importsOutboundAdapter(specifier) {
  return (
    specifier.includes('/adapters/outbound/') ||
    specifier.includes('../outbound/') ||
    specifier.includes('../../outbound/') ||
    specifier.includes('../../../outbound/') ||
    specifier.includes('../../../../outbound/')
  );
}

function importsInboundAdapter(specifier) {
  return (
    specifier.includes('/adapters/inbound/') ||
    specifier.includes('../inbound/') ||
    specifier.includes('../../inbound/') ||
    specifier.includes('../../../inbound/') ||
    specifier.includes('../../../../inbound/')
  );
}

function importsComposition(specifier) {
  return (
    specifier.includes('/composition/') ||
    specifier.includes('../composition/') ||
    specifier.includes('../../composition/') ||
    specifier.includes('../../../composition/') ||
    specifier.includes('../../../../composition/')
  );
}

function assertApplicationPortsDoNotCrossDirections() {
  const inboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound',
  );
  const outboundRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound',
  );

  for (const file of sourceFiles(inboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsPortDirection(specifier, 'outbound')) continue;
      violations.push(
        `${relativePath}: inbound ports must not import outbound ports: ${specifier}`,
      );
    }
  }

  for (const file of sourceFiles(outboundRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsPortDirection(specifier, 'inbound')) continue;
      violations.push(
        `${relativePath}: outbound ports must not import inbound ports: ${specifier}`,
      );
    }
  }
}

function assertSharedApplicationPortsStayNeutral() {
  const roots = ['apps/components/generic-sub-domain/chat-gateway/application/ports/client'];

  for (const root of roots) {
    for (const file of sourceFiles(root)) {
      const relativePath = relative(projectRoot, file);
      const source = readFileSync(file, 'utf8');
      for (const specifier of importSpecifiers(source)) {
        if (
          importsPortDirection(specifier, 'inbound') ||
          importsPortDirection(specifier, 'outbound') ||
          specifier.includes('/application/use-cases/') ||
          specifier.includes('/adapters/') ||
          specifier.includes('/composition/')
        ) {
          violations.push(
            `${relativePath}: shared application ports must stay neutral and may not import directional ports, use cases, adapters, or composition: ${specifier}`,
          );
        }
      }
    }
  }
}

function assertApplicationPortsUseFeatureImportsOnlyAtBoundary() {
  const allowedFeatureImportsByPort = new Map([
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-conversation-use-case-ports.ts',
      new Set(['@collab/feature-conversation/inbound', '@collab/feature-conversation/read-model']),
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-runtime-use-case-ports.ts',
      new Set(['@collab/feature-agent-runtime/inbound']),
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/mission-workflow-planning-use-case-ports.ts',
      new Set(['@collab/feature-agent-runtime/read-model']),
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/runtime-read-model.ts',
      new Set(['@collab/feature-agent-runtime/read-model']),
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/agent-runtime-driver.ts',
      new Set(['@collab/feature-agent-runtime/runtime-orchestration']),
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/runtime-model-interactions.ts',
      new Set(['@collab/feature-agent-runtime/inbound']),
    ],
    [
      'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/run-quality-observer.ts',
      new Set([
        '@collab/feature-agent-runtime/inbound',
        '@collab/feature-agent-runtime/read-model',
      ]),
    ],
  ]);
  const portsRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports',
  );
  for (const file of sourceFiles(portsRoot)) {
    const relativePath = relative(projectRoot, file);
    const allowedImports = allowedFeatureImportsByPort.get(relativePath) ?? new Set();
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (!importsFeatureModule(specifier)) continue;
      if (allowedImports.has(specifier)) continue;
      violations.push(
        `${relativePath}: feature package imports must stay in explicit gateway feature boundary ports, not spread through application ports: ${specifier}`,
      );
    }
  }
}

function assertApplicationPortReexportsStayExplicitBoundaries() {
  const allowedTypeReexportPorts = new Set([
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-conversation-use-case-ports.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-runtime-use-case-ports.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/runtime-read-model.ts',
    'apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/agent-runtime-driver.ts',
  ]);
  const portsRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/ports',
  );
  for (const file of sourceFiles(portsRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!typeReexportBlockPattern.test(source)) continue;
    if (allowedTypeReexportPorts.has(relativePath)) continue;
    violations.push(
      `${relativePath}: application port type re-exports are allowed only in explicit feature/runtime boundary ports; import canonical domain/client/read-model surfaces directly elsewhere`,
    );
  }
}

function assertUseCaseFilesDoNotReexportSharedContracts() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of productionSourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (useCasePortTypeReexportPattern.test(source)) {
      violations.push(
        `${relativePath}: use-case files must not re-export application port types; import the concrete inbound/outbound port directly`,
      );
    }
    if (useCaseCanonicalTypeReexportPattern.test(source)) {
      violations.push(
        `${relativePath}: use-case files must not re-export canonical port/domain types; import them from their application port or domain public surface`,
      );
    }
    if (negotiationSettlementUseCaseReexportPattern.test(source)) {
      violations.push(
        `${relativePath}: negotiation settlement types must be imported from the settlement module, not re-exported through the workflow service`,
      );
    }
  }
}

function assertApplicationUseCasesUsePromptRunRefPublicSurface() {
  const useCaseRoot = resolve(
    projectRoot,
    'apps/components/generic-sub-domain/chat-gateway/application/use-cases',
  );
  for (const file of sourceFiles(useCaseRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    for (const specifier of importSpecifiers(source)) {
      if (
        !specifier.includes('domain/prompt-run/context/prompt-run-context-ref') &&
        !specifier.includes('domain/prompt-run/snapshot/prompt-run-ref')
      ) {
        continue;
      }
      violations.push(
        `${relativePath}: application use cases must import prompt-run refs from domain/prompt-run/index.js, not internal ref files: ${specifier}`,
      );
    }
  }
}

function assertProductionContractsAreNamedExplicitly() {
  const gatewayRoot = resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway');
  for (const file of productionSourceFiles(gatewayRoot)) {
    const relativePath = relative(projectRoot, file);
    const source = readFileSync(file, 'utf8');
    if (!utilityDerivedContractPattern.test(source)) continue;
    violations.push(
      `${relativePath}: reusable production contracts must use named domain/application concepts instead of Pick/Omit/Partial/ReturnType/Parameters or typeof implementation aliases`,
    );
  }
}

function importsPortDirection(specifier, direction) {
  return (
    specifier.includes(`/application/ports/${direction}/`) ||
    specifier.includes(`ports/${direction}/`) ||
    specifier.includes(`../${direction}/`) ||
    specifier.includes(`../../${direction}/`) ||
    specifier.includes(`../../../${direction}/`)
  );
}

function importsFeatureModule(specifier) {
  return (
    specifier.startsWith('@collab/feature-conversation') ||
    specifier.startsWith('@collab/feature-agent-runtime')
  );
}

function importsAllowedFeatureBoundary(specifier) {
  return (
    specifier === '@collab/feature-conversation/inbound' ||
    specifier === '@collab/feature-conversation/read-model' ||
    specifier === '@collab/feature-agent-runtime/inbound' ||
    specifier === '@collab/feature-agent-runtime/read-model' ||
    specifier === '@collab/feature-agent-runtime/runtime-orchestration'
  );
}

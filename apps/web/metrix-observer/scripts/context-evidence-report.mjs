#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const outputJson = '.tmp/metrics/context-evidence-report.json';
const observerPublicJson = 'apps/web/metrix-observer/public/metrics/context-evidence-report.json';

const fixturePaths = {
  prompt: '.tmp/fixtures/chat/metrix-observer-refactor-prompt.json',
  coordinationResponse: '.tmp/fixtures/chat/metrix-observer-refactor-coordination-response.json',
  negotiationResolution: '.tmp/fixtures/chat/metrix-observer-refactor-negotiation-resolution.json',
  postInspect: '.tmp/fixtures/chat/metrix-observer-refactor-post-inspect.json',
};

const contextEvidenceSettings = {
  plan: [
    candidate('workspace_directory', 'docs/plan', 'Planning documents', 'workspace_setting'),
    candidate('routing_knowledge', 'collab-plan-corpus', 'Plan RAG corpus', 'workspace_setting'),
  ],
  front: [
    candidate('workspace_directory', 'apps/web', 'Frontend workspace', 'workspace_setting'),
    candidate(
      'metric_report',
      'apps/web/metrix-observer/public/metrics/refactor-coupling-report.json',
      'Metrix observer report',
      'workspace_setting',
    ),
  ],
  test: [
    candidate('workspace_directory', 'e2e', 'E2E tests', 'workspace_setting'),
    candidate('workspace_file', 'package.json', 'Workspace scripts', 'workspace_setting'),
  ],
  runtime_trace: [
    candidate('trace_event', fixturePaths.prompt, 'Prompt trace fixture', 'runtime_trace'),
    candidate(
      'runtime_inspection',
      fixturePaths.postInspect,
      'Runtime inspection fixture',
      'runtime_trace',
    ),
  ],
  domain_guideline: [
    candidate(
      'workspace_file',
      'artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md',
      'TypeScript DDD skill',
      'workspace_setting',
    ),
  ],
};

main();

function main() {
  const fixtures = Object.fromEntries(
    Object.entries(fixturePaths).map(([key, path]) => [key, readJsonIfExists(path)]),
  );
  const promptData = fixtures.prompt?.data ?? {};
  const postInspectStatus = fixtures.postInspect?.data?.status ?? {};
  const events = eventsFrom(promptData);
  const traceEvents = events
    .filter(event => event.kind === 'run_trace_event')
    .map(event => event.payload?.event ?? event.payload)
    .filter(Boolean);
  const manifestEvents = events.filter(event => event.kind === 'runtime_manifest_snapshot');
  const routeContracts = traceEvents.map(event => event.detail?.routeContract).filter(Boolean);
  const routeContract = routeContracts[0];
  const requiredKinds = unique(
    routeContracts.flatMap(contract => contract.contextPlan?.requiredKinds ?? []),
  );
  const missingKinds = unique(
    routeContracts.flatMap(contract => contract.contextPlan?.missingKinds ?? []),
  );
  const loadedKinds = unique(
    routeContracts.flatMap(contract => contract.contextPlan?.loadedKinds ?? []),
  );
  const requirements = requiredKinds.map(kind =>
    requirementFor({
      kind,
      missingKinds,
      loadedKinds,
      routeContract,
    }),
  );
  const candidates = requirements.flatMap(requirement =>
    (contextEvidenceSettings[requirement.kind] ?? []).map((item, index) => ({
      id: `candidate-${requirement.kind}-${index}`,
      requirementId: requirement.id,
      ...item,
      confidence: confidenceForCandidate(requirement.kind, item),
      policyStatus: 'allowed',
      budgetStatus: 'within_budget',
      materializationStatus: loadedKinds.includes(requirement.kind) ? 'loaded' : 'candidate',
      reason: `Workspace contextEvidence resolver can satisfy ${requirement.kind}.`,
    })),
  );
  const resolutions = requirements.map(requirement => {
    const selected = candidates.filter(item => item.requirementId === requirement.id);
    const loaded = selected.filter(item => item.materializationStatus === 'loaded');
    return {
      requirementId: requirement.id,
      selectedCandidateIds: selected.map(item => item.id),
      loadedContextIds: loaded.map(item => item.id),
      unresolvedReason:
        requirement.status === 'missing'
          ? `${requirement.kind} context is required but not materialized.`
          : undefined,
      nextAction: nextActionFor(requirement, selected),
    };
  });
  const promptCoordinations = coordinationsFrom(promptData);
  const responseCoordinations = coordinationsFrom(fixtures.coordinationResponse?.data ?? {});
  const activeNegotiations = Array.isArray(postInspectStatus.activeNegotiations)
    ? postInspectStatus.activeNegotiations
    : [];
  const negotiationResolution = fixtures.negotiationResolution?.data;
  const continuationStatus = continuationStatusFor(negotiationResolution);
  const coordinationContinuations = mergeCoordinations([
    ...promptCoordinations,
    ...responseCoordinations,
  ]).map(coordination => ({
    id: coordination.id,
    kind: coordination.kind,
    status: coordination.status,
    recommendedAction: coordination.recommendedAction,
    proposalCount: coordination.proposals?.length ?? 0,
    responseCount: coordination.responses?.length ?? 0,
    lastResponseSummary: lastResponseSummary(coordination),
    continuationStatus,
    unresolvedReason:
      continuationStatus === 'failed'
        ? 'Coordination response was recorded, but the original run completed with missing context.'
        : undefined,
  }));
  const summary = {
    requirementCount: requirements.length,
    missingRequirementCount: requirements.filter(item => item.status === 'missing').length,
    partialRequirementCount: requirements.filter(item => item.status === 'partial').length,
    satisfiedRequirementCount: requirements.filter(item => item.status === 'satisfied').length,
    candidateCount: candidates.length,
    loadedCandidateCount: candidates.filter(item => item.materializationStatus === 'loaded').length,
    activeContextRequestCount: activeNegotiations.length,
    staleNegotiationCount: coordinationContinuations.filter(
      item => item.responseCount > 0 && item.continuationStatus === 'failed',
    ).length,
    manifestSnapshotCount: manifestEvents.length,
    runTraceEventCount: traceEvents.length,
    contextRequestedCount: promptCoordinations.filter(item => item.kind === 'context_request')
      .length,
  };
  const report = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    sourceFixtures: fixturePaths,
    summary,
    routeContract: routeContract
      ? {
          id: routeContract.id,
          routeKind: routeContract.routeKind,
          topology: routeContract.topology,
          selectedAgents: routeContract.selectedAgents ?? [],
          modelSelection: routeContract.modelSelection,
          toolPolicy: routeContract.toolPolicy,
          approvalPolicy: routeContract.approvalPolicy,
          contextPlan: routeContract.contextPlan,
          trace: routeContract.trace,
        }
      : undefined,
    routingContextSummary: traceEvents.find(event => event.detail?.routingContextSummary)?.detail
      ?.routingContextSummary,
    requirements,
    candidates,
    resolutions,
    coordinations: coordinationContinuations,
    activeNegotiations,
    runtimeQuality: postInspectStatus.quality,
    eventSummary: promptData.eventSummary ?? {},
    validation: validationRows(fixtures),
    actions: actionQueue({ requirements, resolutions, coordinationContinuations, summary }),
  };

  writeJson(outputJson, report);
  writeJson(observerPublicJson, report);
  console.log(`Context evidence report written: ${outputJson}`);
  console.log(`Metrix observer public context evidence written: ${observerPublicJson}`);
}

function candidate(kind, sourceRef, label, source) {
  return { kind, sourceRef, label, source };
}

function requirementFor({ kind, missingKinds, loadedKinds, routeContract }) {
  const missing = missingKinds.includes(kind);
  const loaded = loadedKinds.includes(kind);
  return {
    id: `requirement-${kind}`,
    kind,
    source: 'routing',
    requiredBy: 'orchestrator',
    reason: routeContract?.trace?.reasoning ?? `${kind} context is required by route contract.`,
    status: loaded ? 'satisfied' : missing ? 'missing' : 'partial',
  };
}

function confidenceForCandidate(kind, item) {
  if (item.kind === 'metric_report') return 0.9;
  if (item.kind === 'runtime_inspection' || item.kind === 'trace_event') return 0.86;
  if (kind === 'plan' && item.kind === 'workspace_directory') return 0.84;
  return 0.72;
}

function nextActionFor(requirement, candidates) {
  if (requirement.status === 'satisfied') return 'continue';
  if (candidates.length === 0) return 'update_workspace_setting';
  if (requirement.status === 'missing') return 'ask_user_to_choose';
  return 'continue';
}

function continuationStatusFor(data) {
  if (!data) return 'not_started';
  const finalContent = String(data.finalContent ?? '');
  if (/필수 컨텍스트가 부족|context.*부족|missing context/i.test(finalContent)) return 'failed';
  if (data.status === 'completed') return 'completed';
  return 'queued';
}

function lastResponseSummary(coordination) {
  const response = coordination.responses?.at?.(-1);
  if (!response) return undefined;
  const value = response.response?.direction ?? response.response?.note ?? response.response;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function mergeCoordinations(items) {
  const byId = new Map();
  for (const item of items) {
    if (!item?.id) continue;
    const previous = byId.get(item.id);
    if (!previous) {
      byId.set(item.id, item);
      continue;
    }
    byId.set(item.id, {
      ...previous,
      ...item,
      proposals: longer(previous.proposals, item.proposals),
      responses: longer(previous.responses, item.responses),
    });
  }
  return [...byId.values()];
}

function longer(left, right) {
  if (!Array.isArray(left)) return Array.isArray(right) ? right : [];
  if (!Array.isArray(right)) return left;
  return right.length >= left.length ? right : left;
}

function actionQueue({ requirements, resolutions, coordinationContinuations, summary }) {
  const actions = [];
  for (const requirement of requirements.filter(item => item.status !== 'satisfied')) {
    const resolution = resolutions.find(item => item.requirementId === requirement.id);
    actions.push({
      id: `context-${requirement.kind}`,
      priority: requirement.status === 'missing' ? 'now' : 'next',
      source: 'Context',
      title: `${requirement.kind} evidence ${requirement.status}`,
      detail: resolution?.unresolvedReason ?? requirement.reason,
      action: actionLabel(resolution?.nextAction),
    });
  }
  for (const coordination of coordinationContinuations.filter(
    item => item.responseCount > 0 && item.continuationStatus === 'failed',
  )) {
    actions.push({
      id: `coordination-${coordination.id}`,
      priority: 'now',
      source: 'Coordination',
      title: 'Coordination response did not continue run',
      detail: coordination.unresolvedReason ?? coordination.lastResponseSummary ?? coordination.id,
      action: 'Record the response as continuation evidence and rerun context sufficiency.',
    });
  }
  if (summary.manifestSnapshotCount === 0) {
    actions.push({
      id: 'manifest-missing',
      priority: 'now',
      source: 'Trace',
      title: 'Runtime manifest snapshot missing',
      detail: 'Prompt smoke did not include runtime_manifest_snapshot.',
      action: 'Emit manifest snapshots consistently for prompt executions.',
    });
  }
  return actions.slice(0, 8);
}

function actionLabel(nextAction) {
  if (nextAction === 'ask_user_to_choose') return 'Choose or attach an evidence candidate.';
  if (nextAction === 'update_workspace_setting')
    return 'Configure workspace contextEvidence resolver.';
  if (nextAction === 'request_permission') return 'Request permission before loading evidence.';
  if (nextAction === 'continue') return 'Continue execution.';
  return 'Review context evidence.';
}

function validationRows(fixtures) {
  return [
    {
      id: 'observer-metrics',
      label: 'Generate observer metrics',
      command: 'npm run observer:metrics',
      status: 'not_run',
    },
    {
      id: 'observer-typecheck',
      label: 'Typecheck metrix observer',
      command: 'npm run typecheck --workspace @collab/app-metrix-observer',
      status: 'not_run',
    },
    {
      id: 'observer-build',
      label: 'Build metrix observer',
      command: 'npm run build --workspace @collab/app-metrix-observer',
      status: 'not_run',
    },
    {
      id: 'prompt-fixture',
      label: 'Prompt context evidence fixture',
      command: fixturePaths.prompt,
      status: fixtures.prompt ? 'pass' : 'missing',
    },
    {
      id: 'inspection-fixture',
      label: 'Runtime inspection fixture',
      command: fixturePaths.postInspect,
      status: fixtures.postInspect ? 'pass' : 'missing',
    },
  ];
}

function coordinationsFrom(data) {
  const direct = data?.coordinations;
  if (Array.isArray(direct)) return direct;
  const prompt = data?.prompt?.coordinations;
  if (Array.isArray(prompt)) return prompt;
  return [];
}

function eventsFrom(data) {
  const direct = data?.events;
  if (Array.isArray(direct)) return direct;
  const prompt = data?.prompt?.events;
  if (Array.isArray(prompt)) return prompt;
  return [];
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function readJsonIfExists(path) {
  const file = absolute(path);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, 'utf8'));
}

function writeJson(path, value) {
  const file = absolute(path);
  const directory = dirname(file);
  if (!existsSync(directory)) mkdirSync(directory, { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function absolute(path) {
  return resolve(projectRoot, path);
}

import { createHash } from 'node:crypto';

import type { EvaluatePhaseTransitionResult } from '../../application/evaluate-phase-transition.js';
import type { OperationDocumentGraphSnapshot } from '../../domain/document-graph.js';
import { BoundedDocumentSourceSet, type OperationDocumentSource } from '../../domain/document-source.js';
import { BoundedLocalLocatorPolicy } from '../../domain/local-locator-policy.js';
import type { PhaseEvaluationRequestDocument } from './phase-evaluation-request.js';
import { parseExactTargetRevisionRef } from './exact-target-revision.js';

export const loopOperationModelingCliVersion = '0.1.0';
export const maximumPhaseRequestBytes = 64 * 1024;

const limitations = {
  capabilities: ['no_workspace_discovery', 'no_runtime_integration', 'prepared_executable_required'],
  graph: ['explicit_documents_only', 'report_only_candidate', 'canonical_state_unchanged'],
  phase: ['candidate_evaluation_only', 'canonical_state_unchanged', 'no_runtime_integration'],
} as const;

const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => [key, canonicalize(nested)]),
  );
};

const fingerprint = (value: unknown): string =>
  `sha256:${createHash('sha256').update(JSON.stringify(canonicalize(value))).digest('hex')}`;

const contentDigest = (content: string): string =>
  `sha256:${createHash('sha256').update(content).digest('hex')}`;

const localLocatorPolicy = new BoundedLocalLocatorPolicy();
const prohibitedSensitiveValue = /BEGIN (?:RSA |OPENSSH )?PRIVATE KEY/u;
const prohibitedPortableKey = /^(?:sourceUri|absolutePath|command|prompt|transcript|credential|runtimeHandle|approvalToken)$/u;

const assertPortable = (value: unknown, path = '$'): void => {
  if (typeof value === 'string') {
    if (localLocatorPolicy.classify(value).prohibited || prohibitedSensitiveValue.test(value)) {
      throw new Error(`${path} contains a local locator or sensitive value`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((nested, index) => assertPortable(nested, `${path}[${index}]`));
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  for (const [key, nested] of Object.entries(value)) {
    if (prohibitedPortableKey.test(key)) throw new Error(`${path}.${key} is prohibited in portable output`);
    assertPortable(nested, `${path}.${key}`);
  }
};

const common = (operation: string, outcome: string) => ({
  kind: 'loop-operation-model-report/v1' as const,
  schemaVersion: 1 as const,
  operation,
  outcome,
  authorityEffect: 'none' as const,
  stateMutationPerformed: false as const,
  runtimeIntegrationAuthorized: false as const,
  tool: Object.freeze({
    id: 'tool:loop-operation-modeling-cli' as const,
    version: loopOperationModelingCliVersion,
  }),
});

export const presentCapabilitiesReport = () => {
  const report = Object.freeze({
    ...common('capabilities', 'ready'),
    result: Object.freeze({
      commands: Object.freeze(['capabilities', 'graph_inspect', 'phase_candidate_evaluate']),
      limits: Object.freeze({
        maxDocuments: BoundedDocumentSourceSet.maximumDocuments,
        maxDocumentBytes: BoundedDocumentSourceSet.maximumBytesPerDocument,
        maxAggregateBytes: BoundedDocumentSourceSet.maximumAggregateBytes,
        maxPhaseRequestBytes: maximumPhaseRequestBytes,
      }),
      effectClass: 'read_only' as const,
      preparedExecutableRequired: true as const,
    }),
    limitations: Object.freeze([...limitations.capabilities]),
  });
  assertPortable(report);
  return report;
};

export const presentGraphReport = (
  targetRevisionRef: string,
  sources: readonly OperationDocumentSource[],
  changedDocumentIds: readonly string[],
  snapshot: OperationDocumentGraphSnapshot,
) => {
  const exactTargetRevisionRef = parseExactTargetRevisionRef(targetRevisionRef);
  const documents = snapshot.documents.map(({ sourceUri: _sourceUri, ...document }) => document);
  const report = Object.freeze({
    ...common(
      'graph_inspect',
      snapshot.diagnostics.some(diagnostic => diagnostic.severity === 'error') ? 'findings' : 'clear',
    ),
    targetRevisionRef: exactTargetRevisionRef,
    candidateFingerprint: fingerprint({
      targetRevisionRef: exactTargetRevisionRef,
      sourceDigests: sources.map(source => contentDigest(source.content)),
      changedDocumentIds,
    }),
    result: Object.freeze({
      projectionCompleteness: snapshot.projectionCompleteness,
      documents: Object.freeze(documents),
      references: Object.freeze(snapshot.references),
      diagnostics: Object.freeze(snapshot.diagnostics),
      affectedDocumentIds: Object.freeze(snapshot.affectedDocumentIds),
    }),
    limitations: Object.freeze([...limitations.graph]),
  });
  assertPortable(report);
  return report;
};

export const presentPhaseReport = (
  request: PhaseEvaluationRequestDocument,
  result: EvaluatePhaseTransitionResult,
) => {
  const report = Object.freeze({
    ...common(
      'phase_candidate_evaluate',
      result.admission.allowed ? 'allowed_candidate' : 'denied_candidate',
    ),
    targetRevisionRef: request.targetRevisionRef,
    candidateFingerprint: fingerprint(request),
    result: Object.freeze({
      candidate: Object.freeze({ ...result.topology.candidate }),
      admissionAllowed: result.admission.allowed,
      failures: Object.freeze([...result.admission.failures]),
      gateDecisions: Object.freeze(result.admission.gateDecisions.map(decision => Object.freeze({ ...decision }))),
      topologicallyAllowed: result.topology.topologicallyAllowed,
      wouldTransition: result.topology.transitioned,
      resultingState: result.topology.resultingState,
      emittedActionCount: result.topology.emittedActionCount,
    }),
    limitations: Object.freeze([...limitations.phase]),
  });
  assertPortable(report);
  return report;
};

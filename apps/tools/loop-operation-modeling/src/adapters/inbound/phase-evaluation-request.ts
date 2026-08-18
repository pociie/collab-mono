import type { EvaluatePhaseTransitionRequest } from '../../application/evaluate-phase-transition.js';
import { BoundedLocalLocatorPolicy } from '../../domain/local-locator-policy.js';
import { phaseStates, type PhaseState } from '../../domain/phase-topology.js';
import {
  EvidenceRevision,
  PhaseGateEvidence,
  type PhaseGateKind,
} from '../../domain/phase-transition-policy.js';
import { parseExactTargetRevisionRef } from './exact-target-revision.js';

export interface PhaseGateEvidenceDocument {
  readonly satisfied: boolean;
  readonly evidenceRevision: string;
  readonly reason: string;
}

export interface PhaseEvaluationRequestDocument {
  readonly kind: 'loop-operation-phase-evaluation-request/v1';
  readonly schemaVersion: 1;
  readonly targetRevisionRef: string;
  readonly candidate: { readonly from: PhaseState; readonly to: PhaseState };
  readonly evidence: {
    readonly authority: PhaseGateEvidenceDocument;
    readonly approval: PhaseGateEvidenceDocument;
    readonly settlement: PhaseGateEvidenceDocument;
    readonly evidenceFreshness: PhaseGateEvidenceDocument;
  };
}

const localLocatorPolicy = new BoundedLocalLocatorPolicy();

const object = (value: unknown, name: string): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${name} must be an object`);
  }
  return value as Record<string, unknown>;
};

const exactKeys = (value: Record<string, unknown>, expected: readonly string[], name: string): void => {
  const actual = Object.keys(value).sort();
  const required = [...expected].sort();
  if (actual.length !== required.length || actual.some((key, index) => key !== required[index])) {
    throw new Error(`${name} must use the closed v1 shape`);
  }
};

const boundedString = (value: unknown, name: string): string => {
  if (typeof value !== 'string' || !value.trim() || value.length > 512) {
    throw new Error(`${name} must be a non-empty string of at most 512 characters`);
  }
  if (localLocatorPolicy.classify(value).prohibited) {
    throw new Error(`${name} contains a local locator`);
  }
  return value;
};

const gateDocument = (value: unknown, name: string): PhaseGateEvidenceDocument => {
  const record = object(value, name);
  exactKeys(record, ['satisfied', 'evidenceRevision', 'reason'], name);
  if (typeof record.satisfied !== 'boolean') throw new Error(`${name}.satisfied must be boolean`);
  const evidenceRevision = boundedString(record.evidenceRevision, `${name}.evidenceRevision`);
  new EvidenceRevision(evidenceRevision);
  return Object.freeze({
    satisfied: record.satisfied,
    evidenceRevision,
    reason: boundedString(record.reason, `${name}.reason`),
  });
};

const phaseState = (value: unknown, name: string): PhaseState => {
  if (typeof value !== 'string' || !phaseStates.includes(value as PhaseState)) {
    throw new Error(`${name} must be a known phase state`);
  }
  return value as PhaseState;
};

export const parsePhaseEvaluationRequest = (content: string): PhaseEvaluationRequestDocument => {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    throw new Error('phase evaluation request must be valid JSON');
  }
  const record = object(value, 'phase evaluation request');
  exactKeys(record, ['kind', 'schemaVersion', 'targetRevisionRef', 'candidate', 'evidence'], 'phase evaluation request');
  if (record.kind !== 'loop-operation-phase-evaluation-request/v1') {
    throw new Error('phase evaluation request kind is unsupported');
  }
  if (record.schemaVersion !== 1) throw new Error('phase evaluation request schemaVersion is unsupported');
  const candidate = object(record.candidate, 'candidate');
  exactKeys(candidate, ['from', 'to'], 'candidate');
  const evidence = object(record.evidence, 'evidence');
  exactKeys(evidence, ['authority', 'approval', 'settlement', 'evidenceFreshness'], 'evidence');
  return Object.freeze({
    kind: 'loop-operation-phase-evaluation-request/v1',
    schemaVersion: 1,
    targetRevisionRef: parseExactTargetRevisionRef(
      boundedString(record.targetRevisionRef, 'targetRevisionRef'),
    ),
    candidate: Object.freeze({
      from: phaseState(candidate.from, 'candidate.from'),
      to: phaseState(candidate.to, 'candidate.to'),
    }),
    evidence: Object.freeze({
      authority: gateDocument(evidence.authority, 'evidence.authority'),
      approval: gateDocument(evidence.approval, 'evidence.approval'),
      settlement: gateDocument(evidence.settlement, 'evidence.settlement'),
      evidenceFreshness: gateDocument(evidence.evidenceFreshness, 'evidence.evidenceFreshness'),
    }),
  });
};

const gate = (kind: PhaseGateKind, value: PhaseGateEvidenceDocument): PhaseGateEvidence =>
  new PhaseGateEvidence(
    kind,
    value.satisfied,
    new EvidenceRevision(value.evidenceRevision),
    value.reason,
  );

export const toPhaseTransitionRequest = (
  document: PhaseEvaluationRequestDocument,
): EvaluatePhaseTransitionRequest => ({
  from: document.candidate.from,
  to: document.candidate.to,
  authority: gate('authority', document.evidence.authority),
  approval: gate('approval', document.evidence.approval),
  settlement: gate('settlement', document.evidence.settlement),
  evidenceFreshness: gate('evidence_freshness', document.evidence.evidenceFreshness),
});

// @ts-check
import { createHash } from 'node:crypto';

const TASK_EVIDENCE_TTL_SECONDS = 24 * 60 * 60;

/** @param {unknown} value */
export function evidenceDigest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

/**
 * Produce normalized evidence without interpreting command output. The task
 * runner supplies execution facts; policy interpretation remains downstream.
 *
 * @param {object} input
 * @param {'pr' | 'promotion' | 'local'} input.profileId
 * @param {'merge_admission' | 'promotion_admission' | 'verification'} input.decisionKind
 * @param {'affected' | 'full'} input.declaredExecutionMode
 * @param {'affected' | 'full'} input.resolvedExecutionMode
 * @param {number | null} input.openSsfEvidenceMaxAgeSeconds
 * @param {{ gitSha: string, repository: string | null, branch: string | null }} input.subject
 * @param {string} input.pipelineId
 * @param {string} input.pipelineRunId
 * @param {string} input.taskId
 * @param {boolean} input.required
 * @param {readonly string[]} input.command
 * @param {unknown} input.affectedContext
 * @param {{ status: 'passed' | 'failed' | 'missing', exitCode: number | null, error: string | null, signal: string | null }} input.result
 * @param {{ startedAt: Date, finishedAt: Date, durationMs: number }} input.timing
 */
export function createTaskEvidence(input) {
  const contractMaterial = {
    pipelineId: input.pipelineId,
    pipelineSchemaVersion: 'collab-ci-pipeline/v1',
    profileId: input.profileId,
    decisionKind: input.decisionKind,
    taskId: input.taskId,
    required: input.required,
    openSsfEvidenceMaxAgeSeconds: input.openSsfEvidenceMaxAgeSeconds,
  };
  const executionInput = {
    command: input.command,
    declaredExecutionMode: input.declaredExecutionMode,
    resolvedExecutionMode: input.resolvedExecutionMode,
    affectedContext: input.affectedContext,
  };
  const observedAt = input.timing.finishedAt;
  const validUntil = new Date(observedAt.getTime() + TASK_EVIDENCE_TTL_SECONDS * 1000);
  const limitations = [
    ...(input.resolvedExecutionMode === 'affected' ? ['affected-graph-scope'] : []),
    ...(input.subject.repository ? [] : ['repository-identity-unavailable']),
    ...(input.subject.branch ? [] : ['branch-identity-unavailable']),
  ];

  return Object.freeze({
    schemaVersion: 'collab-ci-task-evidence/v2',
    subject: Object.freeze({ ...input.subject }),
    producer: Object.freeze({ id: 'collab-ci-task-runner', version: '2.0.0' }),
    contract: Object.freeze({
      pipelineId: input.pipelineId,
      pipelineSchemaVersion: 'collab-ci-pipeline/v1',
      pipelineRunId: input.pipelineRunId,
      profileId: input.profileId,
      decisionKind: input.decisionKind,
      taskId: input.taskId,
      required: input.required,
      revisionDigest: evidenceDigest(contractMaterial),
      profileRequirements: Object.freeze({
        openSsfEvidenceMaxAgeSeconds: input.openSsfEvidenceMaxAgeSeconds,
      }),
    }),
    input: Object.freeze({
      digest: evidenceDigest(executionInput),
      command: Object.freeze([...input.command]),
      declaredExecutionMode: input.declaredExecutionMode,
      resolvedExecutionMode: input.resolvedExecutionMode,
      affectedContext: input.affectedContext,
    }),
    result: Object.freeze({ ...input.result }),
    freshness: Object.freeze({
      observedAt: observedAt.toISOString(),
      validUntil: validUntil.toISOString(),
    }),
    limitations: Object.freeze(limitations),
    timing: Object.freeze({
      startedAt: input.timing.startedAt.toISOString(),
      finishedAt: observedAt.toISOString(),
      durationMs: input.timing.durationMs,
    }),
  });
}

/**
 * Normalize provider/governance/supply-chain reports behind the same evidence
 * contract consumed by OPA.
 *
 * @param {object} input
 * @param {string} input.id
 * @param {{ gitSha: string, repository: string | null, branch: string | null }} input.subject
 * @param {{ id: string, version: string }} input.producer
 * @param {unknown} input.contract
 * @param {unknown} input.sourceInput
 * @param {'passed' | 'failed' | 'missing'} input.status
 * @param {Record<string, unknown> | null} input.payload
 * @param {Date} input.observedAt
 * @param {number} input.maxAgeSeconds
 * @param {readonly string[]} [input.limitations]
 */
export function createExternalEvidence(input) {
  return Object.freeze({
    schemaVersion: 'collab-ci-external-evidence/v1',
    id: input.id,
    subject: Object.freeze({ ...input.subject }),
    producer: Object.freeze({ ...input.producer }),
    contract: Object.freeze({ revisionDigest: evidenceDigest(input.contract) }),
    input: Object.freeze({ digest: evidenceDigest(input.sourceInput) }),
    result: Object.freeze({ status: input.status, payload: input.payload }),
    freshness: Object.freeze({
      observedAt: input.observedAt.toISOString(),
      validUntil: new Date(input.observedAt.getTime() + input.maxAgeSeconds * 1000).toISOString(),
    }),
    limitations: Object.freeze([...(input.limitations ?? [])]),
  });
}

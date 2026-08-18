import { describe, expect, it } from 'vitest';

import type {
  EvaluatePhaseTransitionRequest,
  EvaluatePhaseTransitionResult,
} from '../../application/evaluate-phase-transition.js';
import type { OperationDocumentGraphRequest } from '../../application/operation-document-graph-port.js';
import { OperationDocumentGraph } from '../../domain/document-graph.js';
import type { PhaseGateDecisionSnapshot } from '../../domain/phase-transition-policy.js';
import {
  type CliFileReader,
  LoopOperationModelingCli,
  type OperationDocumentGraphInspection,
  type PhaseCandidateEvaluation,
} from './loop-operation-modeling-cli.js';
import { maximumPhaseRequestBytes } from './portable-operation-model-report.js';

const digest = (character: string): string => `sha256:${character.repeat(64)}`;

class MemoryFileReader implements CliFileReader {
  readonly reads: string[] = [];
  readonly stats: string[] = [];

  constructor(
    private readonly content: Readonly<Record<string, string>>,
    private readonly sizeOverrides: Readonly<Record<string, number>> = {},
  ) {}

  async byteLength(file: string): Promise<number> {
    this.stats.push(file);
    return this.sizeOverrides[file] ?? new TextEncoder().encode(this.content[file] ?? '').byteLength;
  }

  async readUtf8(file: string): Promise<string> {
    this.reads.push(file);
    const value = this.content[file];
    if (value === undefined) throw new Error(`missing test file: ${file}`);
    return value;
  }
}

class RecordingGraphInspection implements OperationDocumentGraphInspection {
  readonly requests: OperationDocumentGraphRequest[] = [];

  async execute(request: OperationDocumentGraphRequest): Promise<OperationDocumentGraph> {
    this.requests.push(request);
    return new OperationDocumentGraph({
      projectionCompleteness: 'complete',
      documents: [{ id: 'planDoc', sourceUri: request.sources[0].uri, imports: [], symbols: [] }],
      references: [],
      diagnostics: [],
      affectedDocumentIds: [],
    });
  }
}

const gateDecision = (request: EvaluatePhaseTransitionRequest): readonly PhaseGateDecisionSnapshot[] => [
  { kind: 'authority', allowed: request.authority.satisfied, evidenceRevision: request.authority.evidenceRevision.value, reason: request.authority.reason },
  { kind: 'approval', allowed: request.approval.satisfied, evidenceRevision: request.approval.evidenceRevision.value, reason: request.approval.reason },
  { kind: 'settlement', allowed: request.settlement.satisfied, evidenceRevision: request.settlement.evidenceRevision.value, reason: request.settlement.reason },
  { kind: 'evidence_freshness', allowed: request.evidenceFreshness.satisfied, evidenceRevision: request.evidenceFreshness.evidenceRevision.value, reason: request.evidenceFreshness.reason },
];

class RecordingPhaseEvaluation implements PhaseCandidateEvaluation {
  readonly requests: EvaluatePhaseTransitionRequest[] = [];

  execute(request: EvaluatePhaseTransitionRequest): EvaluatePhaseTransitionResult {
    this.requests.push(request);
    const allowed = request.authority.satisfied && request.approval.satisfied && request.settlement.satisfied && request.evidenceFreshness.satisfied;
    return {
      admission: {
        candidate: { from: request.from, to: request.to },
        allowed,
        failures: allowed ? [] : ['authority_denied'],
        gateDecisions: gateDecision(request),
      },
      topology: {
        candidate: { from: request.from, to: request.to },
        topologicallyAllowed: true,
        policyAllowed: allowed,
        transitioned: allowed,
        resultingState: allowed ? request.to : request.from,
        emittedActionCount: 0,
      },
    };
  }
}

const phaseRequest = (authoritySatisfied = true): string => JSON.stringify({
  kind: 'loop-operation-phase-evaluation-request/v1',
  schemaVersion: 1,
  targetRevisionRef: `git-object:${'a'.repeat(40)}`,
  candidate: { from: 'planned', to: 'ready' },
  evidence: {
    authority: { satisfied: authoritySatisfied, evidenceRevision: digest('a'), reason: 'authority' },
    approval: { satisfied: true, evidenceRevision: digest('b'), reason: 'approval' },
    settlement: { satisfied: true, evidenceRevision: digest('c'), reason: 'settlement' },
    evidenceFreshness: { satisfied: true, evidenceRevision: digest('d'), reason: 'fresh' },
  },
});

describe('LoopOperationModelingCli', () => {
  it('emits portable graph evidence without exposing its input path', async () => {
    const path = '/Users/example/private/plan.loopop';
    const files = new MemoryFileReader({ [path]: 'document planDoc {}' });
    const graphs = new RecordingGraphInspection();
    const execution = await new LoopOperationModelingCli(files, graphs, new RecordingPhaseEvaluation()).execute([
      'graph', 'inspect', '--portable', '--target-revision', `git-object:${'a'.repeat(40)}`, path,
    ]);

    expect(execution.exitCode).toBe(0);
    expect(execution.stdout).not.toContain('/Users/');
    expect(execution.stdout).not.toContain('sourceUri');
    expect(graphs.requests).toHaveLength(1);
  });

  it('returns a valid negative phase report with exit one and no state effect', async () => {
    const files = new MemoryFileReader({ 'candidate.json': phaseRequest(false) });
    const phases = new RecordingPhaseEvaluation();
    const execution = await new LoopOperationModelingCli(files, new RecordingGraphInspection(), phases).execute([
      'phase', 'evaluate', '--request', 'candidate.json',
    ]);
    const report = JSON.parse(execution.stdout) as Record<string, unknown>;

    expect(execution.exitCode).toBe(1);
    expect(report).toMatchObject({
      outcome: 'denied_candidate',
      authorityEffect: 'none',
      stateMutationPerformed: false,
      runtimeIntegrationAuthorized: false,
    });
    expect(phases.requests).toHaveLength(1);
  });

  it('rejects oversized phase requests before reading or evaluating them', async () => {
    const files = new MemoryFileReader(
      { 'candidate.json': phaseRequest() },
      { 'candidate.json': maximumPhaseRequestBytes + 1 },
    );
    const phases = new RecordingPhaseEvaluation();
    const execution = await new LoopOperationModelingCli(files, new RecordingGraphInspection(), phases).execute([
      'phase', 'evaluate', '--request', 'candidate.json',
    ]);

    expect(execution.exitCode).toBe(2);
    expect(files.reads).toEqual([]);
    expect(phases.requests).toEqual([]);
  });

  it('rechecks materialized request bytes after the metadata preflight', async () => {
    const files = new MemoryFileReader(
      { 'candidate.json': ' '.repeat(maximumPhaseRequestBytes + 1) },
      { 'candidate.json': 1 },
    );
    const phases = new RecordingPhaseEvaluation();
    const execution = await new LoopOperationModelingCli(files, new RecordingGraphInspection(), phases).execute([
      'phase', 'evaluate', '--request', 'candidate.json',
    ]);

    expect(execution.exitCode).toBe(2);
    expect(files.reads).toEqual(['candidate.json']);
    expect(phases.requests).toEqual([]);
  });

  it('rejects document-count overflow before touching file metadata', async () => {
    const files = new MemoryFileReader({});
    const graphs = new RecordingGraphInspection();
    const execution = await new LoopOperationModelingCli(files, graphs, new RecordingPhaseEvaluation()).execute([
      'graph', 'inspect', ...Array.from({ length: 65 }, (_, index) => `${index}.loopop`),
    ]);

    expect(execution.exitCode).toBe(2);
    expect(files.stats).toEqual([]);
    expect(graphs.requests).toEqual([]);
  });
});

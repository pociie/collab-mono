import { describe, expect, it } from 'vitest';

import type { EvaluatePhaseTransitionResult } from '../../application/evaluate-phase-transition.js';
import type { OperationDocumentGraphSnapshot } from '../../domain/document-graph.js';
import type { OperationDocumentSource } from '../../domain/document-source.js';
import { parsePhaseEvaluationRequest } from './phase-evaluation-request.js';
import {
  maximumPhaseRequestBytes,
  presentCapabilitiesReport,
  presentGraphReport,
  presentPhaseReport,
} from './portable-operation-model-report.js';

const digest = (character: string): string => `sha256:${character.repeat(64)}`;

describe('portable operation-model reports', () => {
  it('advertises only bounded report-only capabilities', () => {
    expect(presentCapabilitiesReport()).toMatchObject({
      authorityEffect: 'none',
      stateMutationPerformed: false,
      runtimeIntegrationAuthorized: false,
      result: {
        effectClass: 'read_only',
        preparedExecutableRequired: true,
        limits: { maxPhaseRequestBytes: maximumPhaseRequestBytes },
      },
    });
  });

  it('removes local source URIs and binds graph evidence to content and target revision', () => {
    const sources: readonly OperationDocumentSource[] = [
      { uri: 'file:///Users/example/private/plan.loopop', content: 'document planDoc {}' },
    ];
    const snapshot: OperationDocumentGraphSnapshot = {
      projectionCompleteness: 'complete',
      documents: [{ id: 'planDoc', sourceUri: sources[0].uri, imports: [], symbols: [] }],
      references: [],
      diagnostics: [],
      affectedDocumentIds: [],
    };

    const first = presentGraphReport(`git-object:${'a'.repeat(40)}`, sources, [], snapshot);
    const second = presentGraphReport(`git-object:${'b'.repeat(40)}`, sources, [], snapshot);
    expect(JSON.stringify(first)).not.toContain('sourceUri');
    expect(JSON.stringify(first)).not.toContain('/Users/');
    expect(first.candidateFingerprint).not.toBe(second.candidateFingerprint);
  });

  it('expresses an allowed result as a no-effect candidate only', () => {
    const request = parsePhaseEvaluationRequest(JSON.stringify({
      kind: 'loop-operation-phase-evaluation-request/v1',
      schemaVersion: 1,
      targetRevisionRef: `git-object:${'a'.repeat(40)}`,
      candidate: { from: 'planned', to: 'ready' },
      evidence: {
        authority: { satisfied: true, evidenceRevision: digest('a'), reason: 'current' },
        approval: { satisfied: true, evidenceRevision: digest('b'), reason: 'current' },
        settlement: { satisfied: true, evidenceRevision: digest('c'), reason: 'current' },
        evidenceFreshness: { satisfied: true, evidenceRevision: digest('d'), reason: 'current' },
      },
    }));
    const result: EvaluatePhaseTransitionResult = {
      admission: {
        candidate: { from: 'planned', to: 'ready' },
        allowed: true,
        failures: [],
        gateDecisions: [
          { kind: 'authority', allowed: true, evidenceRevision: digest('a'), reason: 'current' },
          { kind: 'approval', allowed: true, evidenceRevision: digest('b'), reason: 'current' },
          { kind: 'settlement', allowed: true, evidenceRevision: digest('c'), reason: 'current' },
          { kind: 'evidence_freshness', allowed: true, evidenceRevision: digest('d'), reason: 'current' },
        ],
      },
      topology: {
        candidate: { from: 'planned', to: 'ready' },
        topologicallyAllowed: true,
        policyAllowed: true,
        transitioned: true,
        resultingState: 'ready',
        emittedActionCount: 0,
      },
    };

    expect(presentPhaseReport(request, result)).toMatchObject({
      outcome: 'allowed_candidate',
      authorityEffect: 'none',
      stateMutationPerformed: false,
      result: { wouldTransition: true, emittedActionCount: 0 },
    });
  });

  it('rejects portable graph values containing a non-macOS absolute locator', () => {
    const snapshot: OperationDocumentGraphSnapshot = {
      projectionCompleteness: 'partial',
      documents: [{ id: 'planDoc', sourceUri: 'file:///tmp/plan.loopop', imports: [], symbols: [] }],
      references: [],
      diagnostics: [{
        code: 'syntax_error',
        severity: 'error',
        documentId: 'planDoc',
        message: 'parser copied /home/example/private.loopop',
      }],
      affectedDocumentIds: [],
    };

    expect(() => presentGraphReport(
      `git-object:${'a'.repeat(40)}`,
      [{ uri: 'file:///tmp/plan.loopop', content: 'document planDoc {}' }],
      [],
      snapshot,
    )).toThrow(/local locator/u);
  });
});

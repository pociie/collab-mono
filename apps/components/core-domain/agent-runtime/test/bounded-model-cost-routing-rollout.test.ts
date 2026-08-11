import { describe, expect, it } from 'vitest';
import {
  PHASE_6_CANARY_CAPS,
  admitPhase6Canary,
  canContinuePhase6Canary,
  parseModelCostRoutingRollout,
  resolvePhase6Attempt,
} from '../application/model-execution/bounded-model-cost-routing-rollout.js';

const admission = (overrides = {}) => ({
  rolloutValue: 'communication',
  cohort: 'communication' as const,
  risk: 'low' as const,
  activationRef: PHASE_6_CANARY_CAPS.activationRef,
  estimatedCallCostMicrousd: 20_000,
  actualAssignmentCostMicrousd: 0,
  actualPhaseCostMicrousd: 0,
  priorAttemptFingerprints: [],
  automaticEscalations: 0,
  ...overrides,
});

describe('bounded model-cost-routing Phase 6 canary', () => {
  it('keeps every unset, malformed, non-communication, and high-risk call on legacy routing', () => {
    expect(parseModelCostRoutingRollout(undefined)).toBeUndefined();
    expect(parseModelCostRoutingRollout('future')).toBeUndefined();
    expect(admitPhase6Canary(admission({ rolloutValue: undefined })).status).toBe('legacy');
    expect(admitPhase6Canary(admission({ cohort: 'investigation' })).reason).toBe(
      'COHORT_NOT_APPROVED',
    );
    expect(admitPhase6Canary(admission({ risk: 'high' })).reason).toBe('HIGH_RISK');
  });

  it('admits only an approved, known, bounded communication decision and rejects unknown/duplicate costs', () => {
    expect(admitPhase6Canary(admission())).toMatchObject({ status: 'route_policy', pinned: true });
    expect(admitPhase6Canary(admission({ estimatedCallCostMicrousd: undefined })).reason).toBe(
      'UNKNOWN_ESTIMATE',
    );
    expect(
      admitPhase6Canary(
        admission({ nextAttemptFingerprint: 'same', priorAttemptFingerprints: ['same'] }),
      ).reason,
    ).toBe('DUPLICATE_FINGERPRINT');
    expect(admitPhase6Canary(admission({ actualAssignmentCostMicrousd: null })).reason).toBe(
      'ASSIGNMENT_CAP_EXCEEDED',
    );
  });

  it('fails closed for returned identity and allows exactly one attributable escalation', () => {
    const base = {
      requestedModelId: 'gpt-5.6-sol',
      pinnedCatalogModelIds: ['gpt-5.6-sol'],
      qualityGapAttributable: false,
      automaticEscalations: 0,
      hardCapReached: false,
    };
    expect(resolvePhase6Attempt(base).action).toBe('stop_cohort');
    expect(
      resolvePhase6Attempt({
        ...base,
        returnedModelId: 'other',
        pinnedCatalogModelIds: ['gpt-5.6-sol', 'other'],
      }).reason,
    ).toBe('RETURNED_IDENTITY_MISMATCH');
    expect(
      resolvePhase6Attempt({
        ...base,
        returnedModelId: 'gpt-5.6-sol',
        qualityGapAttributable: true,
      }).action,
    ).toBe('escalate_once');
    expect(
      resolvePhase6Attempt({ ...base, returnedModelId: 'gpt-5.6-sol', automaticEscalations: 1 })
        .action,
    ).toBe('ask_human');
  });

  it('requires the full five-day canary window and stops above the failure regression cap', () => {
    expect(
      canContinuePhase6Canary({
        samples: 99,
        elapsedHours: 120,
        failureRateRegressionPercentagePoints: 0,
      }),
    ).toBe(false);
    expect(
      canContinuePhase6Canary({
        samples: 100,
        elapsedHours: 120,
        failureRateRegressionPercentagePoints: 2,
      }),
    ).toBe(true);
    expect(
      canContinuePhase6Canary({
        samples: 100,
        elapsedHours: 120,
        failureRateRegressionPercentagePoints: 2.01,
      }),
    ).toBe(false);
  });
});

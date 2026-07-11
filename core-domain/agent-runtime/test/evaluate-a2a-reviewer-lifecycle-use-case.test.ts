import { describe, expect, it } from 'vitest';
import {
  createEvaluateA2AReviewerLifecycleUseCase,
  DefaultA2AReviewerLifecycleReportAssembler,
  type A2AReviewerLifecycleReportAssembly,
} from '../application/use-cases/evaluate-a2a-reviewer-lifecycle-use-case.js';
import type {
  A2AReviewerLifecycleControlsSnapshot,
  A2AReviewerLifecyclePolicyInput,
  A2AReviewerLifecycleRoleContractSnapshot,
} from '../domain/runtime-collaboration/index.js';

describe('createEvaluateA2AReviewerLifecycleUseCase', () => {
  it('returns report-only lifecycle hardening snapshots through the default policy', () => {
    const report = createEvaluateA2AReviewerLifecycleUseCase().conduct(input());

    expect(report).toMatchObject({
      scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
      mode: 'hardening_ready_report_only',
      decision: 'hardening_ready_report_only',
      runtimeBehavior: 'report_only',
      publicSurfaceImpact: 'none',
      controls: {
        rollbackMode: 'local_phase_execution',
        allowedGrantKinds: [],
      },
      boundaryGrantKinds: [],
      source: 'lifecycle_hardening_policy',
    });
  });

  it('allows report assembly to be observed without changing policy behavior', () => {
    const received: unknown[] = [];
    const defaultAssembler = new DefaultA2AReviewerLifecycleReportAssembler();
    const reportAssembler: A2AReviewerLifecycleReportAssembly = {
      assemble(input) {
        const report = defaultAssembler.assemble(input);
        received.push({
          decision: report.decision,
          runtimeBehavior: report.runtimeBehavior,
          roleCount: report.roleCount,
        });
        return report;
      },
    };

    const report = createEvaluateA2AReviewerLifecycleUseCase({ reportAssembler })
      .conduct(input());

    expect(report.decision).toBe('hardening_ready_report_only');
    expect(received).toEqual([{
      decision: 'hardening_ready_report_only',
      runtimeBehavior: 'report_only',
      roleCount: 3,
    }]);
  });

  it('preserves repeated-fingerprint stop as local phase execution', () => {
    const report = createEvaluateA2AReviewerLifecycleUseCase().conduct(input({
      fingerprint: {
        currentFingerprint: '1caf870779853769',
        unchangedCount: 3,
      },
    }));

    expect(report).toMatchObject({
      mode: 'local_phase_execution',
      decision: 'stopped_repeated_fingerprint',
      stopReasons: ['unchanged_decision_fingerprint_limit_reached'],
      problem: 'local_phase_execution repeated unchanged plan-loop decisions',
      runtimeBehavior: 'report_only',
    });
  });

  it('preserves tool boundary conflicts without invoking runtime behavior', () => {
    const report = createEvaluateA2AReviewerLifecycleUseCase().conduct(input({
      controls: {
        ...controls(),
        allowedGrantKinds: ['tool'],
      },
      boundaryConflicts: ['mcp'],
    }));

    expect(report).toMatchObject({
      mode: 'local_phase_execution',
      decision: 'stopped_boundary_conflict',
      runtimeBehavior: 'report_only',
      publicSurfaceImpact: 'none',
      boundaryGrantKinds: ['tool', 'mcp'],
      stopReasons: [
        'tool_boundary_conflict:tool',
        'tool_boundary_conflict:mcp',
      ],
    });
  });
});

function input(
  overrides: Partial<A2AReviewerLifecyclePolicyInput> = {},
): A2AReviewerLifecyclePolicyInput {
  return {
    scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
    roles: roles(),
    evidenceRefs: ['resources/plan/harness/a2a-plan-loop-composition-lifecycle-hardening-proposal.md'],
    controls: controls(),
    ...overrides,
  };
}

function roles(): readonly A2AReviewerLifecycleRoleContractSnapshot[] {
  return [
    role('business_flow_reviewer'),
    role('module_owner_reviewer'),
    role('runtime_policy_reviewer'),
  ];
}

function role(roleId: string): A2AReviewerLifecycleRoleContractSnapshot {
  return {
    roleId,
    purpose: `${roleId} reviews report-only lifecycle evidence.`,
    evidenceRefs: ['tmp/harness/a2a-loop-composition-implementation-slice/promotion-intake.json'],
    expectedResponseContract: 'structured finding report only',
    timeoutBehavior: 'return unresolved finding before budget is exceeded',
  };
}

function controls(): A2AReviewerLifecycleControlsSnapshot {
  return {
    workerCap: 3,
    maximumReviewRounds: 2,
    unchangedFingerprintLimit: 3,
    maximumRevisionCount: 2,
    aggregationRule: 'fan_out_fan_in with one synthesis owner',
    synthesisOwner: 'aggregation_reviewer',
    disagreementPolicy: 'escalate to targeted question',
    rollbackMode: 'local_phase_execution',
    allowedGrantKinds: [],
    tokenBudget: 'bounded reviewer summary only',
    timeBudget: 'single planning turn',
  };
}

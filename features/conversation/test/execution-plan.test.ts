import { describe, expect, it } from 'vitest';
import {
  Plan,
  coordinationRequested,
  coordinationResolvedAt,
  createPlanExecution,
  pendingAdjustments,
  planConfirmed,
  planProposed,
  planProposedFromExecution,
  readySteps,
  stepConcluded,
  stepConcludedFromExecution,
  stepCoordinationRequestedFromExecution,
} from '../domain/execution/execution-plan.js';
import type { SingleExecution } from '../domain/execution/execution.js';
import type { ExecutionStep } from '../domain/execution/execution-plan.js';

const step = (
  id: string,
  overrides?: Partial<ExecutionStep>,
): ExecutionStep => ({
  id,
  label: id,
  agent: 'code',
  complexity: 2,
  status: 'pending',
  requiredApproval: false,
  dependsOn: [],
  ...overrides,
});

describe('Plan', () => {
  it('계획 초안을 제안하고 사용자 승인 후 conducting 상태로 전환한다', () => {
    const draft = {
      title: 'Collab 문서화',
      description: 'docs에 애플리케이션 설명을 작성한다.',
      steps: [step('inspect'), step('write', { dependsOn: ['inspect'] })],
      riskNote: '문서 경로 확인 필요',
    };

    const proposed = Plan.start('exec-1', 'ch-1', 'ex-1', { workflowRef: 'wf-docs' })
      .propose(draft)
      .toSnapshot();

    expect(proposed.status).toBe('awaiting-approval');
    expect(proposed.title).toBe('Collab 문서화');
    expect(proposed.progress).toEqual({ concluded: 0, total: 2 });
    expect(proposed.workflowRef).toBe('wf-docs');

    const confirmed = Plan.fromSnapshot(proposed)
      .confirm('user-1')
      .toSnapshot();

    expect(confirmed.status).toBe('conducting');
    expect(confirmed.approvedBy).toBe('user-1');
  });

  it('조정 요청과 해결을 단계 상태 전이로 캡슐화한다', () => {
    const plan = Plan.start('exec-1', 'ch-1', 'ex-1')
      .propose({
        title: '디자인 대안',
        description: '이미지 시안 3개를 제공한다.',
        steps: [step('design'), step('review')],
      })
      .confirm('user-1')
      .requestCoordination('design');

    expect(plan.pendingAdjustments().map(item => item.id)).toEqual(['design']);
    expect(plan.stepAwaitingCoordination()?.id).toBe('design');

    const resumed = plan.resolveCoordination('design').toSnapshot();

    expect(resumed.steps.find(item => item.id === 'design')?.status).toBe('conducting');
  });

  it('조정 요청 식별자와 단계를 연결하고 해당 조정만 재개한다', () => {
    const requestedAt = new Date('2026-01-01T00:00:00.000Z');
    const resolvedAt = new Date('2026-01-01T00:01:00.000Z');
    const plan = Plan.start('exec-1', 'ch-1', 'ex-1')
      .propose({
        title: 'Subagent 승인',
        description: '권한 승인을 단계별로 확인한다.',
        steps: [step('design'), step('code')],
      })
      .confirm('user-1')
      .requestStepCoordination('design', 'adj-design', requestedAt)
      .requestStepCoordination('code', 'adj-code', requestedAt);

    expect(plan.stepAwaitingAdjustment('adj-design')?.id).toBe('design');
    expect(plan.stepAwaitingAdjustment('adj-code')?.id).toBe('code');

    const resolved = plan.resolveStepCoordination('adj-code', resolvedAt).toSnapshot();
    const design = resolved.steps.find(item => item.id === 'design');
    const code = resolved.steps.find(item => item.id === 'code');

    expect(design?.status).toBe('awaiting-approval');
    expect(design?.coordination?.adjustmentId).toBe('adj-design');
    expect(code?.status).toBe('conducting');
    expect(code?.coordination?.adjustmentId).toBe('adj-code');
    expect(code?.coordination?.resolvedAt).toEqual(resolvedAt);
  });

  it('알 수 없는 조정 식별자는 계획 상태를 변경하지 않는다', () => {
    const plan = Plan.start('exec-1', 'ch-1', 'ex-1')
      .propose({
        title: '조정 없음',
        description: '등록되지 않은 조정 제출은 무시한다.',
        steps: [step('review')],
      })
      .confirm('user-1')
      .requestStepCoordination('review', 'adj-review', new Date('2026-01-01T00:00:00.000Z'));
    const before = plan.toSnapshot();
    const after = plan.resolveStepCoordination('adj-unknown').toSnapshot();

    expect(after).toEqual(before);
  });

  it('의존성이 충족된 단계와 진행률을 계산한다', () => {
    const plan = Plan.start('exec-1', 'ch-1', 'ex-1')
      .propose({
        title: '리팩토링',
        description: '도메인 객체를 정리한다.',
        steps: [
          step('plan'),
          step('implement', { dependsOn: ['plan'] }),
          step('verify', { dependsOn: ['implement'] }),
        ],
      })
      .confirm('user-1');

    expect(plan.readySteps().map(item => item.id)).toEqual(['plan']);

    const initialReadiness = plan.readiness();

    expect(initialReadiness.toSnapshot()).toEqual({
      executionId: 'exec-1',
      status: 'conducting',
      progress: { concluded: 0, total: 3 },
      pendingAdjustments: [],
      readySteps: [expect.objectContaining({ id: 'plan' })],
      awaitingStep: undefined,
    });

    const afterPlan = plan.concludeStep('plan');

    expect(afterPlan.progress()).toEqual({ concluded: 1, total: 3 });
    expect(afterPlan.readySteps().map(item => item.id)).toEqual(['implement']);
  });

  it('계획 준비 상태를 방어적 read value object로 제공한다', () => {
    const plan = Plan.start('exec-1', 'ch-1', 'ex-1')
      .propose({
        title: '조정 리팩토링',
        description: '대기 중인 조정과 준비 단계를 읽는다.',
        steps: [
          step('inspect', { status: 'concluded' }),
          step('adjust', { status: 'awaiting-approval' }),
          step('verify', { dependsOn: ['inspect'] }),
        ],
      })
      .confirm('user-1');
    const readiness = plan.readiness();
    const snapshot = readiness.toSnapshot();

    snapshot.pendingAdjustments[0]!.status = 'concluded';
    snapshot.readySteps[0]!.status = 'concluded';

    expect(readiness.progress()).toEqual({ concluded: 1, total: 3 });
    expect(readiness.pendingAdjustments().map(item => item.id)).toEqual(['adjust']);
    expect(readiness.readySteps().map(item => item.id)).toEqual(['verify']);
    expect(readiness.awaitingStep()?.id).toBe('adjust');
    expect(plan.pendingAdjustments().map(item => item.id)).toEqual(['adjust']);
  });

  it('기존 함수형 API는 Plan 객체에 위임해 동일한 결과를 제공한다', () => {
    const initial = createPlanExecution('exec-1', 'ch-1', 'ex-1');
    const proposed = planProposed(initial, {
      title: '승인 테스트',
      description: '기존 wrapper 동작을 유지한다.',
      steps: [step('approval')],
    });
    const confirmed = planConfirmed(proposed, 'user-1');
    const blocked = coordinationRequested(confirmed, 'approval');
    const resumed = coordinationResolvedAt(blocked, 'approval');
    const concluded = stepConcluded(resumed, 'approval');

    expect(pendingAdjustments(blocked).map(item => item.id)).toEqual(['approval']);
    expect(readySteps(proposed).map(item => item.id)).toEqual(['approval']);
    expect(resumed.steps[0].status).toBe('conducting');
    expect(concluded.status).toBe('concluded');
    expect(concluded.progress).toEqual({ concluded: 1, total: 1 });
  });

  it('execution union 입력에서 plan 상태 전이만 적용한다', () => {
    const initial = createPlanExecution('exec-plan', 'ch-1', 'ex-1');
    const draft = {
      title: 'Union plan',
      description: 'Execution union에서 plan만 갱신한다.',
      steps: [step('design')],
    };
    const proposed = planProposedFromExecution(undefined, initial, draft);
    const requested = stepCoordinationRequestedFromExecution(proposed, 'design', 'adj-design');
    const concluded = stepConcludedFromExecution(requested, 'design');
    const single: SingleExecution = {
      kind: 'single',
      id: 'exec-single',
      channelId: 'ch-1',
      exchangeId: 'ex-1',
      status: 'pending',
      conductedAt: new Date('2026-01-01T00:00:00.000Z'),
    };

    expect(proposed.title).toBe('Union plan');
    expect(requested?.steps[0].coordination?.adjustmentId).toBe('adj-design');
    expect(concluded?.steps[0].status).toBe('concluded');
    expect(stepCoordinationRequestedFromExecution(single, 'design', 'adj-design')).toBeUndefined();
    expect(stepConcludedFromExecution(single, 'design')).toBeUndefined();
  });

  it('execution union 입력에서 plan snapshot만 aggregate 진입점으로 허용한다', () => {
    const initial = createPlanExecution('exec-plan', 'ch-1', 'ex-1');
    const single: SingleExecution = {
      kind: 'single',
      id: 'exec-single',
      channelId: 'ch-1',
      exchangeId: 'ex-1',
      status: 'pending',
      conductedAt: new Date('2026-01-01T00:00:00.000Z'),
    };

    expect(Plan.requireSnapshot(initial, initial.id)).toMatchObject({
      id: 'exec-plan',
      kind: 'plan',
    });
    expect(() => Plan.requireSnapshot(single, single.id)).toThrow('PlanExecution not found: exec-single');
    expect(() => Plan.requireSnapshot(undefined, 'missing')).toThrow('PlanExecution not found: missing');
  });
});

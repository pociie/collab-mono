import { describe, expect, it } from 'vitest';
import {
  AgentDisagreementAdjustment,
  ContextRequestAdjustment,
  coordinationAdjustmentFactory,
  coordinationWithAdjustmentTemplate,
  HandoffReviewAdjustment,
  materializeCoordinationAdjustment,
  PermissionDecisionAdjustment,
  ScopeChangeAdjustment,
} from '../domain/execution/coordination-adjustment-template.js';
import {
  Clarification,
  DesignAlternatives,
  PermissionGate,
  ScopeAdjustment,
} from '../domain/execution/workflow-control-surface.js';
import type { CoordinationRequest } from '../domain/execution/coordination-request.js';

function request(overrides: Partial<CoordinationRequest> = {}): CoordinationRequest {
  return {
    id: 'coord-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    requestRefId: 'req-1',
    kind: 'permission_gate',
    status: 'open',
    title: 'Workspace edit permission',
    summary: 'Docs Agent requests workspace.edit.',
    requiredDecision: 'user',
    proposals: [],
    responses: [],
    recommendedAction: 'promote_to_approval',
    createdAt: 100,
    updatedAt: 100,
    ...overrides,
  };
}

describe('coordination adjustment templates', () => {
  it('selects fallback adjustment objects through coordinationAdjustmentFactory', () => {
    expect(coordinationAdjustmentFactory.create(request({ kind: 'context_request' })))
      .toBeInstanceOf(ContextRequestAdjustment);
    expect(coordinationAdjustmentFactory.create(request({ kind: 'scope_adjustment' })))
      .toBeInstanceOf(ScopeChangeAdjustment);
    expect(coordinationAdjustmentFactory.create(request({ kind: 'agent_disagreement' })))
      .toBeInstanceOf(AgentDisagreementAdjustment);
    expect(coordinationAdjustmentFactory.create(request({ kind: 'handoff_review' })))
      .toBeInstanceOf(HandoffReviewAdjustment);
    expect(coordinationAdjustmentFactory.create(request({ kind: 'tool_policy_adjustment' })))
      .toBeInstanceOf(PermissionDecisionAdjustment);
  });

  it('materializes fallback adjustments through factory-selected objects', () => {
    const disagreement = coordinationAdjustmentFactory
      .create(request({ kind: 'agent_disagreement' }))
      .materialize(request({ kind: 'agent_disagreement' }));
    const handoff = coordinationAdjustmentFactory
      .create(request({ kind: 'handoff_review' }))
      .materialize(request({ kind: 'handoff_review' }));

    expect(disagreement.question).toContain('의견 차이');
    expect(handoff.question).toContain('handoff');
    if (disagreement.interaction.kind !== 'single_select') throw new Error('expected single_select');
    if (handoff.interaction.kind !== 'single_select') throw new Error('expected single_select');
    expect(disagreement.interaction.options.map(option => option.id)).toEqual([
      'request_context',
      'apply_scope_change',
      'reject_and_cancel',
    ]);
    expect(handoff.interaction.options.map(option => option.id)).toEqual([
      'request_context',
      'resume_without_approval',
      'reject_and_cancel',
    ]);
  });

  it('lets design surfaces materialize visual image selections directly', () => {
    const surface = DesignAlternatives.create({
      id: 'surface-design',
      title: '디자인 시안 선택',
      summary: '이미지 시안 3개 중 방향을 선택합니다.',
      artifactExpectationIds: ['artifact-design-images'],
      alternativeCount: 3,
    });
    const proposal = surface.materializeAdjustment(request({
      kind: 'scope_adjustment',
      recommendedAction: 'apply_scope_change',
      controlSurface: surface.toSnapshot(),
    }));

    expect(proposal).toMatchObject({
      category: 'Design',
      type: 'design_alternative_gallery',
      interaction: { kind: 'visual_select' },
    });
    if (proposal.interaction.kind !== 'visual_select') throw new Error('expected visual_select');
    expect(proposal.interaction.options).toHaveLength(3);
    expect(proposal.interaction.options[0].artifacts?.[0]).toMatchObject({
      kind: 'image',
      role: 'preview',
    });
  });

  it('lets clarification surfaces materialize user instruction forms directly', () => {
    const surface = Clarification.create({
      id: 'surface-clarification',
      title: '추가 작업 지침 요청',
      summary: '작업 전 사용자 선호와 제약을 확인합니다.',
    });
    const proposal = surface.materializeAdjustment(request({
      kind: 'context_request',
      recommendedAction: 'request_context',
      controlSurface: surface.toSnapshot(),
    }));

    expect(proposal).toMatchObject({
      category: 'Workflow',
      type: 'context_request',
      interaction: { kind: 'form' },
    });
  });

  it('lets permission and scope surfaces materialize selectable decisions directly', () => {
    const permission = PermissionGate.create({
      id: 'surface-permission',
      title: '작업 권한 확인',
      summary: 'workspace.edit 권한 확인이 필요합니다.',
      permission: 'workspace.edit',
      approvalKind: 'workspace_edit',
    });
    const scope = ScopeAdjustment.create({
      id: 'surface-scope',
      title: '작업 범위 조정',
      summary: '파일 수정 대신 계획 범위로 축소합니다.',
      proposedScope: 'plan_only',
    });

    const permissionProposal = permission.materializeAdjustment(request({
      controlSurface: permission.toSnapshot(),
    }));
    const scopeProposal = scope.materializeAdjustment(request({
      kind: 'scope_adjustment',
      recommendedAction: 'apply_scope_change',
      controlSurface: scope.toSnapshot(),
    }));

    expect(permissionProposal.interaction.kind).toBe('single_select');
    expect(scopeProposal.interaction.kind).toBe('single_select');
    if (permissionProposal.interaction.kind !== 'single_select') throw new Error('expected single_select');
    if (scopeProposal.interaction.kind !== 'single_select') throw new Error('expected single_select');
    expect(permissionProposal.interaction.options.map(option => option.id)).toContain('promote_to_approval');
    expect(scopeProposal.interaction.options.map(option => option.id)).toEqual([
      'apply_scope_change',
      'request_context',
      'reject_and_cancel',
    ]);
  });

  it('materializes permission gates as blocking selectable decisions', () => {
    const proposal = materializeCoordinationAdjustment(request());

    expect(proposal).toMatchObject({
      schemaVersion: 1,
      category: 'Workflow',
      type: 'permission_gate',
      blocking: true,
      interaction: { kind: 'single_select' },
    });
    if (proposal.interaction.kind !== 'single_select') throw new Error('expected single_select');
    expect(proposal.interaction.options.map(option => option.id)).toEqual([
      'promote_to_approval',
      'apply_scope_change',
      'request_context',
      'reject_and_cancel',
    ]);
  });

  it('materializes context requests as a user instruction form', () => {
    const proposal = materializeCoordinationAdjustment(request({
      kind: 'context_request',
      recommendedAction: 'request_context',
    }));

    expect(proposal.interaction).toMatchObject({
      kind: 'form',
      fields: [{ id: 'context', input: 'textarea', required: true }],
    });
  });

  it('attaches generated templates to public coordination requests', () => {
    const coordination = coordinationWithAdjustmentTemplate(request());

    expect(coordination.adjustmentRequestId).toBe('coord-1-adjustment');
    expect(coordination.adjustment?.question).toContain('권한');
  });

  it('materializes design alternative surfaces as visual image selection templates', () => {
    const proposal = materializeCoordinationAdjustment(request({
      kind: 'scope_adjustment',
      recommendedAction: 'apply_scope_change',
      controlSurface: {
        id: 'surface-design',
        kind: 'design_alternative_gallery',
        title: '디자인 시안 선택',
        summary: '이미지 시안 3개 중 방향을 선택합니다.',
        blocking: true,
        requiredDecision: 'user',
        recommendedAction: 'apply_scope_change',
        coordinationKind: 'scope_adjustment',
        actions: [],
        artifactExpectationIds: ['artifact-design-images'],
        alternativeCount: 3,
        presentation: 'image_gallery',
        selectionMode: 'compare',
      },
    }));

    expect(proposal).toMatchObject({
      category: 'Design',
      type: 'design_alternative_gallery',
      interaction: { kind: 'visual_select' },
    });
    if (proposal.interaction.kind !== 'visual_select') throw new Error('expected visual_select');
    expect(proposal.interaction.options).toHaveLength(3);
    const artifact = proposal.interaction.options[0].artifacts?.[0];
    expect(artifact).toMatchObject({
      kind: 'image',
      role: 'preview',
    });
    if (artifact?.kind !== 'image') throw new Error('expected image artifact');
    expect(artifact.url).toMatch(/^data:image\/svg\+xml/);
  });
});

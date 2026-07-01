import { describe, expect, it } from 'vitest';
import {
  activeCoordinationViewModels,
  coordinationViewModel,
} from '../../../apps/web/react/src/application/selectors/coordination-view-model.js';
import { workspaceRuntimeSummary } from '../../../apps/web/react/src/application/selectors/workspace-runtime-view-model.js';
import type {
  ApprovalRequestDto,
  CoordinationRequestDto,
  OrchestratorRunDto,
  SubAgentRunDto,
} from '../../../apps/web/react/src/lib/chat-client/chat-session-contract.js';

const baseTime = 1_800_000_000_000;

describe('workspace coordination projection', () => {
  it('[P0] treats open coordination requests as visible workspace runtime work', () => {
    const summary = workspaceRuntimeSummary({
      orchestratorRuns: {
        'orch-running': orchestratorRun({ id: 'orch-running', status: 'running', createdAt: baseTime + 10 }),
        'orch-done': orchestratorRun({ id: 'orch-done', status: 'completed', createdAt: baseTime + 20 }),
      },
      subAgentRuns: {
        'sub-queued': subAgentRun({ id: 'sub-queued', status: 'queued', createdAt: baseTime + 30 }),
        'sub-done': subAgentRun({ id: 'sub-done', status: 'completed', createdAt: baseTime + 40 }),
      },
      approvalRequests: {
        'approval-pending': approvalRequest({ id: 'approval-pending', status: 'pending', requestedAt: baseTime + 50 }),
        'approval-done': approvalRequest({ id: 'approval-done', status: 'approved', requestedAt: baseTime + 60 }),
      },
      coordinationRequests: {
        'coord-open': coordinationRequest({
          id: 'coord-open',
          title: '권한 범위 확인',
          status: 'open',
          updatedAt: baseTime + 70,
        }),
        'coord-resolved': coordinationRequest({
          id: 'coord-resolved',
          title: '완료된 조정',
          status: 'resolved',
          updatedAt: baseTime + 80,
        }),
      },
    });

    expect(summary.activeRunCount).toBe(2);
    expect(summary.pendingApprovalCount).toBe(1);
    expect(summary.pendingCoordinationCount).toBe(1);
    expect(summary.visibleCount).toBe(4);
    expect(summary.pendingCoordinations.map(item => item.id)).toEqual(['coord-open']);
  });

  it('[P0] keeps a coordination-only state visible in the workspace queue', () => {
    const summary = workspaceRuntimeSummary({
      orchestratorRuns: {},
      subAgentRuns: {},
      approvalRequests: {},
      coordinationRequests: {
        'coord-design': designGalleryCoordination({ updatedAt: baseTime + 10 }),
      },
    });

    expect(summary.activeRunCount).toBe(0);
    expect(summary.visibleCount).toBe(1);
    expect(summary.pendingCoordinations[0]?.controlSurface?.kind).toBe('design_alternative_gallery');
  });

  it('[P0] preserves design gallery control surfaces and artifact expectations', () => {
    const viewModel = coordinationViewModel(designGalleryCoordination({ updatedAt: baseTime + 10 }));

    expect(viewModel.controlSurface?.kind).toBe('design_alternative_gallery');
    expect(viewModel.artifactExpectations?.map(item => item.kind)).toEqual(['image']);
    expect(viewModel.adjustment?.interaction.kind).toBe('visual_select');
    expect(viewModel.actions.map(action => action.id)).toContain('request_context');
    expect(viewModel.actions.map(action => action.id)).toContain('reject_and_cancel');
  });

  it('[P1] filters resolved coordination items and sorts open items by recency', () => {
    const open = activeCoordinationViewModels([
      coordinationRequest({ id: 'older', title: '이전 조정', status: 'open', updatedAt: baseTime + 10 }),
      coordinationRequest({ id: 'resolved', title: '해결됨', status: 'resolved', updatedAt: baseTime + 30 }),
      coordinationRequest({ id: 'newer', title: '최근 조정', status: 'open', updatedAt: baseTime + 20 }),
    ]);

    expect(open.map(item => item.id)).toEqual(['newer', 'older']);
  });

  it('[P1] exposes permission gate approve/reject actions for workspace resolution', () => {
    const viewModel = coordinationViewModel(coordinationRequest({
      id: 'coord-permission',
      kind: 'permission_gate',
      title: 'workspace.edit 권한 확인',
      recommendedAction: 'promote_to_approval',
      controlSurface: {
        id: 'surface-permission',
        kind: 'permission_gate',
        title: '권한 확인',
        summary: 'workspace.edit 권한을 승인하거나 거절합니다.',
        blocking: true,
        requiredDecision: 'user',
        recommendedAction: 'promote_to_approval',
        coordinationKind: 'permission_gate',
        actions: [],
        permission: 'workspace.edit',
        approvalKind: 'workspace_edit',
      },
    }));

    const promote = viewModel.actions.find(action => action.id === 'promote_to_approval');
    const reject = viewModel.actions.find(action => action.id === 'reject_and_cancel');

    expect(promote?.approved).toBe(true);
    expect(promote?.tone).toBe('primary');
    expect(reject?.approved).toBe(false);
    expect(reject?.tone).toBe('danger');
    expect(viewModel.controlSurface?.kind).toBe('permission_gate');
  });
});

function orchestratorRun(overrides: Partial<OrchestratorRunDto> = {}): OrchestratorRunDto {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: '현재 작업을 점검해줘.',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: ['sub-1'],
    createdAt: baseTime,
    ...overrides,
  };
}

function subAgentRun(overrides: Partial<SubAgentRunDto> = {}): SubAgentRunDto {
  return {
    id: 'sub-1',
    orchestratorRunId: 'orch-1',
    label: 'Design Agent',
    purpose: '시안과 권한 범위를 검토합니다.',
    instruction: '대안과 필요한 권한을 제안합니다.',
    status: 'running',
    contextRefs: [],
    createdAt: baseTime,
    ...overrides,
  };
}

function approvalRequest(overrides: Partial<ApprovalRequestDto> = {}): ApprovalRequestDto {
  return {
    id: 'approval-1',
    orchestratorRunId: 'orch-1',
    subAgentRunId: 'sub-1',
    requestRefId: 'req-1',
    title: '문서 작성 승인',
    summary: 'docs/ 아래 파일을 작성합니다.',
    reason: 'workspace edit requires user approval',
    action: 'workspace_edit',
    status: 'pending',
    requestedAt: baseTime,
    files: [{ path: 'docs/README.md', action: 'update' }],
    ...overrides,
  };
}

function coordinationRequest(overrides: Partial<CoordinationRequestDto> = {}): CoordinationRequestDto {
  return {
    id: 'coord-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    requestRefId: 'req-1',
    kind: 'context_request',
    status: 'open',
    title: '추가 지침 확인',
    summary: '작업을 계속하기 전에 필요한 정보를 확인합니다.',
    requiredDecision: 'user',
    proposals: [
      {
        id: 'proposal-1',
        agentRunId: 'sub-1',
        agentLabel: 'Design Agent',
        stance: 'request_context',
        confidence: 0.82,
        rationale: '요구사항을 사용자 선택으로 좁히는 것이 안전합니다.',
        requestedPermissions: ['workspace.read'],
        risks: ['scope ambiguity'],
        traceEventIds: [],
        createdAt: baseTime,
      },
    ],
    responses: [],
    recommendedAction: 'request_context',
    createdAt: baseTime,
    updatedAt: baseTime,
    ...overrides,
  };
}

function designGalleryCoordination(overrides: Partial<CoordinationRequestDto> = {}): CoordinationRequestDto {
  return coordinationRequest({
    id: 'coord-design',
    kind: 'scope_adjustment',
    title: '승인 패널 디자인 시안 선택',
    summary: 'Subagent가 생성할 이미지 시안 3개 중 하나를 선택합니다.',
    recommendedAction: 'apply_scope_change',
    artifactExpectations: [
      {
        id: 'artifact-design-images',
        kind: 'image',
        title: '승인 패널 이미지 시안',
        count: 3,
        required: true,
        producedBy: 'design-agent',
        acceptanceHint: '서로 다른 레이아웃 방향을 비교할 수 있어야 합니다.',
      },
    ],
    controlSurface: {
      id: 'surface-design-gallery',
      kind: 'design_alternative_gallery',
      title: '디자인 시안 선택',
      summary: '이미지 시안 3개를 비교하고 하나를 선택합니다.',
      blocking: true,
      requiredDecision: 'user',
      recommendedAction: 'apply_scope_change',
      coordinationKind: 'scope_adjustment',
      actions: [],
      artifactExpectationIds: ['artifact-design-images'],
      alternativeCount: 3,
      presentation: 'image_gallery',
      selectionMode: 'single',
    },
    adjustment: {
      schemaVersion: 1,
      category: 'design',
      type: 'alternative_selection',
      title: '승인 패널 디자인 방향',
      question: '어떤 디자인 방향으로 진행할까요?',
      blocking: true,
      interaction: {
        kind: 'visual_select',
        options: [
          {
            id: 'compact',
            label: '컴팩트 큐',
            description: '상단 대기 큐 중심의 밀도 높은 레이아웃',
            artifacts: [{ kind: 'image', url: 'artifact://compact.png', alt: '컴팩트 큐 시안' }],
          },
          {
            id: 'review',
            label: '검토 중심',
            description: '의견 조정 내용을 더 크게 드러내는 레이아웃',
            artifacts: [{ kind: 'image', url: 'artifact://review.png', alt: '검토 중심 시안' }],
          },
          {
            id: 'split',
            label: '분할 패널',
            description: '도구 실행과 디자인 시안을 나란히 비교하는 레이아웃',
            artifacts: [{ kind: 'image', url: 'artifact://split.png', alt: '분할 패널 시안' }],
          },
        ],
      },
    },
    ...overrides,
  });
}

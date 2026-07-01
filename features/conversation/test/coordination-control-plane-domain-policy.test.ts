import { describe, expect, it } from 'vitest';
import {
  ControlPlaneCoordination,
  coordinationRequestsForControlPlane,
} from '../domain/execution/coordination-control-plane.domain-policy.js';
import {
  designAlternativeGallerySurface,
  permissionGateSurface,
} from '../domain/execution/workflow-control-surface.js';
import type { WorkflowControlPlane } from '../domain/execution/workflow-control-surface.js';

describe('coordinationRequestsForControlPlane', () => {
  it('composes control surfaces into open coordination requests', () => {
    const controlPlane: WorkflowControlPlane = {
      artifactExpectations: [],
      surfaces: [
        permissionGateSurface({
          id: 'surface-permission',
          title: '작업 권한 확인',
          summary: 'workspace.edit 권한 확인이 필요합니다.',
          permission: 'workspace.edit',
          approvalKind: 'workspace_edit',
        }),
      ],
      defaultSurfaceId: 'surface-permission',
    };

    const requests = coordinationRequestsForControlPlane({
      controlPlane,
      orchestratorRunId: 'orch-1',
      subAgentRunIds: ['sub-1'],
      requestRefId: 'req-1',
      taskRefId: 'task-1',
      createdAt: 100,
    });

    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: 'req-1-surface-permission-coordination',
      kind: 'permission_gate',
      status: 'open',
      title: '작업 권한 확인',
      requestRefId: 'req-1',
      taskRefId: 'task-1',
      orchestratorRunId: 'orch-1',
      subAgentRunIds: ['sub-1'],
      requiredDecision: 'user',
      recommendedAction: 'promote_to_approval',
      controlSurface: expect.objectContaining({
        kind: 'permission_gate',
        permission: 'workspace.edit',
      }),
      createdAt: 100,
      updatedAt: 100,
    });

    expect(ControlPlaneCoordination.from({
      controlPlane,
      orchestratorRunId: 'orch-1',
      subAgentRunIds: ['sub-1'],
      requestRefId: 'req-1',
      taskRefId: 'task-1',
      createdAt: 100,
    }).requests()).toEqual(requests);
  });

  it('keeps design artifact expectations attached to their gallery coordination request', () => {
    const controlPlane: WorkflowControlPlane = {
      artifactExpectations: [{
        id: 'artifact-design-images',
        kind: 'image',
        title: '디자인 시안 이미지',
        count: 3,
        required: true,
        producedBy: 'ui_designer_subagent',
      }],
      surfaces: [
        designAlternativeGallerySurface({
          id: 'surface-design',
          title: '디자인 시안 선택',
          summary: '이미지 시안 3개 중 방향을 선택합니다.',
          artifactExpectationIds: ['artifact-design-images'],
          alternativeCount: 3,
        }),
      ],
    };

    const [request] = coordinationRequestsForControlPlane({
      controlPlane,
      orchestratorRunId: 'orch-1',
      subAgentRunIds: ['designer-1'],
      requestRefId: 'req-design',
      createdAt: 200,
    });

    expect(request.artifactExpectations).toEqual([
      expect.objectContaining({
        id: 'artifact-design-images',
        count: 3,
        producedBy: 'ui_designer_subagent',
      }),
    ]);
    expect(request.controlSurface).toEqual(expect.objectContaining({
      kind: 'design_alternative_gallery',
      artifactExpectationIds: ['artifact-design-images'],
      alternativeCount: 3,
    }));
  });
});

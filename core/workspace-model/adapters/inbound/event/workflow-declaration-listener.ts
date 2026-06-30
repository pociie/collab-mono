// ACL 어댑터: agent 모듈의 WorkflowDeclarationImproved 이벤트를 수신하여
// GoalWorkspaceCache를 무효화한다.
// adapters 계층이므로 agent/index.ts에서 직접 import 허용된다.
import type { WorkflowDeclarationImproved } from '@collab/feature-agent-runtime';
import type { GoalWorkspaceCache } from '../../../domain/goal-workspace/goal-workspace-feedback-cache.js';

export type WorkflowDeclarationEventHandler = (event: WorkflowDeclarationImproved) => void;

export const createWorkflowDeclarationListener = (
  cache: GoalWorkspaceCache,
): WorkflowDeclarationEventHandler => (event) => {
  if (event.goalId) {
    // 특정 goal의 캐시만 무효화 — 다음 조회 시 재프로젝션
    cache.invalidate(event.goalId);
  } else {
    // goalId를 알 수 없는 경우 전체 캐시 무효화 (broad compatibility)
    cache.clear();
  }
};

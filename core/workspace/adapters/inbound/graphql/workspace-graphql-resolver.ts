// GraphQL 리졸버 인터페이스 — 라이브러리 독립적 계약
//
// 라이브러리 선택 시 이 인터페이스를 구현하는 어댑터를 추가한다:
//   graphql-yoga (Vite 친화적, 권장)
//   Apollo Server (NestJS @nestjs/graphql과 통합)
//   Pothos (code-first, TypeScript 타입 안전성)
//
// 현재(In-process)에서는 테스트·스토리북용 mock resolver로 사용 가능하다.
import type { GoalWorkspace, MissionGoalsWorkspace } from '../../../domain/goal-workspace/goal-workspace.js';

export type GoalWorkspaceQueryArgs = {
  missionId: string;
  goalId:    string;
};

export type MissionGoalsWorkspaceQueryArgs = {
  missionId: string;
};

// 리졸버가 구현해야 하는 Query 핸들러
export interface GoalGraphQLResolver {
  goalWorkspace(args: GoalWorkspaceQueryArgs): Promise<GoalWorkspace | null>;
  missionGoalsWorkspace(args: MissionGoalsWorkspaceQueryArgs): Promise<MissionGoalsWorkspace | null>;
}

// 리졸버 팩토리 — composition root가 createGoalWorkspace / createMissionGoalsWorkspace를 주입한다
// PreparedDocumentGraph, GoalWorkspaceCache 등 runtime context는 팩토리 클로저로 주입한다
export type GoalGraphQLResolverFactory = (deps: {
  goalWorkspace:        (args: GoalWorkspaceQueryArgs)        => GoalWorkspace | null;
  missionGoalsWorkspace:(args: MissionGoalsWorkspaceQueryArgs) => MissionGoalsWorkspace | null;
}) => GoalGraphQLResolver;

export const createGoalGraphQLResolver: GoalGraphQLResolverFactory = (deps) => ({
  async goalWorkspace(args) {
    return deps.goalWorkspace(args);
  },
  async missionGoalsWorkspace(args) {
    return deps.missionGoalsWorkspace(args);
  },
});

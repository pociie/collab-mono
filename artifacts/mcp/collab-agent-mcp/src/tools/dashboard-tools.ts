import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { DashboardOverviewDto, WorkspaceDataDto } from '../clients/collab-clients.js';
import type { RuntimeContext } from '../context/runtime-context.js';
import { summarizeError, toolError, toolResult } from './tool-result.js';

const scopeSchema = {
  userId: z.string().optional(),
  teamId: z.string().optional(),
  projectId: z.string().optional(),
};

async function findGoal(ctx: RuntimeContext, input: {
  userId?: string;
  teamId?: string;
  projectId?: string;
  goalId?: string;
  missionId?: string;
}) {
  const scope = await ctx.resolveScope(input);
  const data = await ctx.clients.workspace.get<WorkspaceDataDto>('/workspace/workspace-data', {
    teamId: scope.teamId,
    projectId: scope.projectId,
  });
  for (const mission of data.missions) {
    if (input.missionId && mission.id !== input.missionId) continue;
    const goal = input.goalId
      ? mission.goals.find(item => item.id === input.goalId)
      : mission.goals[0];
    if (goal) return { scope, data, mission, goal };
  }
  throw new Error('대상 미션/goal을 찾을 수 없습니다.');
}

export function registerDashboardTools(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'dashboard.getOverview',
    {
      title: 'Get dashboard overview',
      description: 'Returns dashboard document categories, active document, and mission overview from the workspace service.',
      inputSchema: {
        ...scopeSchema,
        activeDocId: z.string().optional(),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const overview = await ctx.clients.workspace.get<DashboardOverviewDto>(
          '/workspace/dashboard-overview',
          { teamId: scope.teamId, activeDocId: input.activeDocId },
        );
        return toolResult({
          ok: true,
          summary: `Dashboard overview를 조회했습니다. 활성 문서: ${overview.activeDocument.title}`,
          data: { scope, overview },
          nextActions: ['document.get', 'document.extractMissions', 'dashboard.assignMission'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'dashboard.assignMission',
    {
      title: 'Assign mission goal',
      description: 'Assigns a mission goal to a Collab user through the workspace mission command endpoint.',
      inputSchema: {
        ...scopeSchema,
        goalId: z.string(),
        missionId: z.string().optional(),
        assigneeId: z.string().optional(),
        dryRun: z.boolean().optional(),
      },
    },
    async input => {
      try {
        const found = await findGoal(ctx, input);
        const assigneeId = input.assigneeId || found.scope.userId;
        const payload = {
          goalId: found.goal.id,
          missionId: found.mission.id,
          assigneeId,
        };

        if (input.dryRun) {
          return toolResult({
            ok: true,
            summary: `dryRun: '${found.goal.title}' 할당 요청이 유효합니다.`,
            data: { scope: found.scope, payload, mission: found.mission, goal: found.goal },
            nextActions: ['dashboard.assignMission'],
          });
        }

        await ctx.clients.workspace.post<{ ok: boolean }>('/admin/mission/assign', payload);
        return toolResult({
          ok: true,
          summary: `미션 goal '${found.goal.title}'을 ${assigneeId}에게 할당했습니다.`,
          data: { scope: found.scope, payload },
          nextActions: ['dashboard.getOverview', 'workspace.getCurrentContext'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'dashboard.moveMission',
    {
      title: 'Move mission between dashboard lanes',
      description: 'Moves a mission goal between pool and mine lanes. pool→mine assigns the goal; mine→pool unassigns it.',
      inputSchema: {
        ...scopeSchema,
        goalId: z.string(),
        missionId: z.string().optional(),
        fromLane: z.enum(['pool', 'mine', 'others']),
        toLane: z.enum(['pool', 'mine', 'others']),
        assigneeId: z.string().optional(),
        dryRun: z.boolean().optional(),
      },
    },
    async input => {
      try {
        const found = await findGoal(ctx, input);
        const assigneeId = input.assigneeId || found.scope.userId;
        const assignPayload = {
          goalId: found.goal.id,
          missionId: found.mission.id,
          assigneeId,
        };
        const unassignPayload = {
          goalId: found.goal.id,
          missionId: found.mission.id,
        };

        if (input.fromLane === input.toLane) {
          return toolResult({
            ok: true,
            summary: '같은 lane으로 이동하는 요청이라 변경하지 않았습니다.',
            data: { scope: found.scope, mission: found.mission, goal: found.goal },
          });
        }

        if (input.dryRun) {
          return toolResult({
            ok: true,
            summary: `dryRun: ${input.fromLane} → ${input.toLane} 이동 요청이 유효합니다.`,
            data: { scope: found.scope, assignPayload, unassignPayload },
            nextActions: ['dashboard.moveMission'],
          });
        }

        if (input.toLane === 'pool') {
          await ctx.clients.workspace.post<{ ok: boolean }>('/admin/mission/unassign', unassignPayload);
        } else {
          await ctx.clients.workspace.post<{ ok: boolean }>('/admin/mission/assign', assignPayload);
        }

        return toolResult({
          ok: true,
          summary: `미션 goal '${found.goal.title}'을 ${input.fromLane}에서 ${input.toLane}(으)로 이동했습니다.`,
          data: { scope: found.scope, goalId: found.goal.id, missionId: found.mission.id, assigneeId },
          nextActions: ['dashboard.getOverview'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );
}

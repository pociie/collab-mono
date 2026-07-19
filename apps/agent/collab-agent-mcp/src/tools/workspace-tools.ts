import { readFile, stat } from 'node:fs/promises';
import { basename, extname, isAbsolute, relative, resolve } from 'node:path';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { WorkspaceDataDto } from '../clients/collab-clients.js';
import type { RuntimeContext } from '../context/runtime-context.js';
import { summarizeError, toolError, toolResult } from './tool-result.js';

const scopeSchema = {
  userId: z.string().optional(),
  teamId: z.string().optional(),
  projectId: z.string().optional(),
};

const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.mdx', '.json', '.yml', '.yaml', '.csv', '.log',
  '.ts', '.tsx', '.js', '.jsx', '.css', '.html', '.xml', '.sql',
  '.py', '.java', '.go', '.rs', '.sh', '.toml', '.ini',
]);

const MAX_ATTACHMENT_PREVIEW_BYTES = 80_000;

function pathWithin(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function resolveAllowedPath(path: string, roots: readonly string[]): string {
  const target = isAbsolute(path) ? resolve(path) : resolve(process.cwd(), path);
  const allowed = roots.map(root => resolve(root)).some(root => pathWithin(root, target));
  if (!allowed) {
    throw new Error(
      `파일 경로가 허용된 workspace root 밖에 있습니다: ${path}. ` +
      'COLLAB_WORKSPACE_ROOTS 또는 COLLAB_ROOT를 확인하세요.',
    );
  }
  return target;
}

async function workspaceData(ctx: RuntimeContext, input: {
  userId?: string;
  teamId?: string;
  projectId?: string;
}) {
  const scope = await ctx.resolveScope(input);
  const data = await ctx.clients.workspace.get<WorkspaceDataDto>('/workspace/workspace-data', {
    teamId: scope.teamId,
    projectId: scope.projectId,
  });
  return { scope, data };
}

export function registerWorkspaceTools(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'workspace.getCurrentContext',
    {
      title: 'Get current Collab workspace context',
      description: 'Returns the active user, team, project, work areas, and plugin slot map resolved from Collab personal settings.',
      inputSchema: scopeSchema,
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const workspaceContext = await ctx.getWorkspaceContext(input);
        const activeProject = workspaceContext.projects.find(p => p.projectId === scope.projectId);
        const effectiveWorkAreas = workspaceContext.workAreas.filter(area =>
          activeProject?.activeWorkAreaIds.includes(area.workAreaId) &&
          (
            workspaceContext.personalContext.assignedWorkAreaIds.length === 0 ||
            workspaceContext.personalContext.assignedWorkAreaIds.includes(area.workAreaId)
          ),
        );

        return toolResult({
          ok: true,
          summary: `현재 Collab context는 team=${scope.teamId}, project=${scope.projectId}, user=${scope.userId} 입니다.`,
          data: {
            scope,
            activeProject,
            effectiveWorkAreas,
            workspaceContext,
          },
          nextActions: ['document.list', 'dashboard.getOverview', 'preset.get'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'workspace.openMission',
    {
      title: 'Open mission in Collab workspace',
      description: 'Marks a mission as active through the workspace service and returns the mission context needed by the Workspace UI.',
      inputSchema: {
        ...scopeSchema,
        missionId: z.string(),
        documentId: z.string().optional(),
        launchOrchestrator: z.boolean().optional(),
      },
    },
    async input => {
      try {
        const { scope, data } = await workspaceData(ctx, input);
        const mission = data.missions.find(item => item.id === input.missionId);
        if (!mission) return toolError(`미션을 찾을 수 없습니다: ${input.missionId}`);

        await ctx.clients.workspace.post<{ ok: boolean }>('/admin/mission/set-active', {
          missionId: input.missionId,
          documentId: input.documentId ?? mission.fromDocId,
        });

        return toolResult({
          ok: true,
          summary: `미션 '${mission.title}'을 Workspace 작업 대상으로 열었습니다.`,
          data: {
            scope,
            mission,
            uiHint: {
              route: 'workspace',
              selectedMissionId: input.missionId,
              openDocumentDrawer: Boolean(input.documentId ?? mission.fromDocId),
              launchOrchestrator: input.launchOrchestrator ?? true,
            },
          },
          nextActions: ['workspace.getMission', 'workspace.generateOutput', 'workspace.attachFile'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'workspace.getMission',
    {
      title: 'Get mission workspace summary',
      description: 'Returns mission goals, progress, output counts, and the workspace-data mission object.',
      inputSchema: {
        ...scopeSchema,
        missionId: z.string(),
      },
    },
    async input => {
      try {
        const { scope, data } = await workspaceData(ctx, input);
        const mission = data.missions.find(item => item.id === input.missionId);
        if (!mission) return toolError(`미션을 찾을 수 없습니다: ${input.missionId}`);
        const summary = await ctx.clients.workspace.get<unknown>('/workspace/mission-summary', {
          missionId: input.missionId,
        });

        return toolResult({
          ok: true,
          summary: `미션 '${mission.title}' 정보를 조회했습니다.`,
          data: { scope, mission, summary },
          nextActions: ['workspace.openMission', 'workspace.generateOutput', 'workspace.submitMission'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'workspace.attachFile',
    {
      title: 'Attach local file context',
      description: 'Validates a local file path against allowed workspace roots and returns an attachment payload for Collab chat/agent context.',
      inputSchema: {
        ...scopeSchema,
        path: z.string(),
        purpose: z.string().optional(),
        includePreview: z.boolean().optional().default(true),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const resolved = resolveAllowedPath(input.path, ctx.env.workspaceRoots);
        const fileStat = await stat(resolved);
        if (!fileStat.isFile()) {
          return toolError(`파일이 아닙니다: ${input.path}`);
        }

        const ext = extname(resolved).toLowerCase();
        let preview: string | undefined;
        let truncated = false;
        if (input.includePreview && TEXT_EXTENSIONS.has(ext)) {
          const buffer = await readFile(resolved);
          truncated = buffer.byteLength > MAX_ATTACHMENT_PREVIEW_BYTES;
          preview = buffer.subarray(0, MAX_ATTACHMENT_PREVIEW_BYTES).toString('utf8');
        }

        const attachment = {
          name: basename(resolved),
          path: resolved,
          purpose: input.purpose,
          size: fileStat.size,
          ext,
          preview,
          truncated,
        };

        return toolResult({
          ok: true,
          summary: `로컬 파일 '${attachment.name}'을 Collab agent context로 사용할 수 있습니다.`,
          data: { scope, attachment },
          nextActions: ['workspace.generateOutput'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'workspace.generateOutput',
    {
      title: 'Generate workspace output prompt',
      description: 'Builds a standard Orchestrator prompt for generating mission output. Delegates to COLLAB_CHAT_DRAFT_ENDPOINT when configured.',
      inputSchema: {
        ...scopeSchema,
        missionId: z.string(),
        request: z.string(),
        attachmentPaths: z.array(z.string()).optional(),
      },
    },
    async input => {
      try {
        const { scope, data } = await workspaceData(ctx, input);
        const mission = data.missions.find(item => item.id === input.missionId);
        if (!mission) return toolError(`미션을 찾을 수 없습니다: ${input.missionId}`);

        const attachmentBlocks = [];
        for (const path of input.attachmentPaths ?? []) {
          const resolved = resolveAllowedPath(path, ctx.env.workspaceRoots);
          attachmentBlocks.push(`- ${basename(resolved)}: ${resolved}`);
        }

        const prompt = [
          'Collab Workspace Orchestrator로 현재 미션 산출물을 생성해 주세요.',
          `미션: ${mission.title}`,
          `미션 ID: ${mission.id}`,
          `프로젝트: ${scope.projectId}`,
          '',
          'Goals:',
          ...mission.goals.map(goal => `- [${goal.status}] ${goal.title} (${goal.id})`),
          '',
          attachmentBlocks.length > 0 ? '첨부 파일:' : '',
          ...attachmentBlocks,
          '',
          '사용자 요청:',
          input.request,
        ].filter(Boolean).join('\n');

        if (ctx.env.draftEndpoint) {
          const result = await ctx.clients.chat.post<unknown>(ctx.env.draftEndpoint, {
            userId: scope.userId,
            teamId: scope.teamId,
            projectId: scope.projectId,
            missionId: mission.id,
            prompt,
          });
          return toolResult({
            ok: true,
            summary: 'chat service를 통해 Workspace 산출물 생성을 요청했습니다.',
            data: { scope, missionId: mission.id, result },
            nextActions: ['workspace.submitMission'],
          });
        }

        return toolResult({
          ok: true,
          summary: '현재 chat HTTP draft endpoint가 설정되지 않아, agent가 사용할 Workspace 산출물 프롬프트를 반환합니다.',
          data: { scope, mission, prompt },
          nextActions: ['workspace.submitMission'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'workspace.submitMission',
    {
      title: 'Prepare mission submission',
      description: 'Checks mission submission readiness and returns the route/payload for share or output flow. It does not write directly to report storage.',
      inputSchema: {
        ...scopeSchema,
        missionId: z.string(),
        target: z.enum(['share', 'output']).optional().default('output'),
        force: z.boolean().optional(),
      },
    },
    async input => {
      try {
        const { scope, data } = await workspaceData(ctx, input);
        const mission = data.missions.find(item => item.id === input.missionId);
        if (!mission) return toolError(`미션을 찾을 수 없습니다: ${input.missionId}`);
        const summary = await ctx.clients.workspace.get<{
          missionId: string;
          goals: Array<{
            id: string;
            title: string;
            pendingAdjustmentCount: number;
            outputCount: number;
            status: string;
          }>;
        }>('/workspace/mission-summary', { missionId: input.missionId });

        const blocking = summary.goals.filter(goal => goal.pendingAdjustmentCount > 0);
        if (blocking.length > 0 && !input.force) {
          return toolResult({
            ok: false,
            summary: `조정 대기 중인 goal ${blocking.length}개가 있어 제출을 막았습니다.`,
            data: { scope, mission, blockingGoals: blocking },
            nextActions: ['workspace.getMission', 'workspace.generateOutput'],
          });
        }

        const outputCount = summary.goals.reduce((sum, goal) => sum + goal.outputCount, 0);
        return toolResult({
          ok: true,
          summary: `미션 '${mission.title}' 제출 준비가 완료되었습니다. 대상 흐름: ${input.target}`,
          data: {
            scope,
            mission,
            outputCount,
            routeHint: {
              route: input.target,
              missionId: mission.id,
              projectId: scope.projectId,
              teamId: scope.teamId,
            },
          },
          nextActions: input.target === 'output'
            ? ['dashboard.getOverview']
            : ['workspace.generateOutput'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );
}

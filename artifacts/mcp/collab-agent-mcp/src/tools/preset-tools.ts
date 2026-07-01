import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type {
  ContextEvidenceSourceDto,
  PersonalSettingsDto,
  TeamAgentSettingsDto,
} from '../clients/collab-clients.js';
import type { RuntimeContext } from '../context/runtime-context.js';
import { summarizeError, toolError, toolResult } from './tool-result.js';

const scopeSchema = {
  userId: z.string().optional(),
  teamId: z.string().optional(),
  projectId: z.string().optional(),
};

const contextEvidenceSourceSchema = z.object({
  kind: z.enum([
    'workspace_setting',
    'workspace_file',
    'workspace_directory',
    'attached_file',
    'runtime_inspection',
    'runtime_manifest',
    'trace_event',
    'quality_profile',
    'metric_report',
    'routing_knowledge',
    'coordination_response',
  ]),
  label: z.string(),
  path: z.string().optional(),
  sourceRef: z.string().optional(),
  collection: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  policyStatus: z.enum(['allowed', 'needs_approval', 'blocked']).optional(),
  budgetStatus: z.enum(['within_budget', 'compact_required', 'over_budget']).optional(),
});

const contextEvidenceMapSchema = z.record(z.string(), z.array(contextEvidenceSourceSchema));

function agentSettingsPath(teamId: string): string {
  return `/team/agent-settings?teamId=${encodeURIComponent(teamId)}`;
}

export function registerPresetTools(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'preset.get',
    {
      title: 'Get Collab preset state',
      description: 'Returns personal settings, workspace context, plugin slot map, and storage status used by Collab UI.',
      inputSchema: {
        ...scopeSchema,
        serviceId: z.string().optional().default('workspace.rsc'),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const [workspaceContext, pluginSettings, teamStorage, workspaceStorage] = await Promise.all([
          ctx.getWorkspaceContext(input),
          ctx.clients.team.get<unknown>('/team/plugin-settings', {
            userId: scope.userId,
            serviceId: input.serviceId,
          }).catch(error => ({ error: summarizeError(error) })),
          ctx.clients.team.get<unknown>('/admin/storage').catch(error => ({ error: summarizeError(error) })),
          ctx.clients.workspace.get<unknown>('/admin/storage').catch(error => ({ error: summarizeError(error) })),
        ]);

        return toolResult({
          ok: true,
          summary: 'Collab preset 상태를 조회했습니다.',
          data: { scope, workspaceContext, pluginSettings, teamStorage, workspaceStorage },
          nextActions: ['preset.updatePersonalSettings', 'document.list', 'dashboard.getOverview'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'preset.getContextEvidenceSettings',
    {
      title: 'Get context evidence settings',
      description: 'Reads the team contextEvidence resolver map used by Chat Gateway to project Context Evidence candidates.',
      inputSchema: {
        ...scopeSchema,
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const settings = await ctx.clients.team.get<TeamAgentSettingsDto>(
          '/team/agent-settings',
          { teamId: scope.teamId },
        );
        const contextEvidence = settings.contextEvidence ?? {};
        return toolResult({
          ok: true,
          summary: `contextEvidence 설정 ${Object.keys(contextEvidence).length}개 kind를 조회했습니다.`,
          data: {
            scope,
            contextEvidence,
            sourceCount: Object.values(contextEvidence).reduce((sum, sources) => sum + sources.length, 0),
          },
          nextActions: ['preset.updateContextEvidenceSettings', 'chat.inspectRuntime'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'preset.updateContextEvidenceSettings',
    {
      title: 'Update context evidence settings',
      description: 'Updates the team contextEvidence resolver map. Use this to add plan/front/test/runtime evidence sources before running Chat prompts.',
      inputSchema: {
        ...scopeSchema,
        requirementKind: z.string().optional(),
        sources: z.array(contextEvidenceSourceSchema).optional(),
        contextEvidence: contextEvidenceMapSchema.optional(),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const current = await ctx.clients.team.get<TeamAgentSettingsDto>(
          '/team/agent-settings',
          { teamId: scope.teamId },
        );
        let contextEvidence: Record<string, readonly ContextEvidenceSourceDto[]>;
        if (input.contextEvidence) {
          contextEvidence = input.contextEvidence;
        } else {
          if (!input.requirementKind || !input.sources) {
            throw new Error('Pass either contextEvidence or both requirementKind and sources.');
          }
          contextEvidence = {
            ...(current.contextEvidence ?? {}),
            [input.requirementKind]: input.sources,
          };
        }
        const updated = await ctx.clients.team.patch<TeamAgentSettingsDto>(
          agentSettingsPath(scope.teamId),
          { contextEvidence },
        );
        return toolResult({
          ok: true,
          summary: `contextEvidence 설정을 갱신했습니다. kind=${Object.keys(updated.contextEvidence ?? {}).length}`,
          data: {
            scope,
            before: current.contextEvidence ?? {},
            after: updated.contextEvidence ?? {},
          },
          nextActions: ['preset.getContextEvidenceSettings', 'chat.inspectRuntime', 'chat.prompt'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'preset.updatePersonalSettings',
    {
      title: 'Update personal settings',
      description: 'Updates active team/project and assigned work areas through the team service.',
      inputSchema: {
        userId: z.string().optional(),
        activeTeamId: z.string().optional(),
        activeProjectId: z.string().optional(),
        assignedWorkAreaIds: z.array(z.string()).optional(),
        role: z.string().optional(),
        slotPluginMap: z.record(z.string(), z.array(z.string())).optional(),
      },
    },
    async input => {
      try {
        const userId = input.userId || ctx.env.userId;
        if (!userId) throw new Error('userId is required. Pass userId or set COLLAB_USER_ID.');
        const current = await ctx.clients.team.get<PersonalSettingsDto>(
          '/team/personal-settings',
          { userId },
        );
        const payload = {
          userId,
          activeTeamId: input.activeTeamId ?? current.activeTeamId,
          activeProjectId: input.activeProjectId ?? current.activeProjectId,
          assignedWorkAreaIds: input.assignedWorkAreaIds ?? current.assignedWorkAreaIds,
          role: input.role ?? current.role,
          slotPluginMap: input.slotPluginMap ?? current.slotPluginMap,
        };

        const updated = await ctx.clients.team.patch<PersonalSettingsDto>(
          '/team/personal-settings',
          payload,
        );

        return toolResult({
          ok: true,
          summary: '개인 환경 설정을 업데이트했습니다.',
          data: { before: current, after: updated },
          nextActions: ['workspace.getCurrentContext', 'dashboard.getOverview'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );
}

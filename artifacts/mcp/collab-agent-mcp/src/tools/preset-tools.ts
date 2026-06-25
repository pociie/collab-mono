import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { PersonalSettingsDto } from '../clients/collab-clients.js';
import type { RuntimeContext } from '../context/runtime-context.js';
import { summarizeError, toolError, toolResult } from './tool-result.js';

const scopeSchema = {
  userId: z.string().optional(),
  teamId: z.string().optional(),
  projectId: z.string().optional(),
};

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
        dryRun: z.boolean().optional(),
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

        if (input.dryRun) {
          return toolResult({
            ok: true,
            summary: 'dryRun: 개인 환경 설정 업데이트 요청이 유효합니다.',
            data: { current, payload },
            nextActions: ['preset.updatePersonalSettings'],
          });
        }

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

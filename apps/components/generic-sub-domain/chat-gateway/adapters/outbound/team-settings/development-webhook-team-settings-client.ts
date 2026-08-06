import { randomUUID } from 'node:crypto';
import {
  createDevelopmentWebhookHttpClient,
  type DevelopmentWebhookHttpClient,
} from '@collab/app-infra/development-webhook';
import type { TeamModelSettingsReader } from '../../../application/ports/outbound/model-settings/team-model-settings.js';
import {
  projectTeamModelSettings,
  type PersonalAgentSettingsPayload,
  type TeamAgentSettingsPayload,
} from './team-settings-client.js';

interface TeamSettingsWebhookResult {
  agentSettings: TeamAgentSettingsPayload;
  personalSettings: PersonalAgentSettingsPayload;
}

export function createDevelopmentWebhookTeamModelSettingsReader(input: {
  client: DevelopmentWebhookHttpClient;
  createRequestId?: () => string;
}): TeamModelSettingsReader {
  const createRequestId = input.createRequestId ?? randomUUID;
  return {
    async read(teamId: string, userId: string) {
      const requestId = createRequestId();
      const result = await input.client.invoke<TeamSettingsWebhookResult>({
        correlationId: requestId,
        idempotencyKey: `team-settings:${requestId}`,
        target: { service: 'admin', operation: 'team-settings.read' },
        trace: { requestId },
        payload: {
          teamId: requireScopeId(teamId, 'teamId'),
          userId: requireScopeId(userId, 'userId'),
        },
      });
      return projectTeamModelSettings(result.agentSettings, result.personalSettings);
    },
  };
}

export function createConfiguredTeamModelSettingsReader(
  env: NodeJS.ProcessEnv = process.env,
): TeamModelSettingsReader {
  const transport = env['COLLAB_TEAM_SETTINGS_TRANSPORT'] ?? 'http';
  if (transport === 'http') {
    return {
      async read(teamId, userId) {
        const { fetchTeamModelSettings } = await import('./team-settings-client.js');
        return fetchTeamModelSettings(teamId, userId);
      },
    };
  }
  if (transport !== 'development-webhook') {
    throw new Error(`Unsupported Team settings transport: ${transport}`);
  }
  const endpoint = env['COLLAB_DEV_TEAM_SETTINGS_WEBHOOK_URL'];
  const secret = env['COLLAB_DEV_SERVICE_WEBHOOK_SECRET'];
  if (!endpoint || !secret) {
    throw new Error(
      'Development Team settings webhook requires an explicit loopback URL and session secret.',
    );
  }
  return createDevelopmentWebhookTeamModelSettingsReader({
    client: createDevelopmentWebhookHttpClient({
      endpoint,
      secret,
      source: {
        service: 'chat-gateway',
        instance: env['COLLAB_SERVICE_INSTANCE_ID'] ?? `local-${process.pid}`,
      },
      env,
      timeoutMs: 5_000,
      maxAttempts: 2,
    }),
  });
}

function requireScopeId(value: string, label: string): string {
  const normalized = value.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(normalized)) {
    throw new Error(`Development Team settings ${label} is invalid.`);
  }
  return normalized;
}

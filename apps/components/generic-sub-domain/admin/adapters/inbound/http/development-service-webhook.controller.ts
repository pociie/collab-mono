import 'reflect-metadata';
import { Body, Controller, Headers, HttpCode, HttpException, Inject, Post } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  createDevelopmentWebhookReceiver,
  DEVELOPMENT_WEBHOOK_SIGNATURE_HEADER,
  receiveDevelopmentWebhookHttpRequest,
  type DevelopmentServiceWebhookV1,
  type DevelopmentWebhookReceiver,
} from '@collab/app-infra/development-webhook';
import type { TeamAgentSettingsDto } from '@collab/app-admin';
import type { PersonalAgentSettingsDto } from '../../outbound/personal-settings/personal-settings.service.js';
import { ReadTeamAgentSettingsQuery } from '../cqrs/team-agent-settings/index.js';
import { ReadPersonalAgentSettingsQuery } from '../cqrs/personal-workspace-settings/index.js';

export interface DevelopmentTeamSettingsWebhookResult {
  agentSettings: TeamAgentSettingsDto;
  personalSettings: PersonalAgentSettingsDto;
}

@Controller('development')
export class DevelopmentServiceWebhookController {
  private readonly receiver: DevelopmentWebhookReceiver<DevelopmentTeamSettingsWebhookResult>;

  constructor(@Inject(QueryBus) queryBus: QueryBus) {
    this.receiver = createAdminDevelopmentWebhookReceiver({ queryBus });
  }

  @Post('service-webhook')
  @HttpCode(200)
  async receive(
    @Body() body: unknown,
    @Headers(DEVELOPMENT_WEBHOOK_SIGNATURE_HEADER) signature?: string,
  ) {
    const response = await receiveDevelopmentWebhookHttpRequest({
      body,
      signature,
      receiver: this.receiver,
    });
    if (response.statusCode !== 200) {
      throw new HttpException(response.body, response.statusCode);
    }
    return response.body;
  }
}

export function createAdminDevelopmentWebhookReceiver(input: {
  queryBus: { execute(query: unknown): Promise<unknown> };
  env?: NodeJS.ProcessEnv;
  secret?: string;
}): DevelopmentWebhookReceiver<DevelopmentTeamSettingsWebhookResult> {
  const env = input.env ?? process.env;
  const secret = input.secret ?? env['COLLAB_DEV_SERVICE_WEBHOOK_SECRET'];
  if (!secret) throw new Error('Development service webhook session secret is required.');
  return createDevelopmentWebhookReceiver({
    secret,
    env,
    acceptSource: source => source.service === 'chat-gateway' && Boolean(source.instance),
    acceptTarget: target => target.service === 'admin' && target.operation === 'team-settings.read',
    async handle(envelope) {
      const request = parseTeamSettingsRequest(envelope);
      const [agentSettings, personalSettings] = await Promise.all([
        input.queryBus.execute(new ReadTeamAgentSettingsQuery(request.teamId)),
        input.queryBus.execute(new ReadPersonalAgentSettingsQuery(request.userId)),
      ]);
      return {
        agentSettings: agentSettings as TeamAgentSettingsDto,
        personalSettings: personalSettings as PersonalAgentSettingsDto,
      };
    },
  });
}

function parseTeamSettingsRequest(envelope: DevelopmentServiceWebhookV1) {
  if (!envelope.payload || typeof envelope.payload !== 'object') {
    throw new Error('development webhook rejected: payload-invalid');
  }
  const payload = envelope.payload as Record<string, unknown>;
  const keys = Object.keys(payload);
  if (keys.some(key => key !== 'teamId' && key !== 'userId')) {
    throw new Error('development webhook rejected: payload-invalid');
  }
  return {
    teamId: requireScopeId(payload['teamId'], 'teamId'),
    userId: requireScopeId(payload['userId'], 'userId'),
  };
}

function requireScopeId(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(value.trim())) {
    throw new Error(`development webhook rejected: ${label}-invalid`);
  }
  return value.trim();
}

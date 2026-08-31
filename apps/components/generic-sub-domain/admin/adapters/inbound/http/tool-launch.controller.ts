import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import type {
  DesignEditorImageLaunchPolicy,
  DesignEditorTextLaunchPolicy,
  IssueToolLaunchSessionCommand,
  ToolLaunchProvisioningGrant,
} from '@collab/app-tool-runtime';
import { PersonalSettingsService } from '../../outbound/personal-settings/personal-settings.service.js';
import type { DesignEditorToolLaunch } from '../../../application/use-cases/tool-launch/design-editor-tool-launch.js';
import type { DesignEditorToolLaunchLease } from '../../../application/ports/outbound/tool-launch-lease-repository.js';
import { DESIGN_EDITOR_TOOL_LAUNCH } from '../../../composition/tool-launch/tool-launch.providers.js';
import { DesignEditorSessionRevoker } from '../../outbound/tool-launch/design-editor-session-revoker.js';
import { modelConnectionRef } from '../../../domain/model-connection/model-connection.js';
import { verifyProductionToolRedemption } from './tool-redemption-auth.js';
import { requireBrowserAuthority, resolveAuthorityOrThrow } from './security/authorization-http.js';
import type { SecurityHttpRequest } from './security/http-types.js';
import { RequestAuthorityHttpResolver } from './security/request-authority-http-resolver.js';

interface LaunchRequest extends Omit<SecurityHttpRequest, 'headers'> {
  headers: SecurityHttpRequest['headers'] & {
    origin?: string;
    host?: string;
    'x-forwarded-host'?: string;
    'x-forwarded-proto'?: string;
    'x-collab-tool-redemption-timestamp'?: string;
    'x-collab-tool-redemption-signature'?: string;
  };
  socket?: { remoteAddress?: string };
}

interface HeaderResponse {
  setHeader(name: string, value: string): void;
}

type IssueLaunchBody = {
  toolId?: string;
  surfaceId?: string;
  scope?: { appId?: string; runId?: string };
  settingsRevision?: string;
  textPolicy?: DesignEditorTextLaunchPolicy;
  imagePolicy?: DesignEditorImageLaunchPolicy;
  idempotencyKey?: string;
};

@Controller('team')
export class ToolLaunchController {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
    @Inject(DESIGN_EDITOR_TOOL_LAUNCH)
    private readonly launch: DesignEditorToolLaunch,
    @Inject(DesignEditorSessionRevoker)
    private readonly sessionRevoker: DesignEditorSessionRevoker,
    @Inject(RequestAuthorityHttpResolver)
    private readonly authorities: RequestAuthorityHttpResolver,
  ) {}

  @Put('model-credentials/openai')
  async storeOpenAiCredential(
    @Req() request: LaunchRequest,
    @Body() body: { apiKey?: string; selectedModel?: string; criticModel?: string },
  ) {
    const userId = await requireAuthenticatedUser(this.authorities, request);
    if (!body.apiKey?.trim() || !body.selectedModel?.trim()) {
      throw new HttpException('apiKey and selectedModel are required', HttpStatus.BAD_REQUEST);
    }
    const connectionRef = modelConnectionRef(userId, 'openai', 'apiKey');
    const previous = this.personalSettings.resolveModelCredential(userId, connectionRef);
    try {
      const prepared = await this.personalSettings.prepareOpenAiCredential({
        userId,
        apiKey: body.apiKey,
        selectedModel: body.selectedModel,
        ...(body.criticModel?.trim() ? { additionalModels: [body.criticModel] } : {}),
      });
      if (previous) {
        await Promise.all([
          this.sessionRevoker.revokeCredential(previous.revision),
          this.launch.revokeCredential(previous.revision),
        ]);
      }
      return await this.personalSettings.commitPreparedOpenAiCredential(prepared);
    } catch (error) {
      throw new HttpException(safeCredentialError(error), HttpStatus.BAD_REQUEST);
    }
  }

  @Delete('model-credentials/openai')
  async revokeOpenAiCredential(
    @Req() request: LaunchRequest,
    @Body() body: { connectionRef?: string },
  ) {
    const userId = await requireAuthenticatedUser(this.authorities, request);
    if (!body.connectionRef?.trim()) {
      throw new HttpException('connectionRef is required', HttpStatus.BAD_REQUEST);
    }
    const credential = this.personalSettings.resolveModelCredential(userId, body.connectionRef);
    if (credential) {
      await this.sessionRevoker.revokeCredential(credential.revision);
      await this.launch.revokeCredential(credential.revision);
    }
    return this.personalSettings.revokeModelCredential(userId, body.connectionRef);
  }

  @Post('tool-launch-sessions')
  @HttpCode(201)
  async issueToolLaunchSession(
    @Req() request: LaunchRequest,
    @Body() body: IssueLaunchBody,
    @Res({ passthrough: true }) response: HeaderResponse,
  ): Promise<ToolLaunchProvisioningGrant> {
    const userId = await requireAuthenticatedUser(this.authorities, request);
    if (
      body.toolId !== 'design-editor' ||
      !body.scope?.appId?.trim() ||
      !body.settingsRevision?.trim() ||
      !body.idempotencyKey?.trim()
    ) {
      throw new HttpException('Invalid Design Editor launch request', HttpStatus.BAD_REQUEST);
    }
    response.setHeader('Cache-Control', 'no-store');
    try {
      const personalSettings = await this.personalSettings.findByUser(userId);
      const command: IssueToolLaunchSessionCommand = {
        actor: {
          userId,
          origin: requestOrigin(request),
          ...(personalSettings?.activeTeamId ? { teamId: personalSettings.activeTeamId } : {}),
          ...(personalSettings?.activeProjectId
            ? { projectId: personalSettings.activeProjectId }
            : {}),
        },
        toolId: body.toolId,
        scope: {
          appId: body.scope.appId,
          ...(body.scope.runId?.trim() ? { runId: body.scope.runId } : {}),
        },
        ...(body.surfaceId ? { surfaceId: body.surfaceId } : {}),
        settingsRevision: body.settingsRevision,
        idempotencyKey: body.idempotencyKey,
      };
      if (body.textPolicy) command.textPolicy = body.textPolicy;
      if (body.imagePolicy) command.imagePolicy = body.imagePolicy;
      return await this.launch.issue(command);
    } catch (error) {
      throw new HttpException(safeLaunchError(error), HttpStatus.CONFLICT);
    }
  }

  @Post('tool-launch-sessions/redeem')
  @HttpCode(200)
  async redeemToolLaunchSession(
    @Req() request: LaunchRequest,
    @Headers('x-collab-tool-origin') toolOrigin: string | undefined,
    @Headers('x-collab-tool-redemption-timestamp') redemptionTimestamp: string | undefined,
    @Headers('x-collab-tool-redemption-signature') redemptionSignature: string | undefined,
    @Body() body: { provisioningToken?: string },
    @Res({ passthrough: true }) response: HeaderResponse,
  ): Promise<DesignEditorToolLaunchLease> {
    if (!body.provisioningToken?.trim()) {
      throw new HttpException('provisioningToken is required', HttpStatus.BAD_REQUEST);
    }
    const expectedToolOrigin = new URL(
      process.env.COLLAB_DESIGN_EDITOR_URL?.trim() || 'http://127.0.0.1:5180',
    ).origin;
    if (toolOrigin !== expectedToolOrigin) {
      throw new HttpException('Tool launch redemption is unavailable', HttpStatus.FORBIDDEN);
    }
    const profile = toolLaunchBrokerProfile();
    const authenticated =
      profile === 'development'
        ? isLoopback(request.socket?.remoteAddress)
        : profile === 'production' &&
          verifyProductionToolRedemption({
            timestamp: redemptionTimestamp,
            signature: redemptionSignature,
            toolOrigin,
            provisioningToken: body.provisioningToken,
            secret: process.env.COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET,
          });
    if (!authenticated) {
      throw new HttpException('Tool launch redemption is unavailable', HttpStatus.FORBIDDEN);
    }
    // Authentication precedes consumption so an unauthenticated caller cannot burn a bearer grant.
    const lease = await this.launch.consume(body.provisioningToken);
    if (!lease) {
      throw new HttpException('Tool launch lease is invalid or expired', HttpStatus.GONE);
    }
    response.setHeader('Cache-Control', 'no-store');
    return lease;
  }
}

async function requireAuthenticatedUser(
  authorities: RequestAuthorityHttpResolver,
  request: LaunchRequest,
): Promise<string> {
  return requireBrowserAuthority(await resolveAuthorityOrThrow(authorities, request)).principalId;
}

function requestOrigin(request: LaunchRequest): string {
  const origin = request.headers.origin?.trim();
  if (origin) return new URL(origin).origin;
  const host = request.headers['x-forwarded-host'] || request.headers.host;
  const protocol = request.headers['x-forwarded-proto'] || 'http';
  if (!host) throw new HttpException('Request origin is required', HttpStatus.BAD_REQUEST);
  return new URL(`${protocol}://${host}`).origin;
}

function toolLaunchBrokerProfile(): string {
  const profile = process.env.COLLAB_DESIGN_EDITOR_LAUNCH_BROKER_PROFILE?.trim();
  if (profile) return profile;
  return process.env.NODE_ENV === 'production' ? 'production' : 'development';
}

function isLoopback(address: string | undefined) {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function safeLaunchError(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Design Editor launch failed.';
  return message.replace(/sk-[A-Za-z0-9_-]+/gu, '[redacted]');
}

function safeCredentialError(error: unknown): string {
  const message = error instanceof Error ? error.message : 'OpenAI credential verification failed.';
  return message.replace(/sk-[A-Za-z0-9_-]+/gu, '[redacted]').slice(0, 500);
}

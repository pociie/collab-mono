import 'reflect-metadata';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Post,
  Req,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { StorageAdapterType } from '../../outbound/storage/runtime-config/storage-config.service.js';
import type { StorageEndpointStatusDto, StorageTestResultDto } from '@collab/app-admin';
import {
  ConfigureTeamStorageCommand,
  ReadTeamStorageStatusQuery,
  ReloadTeamStorageCommand,
  SwitchTeamStorageCommand,
  TestTeamStorageCommand,
} from '../cqrs/team-storage/index.js';
import { canManageStorage } from '../../../application/security-control/request-authority.js';
import type { SecurityHttpRequest } from './security/http-types.js';
import { resolveAuthorityOrThrow } from './security/authorization-http.js';
import { RequestAuthorityHttpResolver } from './security/request-authority-http-resolver.js';
import { safeHttpException } from './security/safe-http-error.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { hasExactTrustedOrigin } from './security/trusted-origin.js';

interface SetStorageBody {
  adapter: StorageAdapterType;
}

interface ConfigureStorageBody {
  adapter: StorageAdapterType;
  notionToken?: string;
  notionTeamsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

interface TestStorageBody {
  adapter: StorageAdapterType;
  notionToken?: string;
  notionTeamsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

function requireAdapter(adapter: unknown): StorageAdapterType {
  if (adapter !== 'obsidian' && adapter !== 'notion') {
    throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
  }
  return adapter;
}

@Controller('admin')
export class AdminController {
  constructor(
    @Inject(CommandBus)
    private readonly commandBus: CommandBus,
    @Inject(QueryBus)
    private readonly queryBus: QueryBus,
    @Inject(RequestAuthorityHttpResolver)
    private readonly authorities: RequestAuthorityHttpResolver,
    @Inject(SecurityHttpPolicy)
    private readonly policy: SecurityHttpPolicy,
  ) {}

  @Get('storage')
  async getStorage(@Req() request: SecurityHttpRequest): Promise<StorageEndpointStatusDto> {
    await this.requireStorageAdministrator(request, false);
    return safeStorageOperation(() =>
      this.queryBus.execute<ReadTeamStorageStatusQuery, StorageEndpointStatusDto>(
        new ReadTeamStorageStatusQuery(),
      ),
    );
  }

  @Post('storage')
  @HttpCode(200)
  async setStorage(
    @Body() body: SetStorageBody,
    @Req() request: SecurityHttpRequest,
  ): Promise<StorageEndpointStatusDto> {
    await this.requireStorageAdministrator(request, true);
    const adapter = requireAdapter(body?.adapter);
    return safeStorageOperation(() =>
      this.commandBus.execute<SwitchTeamStorageCommand, StorageEndpointStatusDto>(
        new SwitchTeamStorageCommand(adapter),
      ),
    );
  }

  @Post('storage/configure')
  @HttpCode(200)
  async configureStorage(
    @Body() body: ConfigureStorageBody,
    @Req() request: SecurityHttpRequest,
  ): Promise<StorageEndpointStatusDto> {
    await this.requireStorageAdministrator(request, true);
    requireAdapter(body?.adapter);
    return safeStorageOperation(() =>
      this.commandBus.execute<ConfigureTeamStorageCommand, StorageEndpointStatusDto>(
        new ConfigureTeamStorageCommand(body),
      ),
    );
  }

  @Post('storage/test')
  @HttpCode(200)
  async testStorage(
    @Body() body: TestStorageBody,
    @Req() request: SecurityHttpRequest,
  ): Promise<StorageTestResultDto> {
    await this.requireStorageAdministrator(request, true);
    const adapter = requireAdapter(body?.adapter);
    const { notionToken, notionTeamsDbId, obsidianApiUrl, obsidianApiKey } = body ?? {};
    return safeStorageOperation(() =>
      this.commandBus.execute<TestTeamStorageCommand, StorageTestResultDto>(
        new TestTeamStorageCommand({
          adapter,
          notionToken,
          notionTeamsDbId,
          obsidianApiUrl,
          obsidianApiKey,
        }),
      ),
    );
  }

  @Post('storage/reload')
  @HttpCode(200)
  async reloadStorage(@Req() request: SecurityHttpRequest): Promise<StorageEndpointStatusDto> {
    await this.requireStorageAdministrator(request, true);
    return safeStorageOperation(() =>
      this.commandBus.execute<ReloadTeamStorageCommand, StorageEndpointStatusDto>(
        new ReloadTeamStorageCommand(),
      ),
    );
  }

  private async requireStorageAdministrator(
    request: SecurityHttpRequest,
    mutation: boolean,
  ): Promise<void> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    const directDashboardAccess =
      this.policy.directDashboardStorageAccess &&
      (authority.kind === 'public' || authority.kind === 'browser');
    if (
      mutation &&
      (authority.kind === 'browser' || directDashboardAccess) &&
      !hasExactTrustedOrigin(request, this.policy.trustedOrigins)
    ) {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
    if (directDashboardAccess) return;
    if (authority.kind === 'public' || authority.kind === 'setup') {
      throw safeHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
    }
    if (authority.kind === 'service') {
      if (!mutation && authority.capabilities.includes('storage:diagnostics')) return;
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
    if (!canManageStorage(authority)) {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
  }
}

async function safeStorageOperation<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof HttpException && error.getStatus() === HttpStatus.BAD_REQUEST) {
      throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
    }
    throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'internal.unavailable', true);
  }
}

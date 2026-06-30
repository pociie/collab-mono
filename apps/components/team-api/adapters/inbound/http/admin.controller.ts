import 'reflect-metadata';
import {
  Body, Controller, Get, HttpCode, HttpException, HttpStatus, Post,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { StorageAdapterType } from '../../outbound/storage/runtime-config/storage-config.service.js';
import type { StorageEndpointStatusDto, StorageTestResultDto } from '@collab/app-team-api';
import {
  ConfigureTeamStorageCommand,
  ReadTeamBootstrapQuery,
  ReadTeamStorageStatusQuery,
  ReloadTeamStorageCommand,
  SwitchTeamStorageCommand,
  TestTeamStorageCommand,
} from '../cqrs/team-storage/index.js';

interface SetStorageBody {
  adapter: StorageAdapterType;
}

interface ConfigureStorageBody {
  adapter:               StorageAdapterType;
  notionToken?:          string;
  notionTeamsDbId?:      string;
  obsidianApiUrl?:       string;
  obsidianApiKey?:       string;
}

interface TestStorageBody {
  adapter:               StorageAdapterType;
  notionToken?:          string;
  notionTeamsDbId?:      string;
  obsidianApiUrl?:       string;
  obsidianApiKey?:       string;
}

function requireAdapter(adapter: unknown): StorageAdapterType {
  if (adapter !== 'obsidian' && adapter !== 'notion') {
    throw new HttpException(
      'adapter must be one of: obsidian, notion',
      HttpStatus.BAD_REQUEST,
    );
  }
  return adapter;
}

@Controller('admin')
export class AdminController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('storage')
  getStorage(): Promise<StorageEndpointStatusDto> {
    return this.queryBus.execute<ReadTeamStorageStatusQuery, StorageEndpointStatusDto>(
      new ReadTeamStorageStatusQuery(),
    );
  }

  @Post('storage')
  @HttpCode(200)
  async setStorage(
    @Body() body: SetStorageBody,
  ): Promise<StorageEndpointStatusDto> {
    const adapter = requireAdapter(body?.adapter);
    return this.commandBus.execute<SwitchTeamStorageCommand, StorageEndpointStatusDto>(
      new SwitchTeamStorageCommand(adapter),
    );
  }

  @Post('storage/configure')
  @HttpCode(200)
  async configureStorage(
    @Body() body: ConfigureStorageBody,
  ): Promise<StorageEndpointStatusDto> {
    requireAdapter(body?.adapter);
    return this.commandBus.execute<ConfigureTeamStorageCommand, StorageEndpointStatusDto>(
      new ConfigureTeamStorageCommand(body),
    );
  }

  @Post('storage/test')
  @HttpCode(200)
  async testStorage(
    @Body() body: TestStorageBody,
  ): Promise<StorageTestResultDto> {
    const adapter = requireAdapter(body?.adapter);
    const { notionToken, notionTeamsDbId, obsidianApiUrl, obsidianApiKey } = body ?? {};
    return this.commandBus.execute<TestTeamStorageCommand, StorageTestResultDto>(
      new TestTeamStorageCommand({ adapter, notionToken, notionTeamsDbId, obsidianApiUrl, obsidianApiKey }),
    );
  }

  @Post('storage/reload')
  @HttpCode(200)
  async reloadStorage(): Promise<StorageEndpointStatusDto> {
    return this.commandBus.execute<ReloadTeamStorageCommand, StorageEndpointStatusDto>(
      new ReloadTeamStorageCommand(),
    );
  }

  @Get('bootstrap')
  getBootstrap() {
    return this.queryBus.execute(new ReadTeamBootstrapQuery());
  }
}

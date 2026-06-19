import 'reflect-metadata';
import {
  Controller, Get, Post, Body, HttpCode, HttpException, HttpStatus,
} from '@nestjs/common';
import {
  StorageConfigService,
  type StorageAdapterType,
  type StorageStatus,
} from './store/storage-config.service.js';
import { TeamReadRepository } from './store/team-read.repository.js';

interface SetStorageBody {
  adapter: StorageAdapterType;
}

interface ConfigureStorageBody {
  adapter:               StorageAdapterType;
  notionToken?:          string;
  notionTeamsDbId?:      string;
  notionDocumentsDbId?:  string;
  obsidianApiUrl?:       string;
  obsidianApiKey?:       string;
}

interface TestStorageBody {
  adapter:               StorageAdapterType;
  notionToken?:          string;
  notionTeamsDbId?:      string;
  notionDocumentsDbId?:  string;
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
    private readonly config: StorageConfigService,
    private readonly repository: TeamReadRepository,
  ) {}

  @Get('storage')
  getStorage(): StorageStatus {
    return this.repository.status;
  }

  @Post('storage')
  @HttpCode(200)
  async setStorage(
    @Body() body: SetStorageBody,
  ): Promise<{ ok: boolean; adapter: StorageAdapterType }> {
    const adapter = requireAdapter(body?.adapter);
    await this.repository.setAdapter(adapter);
    return { ok: true, adapter };
  }

  @Post('storage/configure')
  @HttpCode(200)
  async configureStorage(
    @Body() body: ConfigureStorageBody,
  ): Promise<StorageStatus> {
    requireAdapter(body?.adapter);
    const { adapter, ...creds } = body;
    await this.config.configure(creds);
    await this.repository.reload();
    return this.repository.status;
  }

  @Post('storage/test')
  @HttpCode(200)
  async testStorage(
    @Body() body: TestStorageBody,
  ): Promise<{ ok: boolean; teamCount?: number; error?: string }> {
    const adapter = requireAdapter(body?.adapter);
    const { notionToken, notionTeamsDbId, notionDocumentsDbId, obsidianApiUrl, obsidianApiKey } = body ?? {};
    return this.repository.testAdapter(adapter, { notionToken, notionTeamsDbId, notionDocumentsDbId, obsidianApiUrl, obsidianApiKey });
  }

  @Post('storage/reload')
  @HttpCode(200)
  async reloadStorage(): Promise<StorageStatus> {
    await this.repository.reload();
    return this.repository.status;
  }

  @Get('bootstrap')
  getBootstrap() {
    return this.repository.bootstrap ?? { ok: false, diagnostics: [{ code: 'bootstrap.missing_active_team_id' }] };
  }
}

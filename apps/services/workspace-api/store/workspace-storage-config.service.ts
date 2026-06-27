import { Injectable } from '@nestjs/common';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { WorkspaceStorageAdapter } from '@collab/feature-workspace-model/server';

interface PersistedConfig {
  adapter?:             WorkspaceStorageAdapter;
  notionToken?:         string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?:      string;
  obsidianApiKey?:      string;
}

const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ??
  join(dirname(fileURLToPath(import.meta.url)), '../../../../../');

const CONFIG_PATH = join(COLLAB_ROOT, '.collab-storage.json');

@Injectable()
export class WorkspaceStorageConfigService {
  private currentAdapter:        WorkspaceStorageAdapter;
  private _notionToken?:         string;
  private _notionDocumentsDbId?: string;
  private _obsidianApiUrl?:      string;
  private _obsidianApiKey?:      string;

  constructor() {
    const env = process.env['STORAGE_ADAPTER'];
    this.currentAdapter = env === 'notion' ? 'notion' : 'obsidian';
    this._loadSync();
  }

  private _loadSync(): void {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('node:fs');
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8') as string;
      const cfg = JSON.parse(raw) as PersistedConfig;

      if (!process.env['STORAGE_ADAPTER']         && cfg.adapter)             this.currentAdapter      = cfg.adapter;
      if (!process.env['NOTION_API_KEY']          && cfg.notionToken)         this._notionToken         = cfg.notionToken;
      if (!process.env['NOTION_DOCUMENTS_DB_ID']  && cfg.notionDocumentsDbId) this._notionDocumentsDbId = cfg.notionDocumentsDbId;
      if (!process.env['OBSIDIAN_API_URL']        && cfg.obsidianApiUrl)      this._obsidianApiUrl      = cfg.obsidianApiUrl;
      if (!process.env['OBSIDIAN_API_KEY']        && cfg.obsidianApiKey)      this._obsidianApiKey      = cfg.obsidianApiKey;
    } catch {
      // 파일 없음 또는 파싱 오류 — 정상 초기 상태
    }
  }

  private async _persist(): Promise<void> {
    try {
      // Merge with existing file so team-service-owned fields (e.g. notionTeamsDbId) are preserved
      let existing: Record<string, unknown> = {};
      try {
        const raw = await readFile(CONFIG_PATH, 'utf-8');
        existing = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        // file absent or unreadable — start fresh
      }
      const merged = {
        ...existing,
        adapter:             this.currentAdapter,
        notionToken:         this._notionToken,
        notionDocumentsDbId: this._notionDocumentsDbId,
        obsidianApiUrl:      this._obsidianApiUrl,
        obsidianApiKey:      this._obsidianApiKey,
      };
      await mkdir(dirname(CONFIG_PATH), { recursive: true });
      await writeFile(CONFIG_PATH, JSON.stringify(merged, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[WorkspaceStorageConfigService] 설정 저장 실패:', err);
    }
  }

  get adapter(): WorkspaceStorageAdapter { return this.currentAdapter; }

  async setAdapter(adapter: WorkspaceStorageAdapter): Promise<void> {
    this.currentAdapter = adapter;
    await this._persist();
  }

  get notionToken(): string {
    return this._notionToken ?? process.env['NOTION_API_KEY'] ?? '';
  }

  get notionDocumentsDbId(): string {
    return (
      this._notionDocumentsDbId ??
      process.env['NOTION_DOCUMENTS_DB_ID'] ??
      process.env['NOTION_WORKSPACE_DB_ID'] ??
      ''
    );
  }

  get obsidianApiUrl(): string {
    return this._obsidianApiUrl ?? process.env['OBSIDIAN_API_URL'] ?? 'https://127.0.0.1:27124';
  }

  get obsidianApiKey(): string {
    return this._obsidianApiKey ?? process.env['OBSIDIAN_API_KEY'] ?? '';
  }

  get defaultTeamId(): string {
    return process.env['ACTIVE_TEAM_ID'] ?? 'product';
  }

  async configure(dto: {
    notionToken?:         string;
    notionDocumentsDbId?: string;
    obsidianApiUrl?:      string;
    obsidianApiKey?:      string;
  }): Promise<void> {
    if (dto.notionToken         !== undefined) this._notionToken         = dto.notionToken;
    if (dto.notionDocumentsDbId !== undefined) this._notionDocumentsDbId = dto.notionDocumentsDbId;
    if (dto.obsidianApiUrl      !== undefined) this._obsidianApiUrl      = dto.obsidianApiUrl;
    if (dto.obsidianApiKey      !== undefined) this._obsidianApiKey      = dto.obsidianApiKey;
    await this._persist();
  }

  get refreshMs(): number {
    const configured = Number(process.env['STORAGE_REFRESH_MS']);
    if (Number.isFinite(configured) && configured >= 0) return configured;
    return this.currentAdapter === 'notion' ? 30_000 : 2_000;
  }

  get available(): WorkspaceStorageAdapter[] {
    return ['obsidian', 'notion'];
  }

  get notionConfigured(): boolean {
    return !!(this.notionToken && this.notionDocumentsDbId);
  }

  get obsidianConfigured(): boolean {
    return !!(this.obsidianApiUrl && this.obsidianApiKey);
  }
}

import { Injectable } from '@nestjs/common';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type StorageAdapterType = 'obsidian' | 'notion';

export interface StorageStatus {
  current:            StorageAdapterType;
  available:          StorageAdapterType[];
  obsidianApiUrl?:    string;
  obsidianConfigured: boolean;
  notionConfigured:   boolean;
  revision?:          string;
  lastSyncedAt?:      string;
  teamCount?:         number;
  refreshMs?:         number;
  error?:             string;
}

interface PersistedConfig {
  adapter?:              StorageAdapterType;
  notionToken?:          string;
  notionTeamsDbId?:      string;
  notionDocumentsDbId?:  string;
  obsidianApiUrl?:       string;
  obsidianApiKey?:       string;
}

// 프로젝트 루트 기준 경로 — COLLAB_ROOT 환경변수 또는 dist 기준 상대 경로
const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ??
  join(dirname(fileURLToPath(import.meta.url)), '../../../../../');

const CONFIG_PATH = join(COLLAB_ROOT, '.collab-storage.json');

@Injectable()
export class StorageConfigService {
  private _adapter:               StorageAdapterType;
  private _notionToken?:          string;
  private _notionTeamsDbId?:      string;
  private _notionDocumentsDbId?:  string;
  private _obsidianApiUrl?:       string;
  private _obsidianApiKey?:       string;

  constructor() {
    const env = process.env['STORAGE_ADAPTER'];
    this._adapter = env === 'notion' ? 'notion' : 'obsidian';
    // 저장된 설정 파일 동기 로드 (bootstrap 단계에서 수행)
    this._loadSync();
  }

  get collabRoot(): string {
    return COLLAB_ROOT;
  }

  // ── 파일 영속화 ─────────────────────────────────────────────────────────────

  /**
   * 서버 시작 시 `.collab-storage.json`에서 자격증명을 읽는다.
   * 환경변수보다 낮은 우선순위 — 이미 env로 설정된 값은 덮어쓰지 않는다.
   */
  private _loadSync(): void {
    try {
      // ESM에서는 require가 없으므로 생성자에서는 동기 readFileSync 사용
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('node:fs');
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8') as string;
      const cfg = JSON.parse(raw) as PersistedConfig;

      // env로 주입된 값이 없을 때만 파일 값으로 초기화
      if (!process.env['STORAGE_ADAPTER'] && cfg.adapter) this._adapter = cfg.adapter;
      if (!process.env['NOTION_API_KEY']       && cfg.notionToken)         this._notionToken          = cfg.notionToken;
      if (!process.env['NOTION_TEAMS_DB_ID']   && cfg.notionTeamsDbId)     this._notionTeamsDbId      = cfg.notionTeamsDbId;
      if (!process.env['NOTION_DOCUMENTS_DB_ID'] && cfg.notionDocumentsDbId) this._notionDocumentsDbId = cfg.notionDocumentsDbId;
      if (!process.env['OBSIDIAN_API_URL']     && cfg.obsidianApiUrl)      this._obsidianApiUrl       = cfg.obsidianApiUrl;
      if (!process.env['OBSIDIAN_API_KEY']     && cfg.obsidianApiKey)      this._obsidianApiKey       = cfg.obsidianApiKey;
    } catch {
      // 파일 없음 또는 파싱 오류 — 정상 초기 상태
    }
  }

  /** configure() 또는 adapter 변경 후 `.collab-storage.json`에 현재 상태를 기록한다. */
  private async _persist(): Promise<void> {
    try {
      // Merge with existing file so workspace-service-owned fields are preserved
      let existing: Record<string, unknown> = {};
      try {
        const raw = await readFile(CONFIG_PATH, 'utf-8');
        existing = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        // file absent or unreadable — start fresh
      }
      const merged = {
        ...existing,
        adapter:             this._adapter,
        notionToken:         this._notionToken,
        notionTeamsDbId:     this._notionTeamsDbId,
        notionDocumentsDbId: this._notionDocumentsDbId,
        obsidianApiUrl:      this._obsidianApiUrl,
        obsidianApiKey:      this._obsidianApiKey,
      };
      await mkdir(dirname(CONFIG_PATH), { recursive: true });
      await writeFile(CONFIG_PATH, JSON.stringify(merged, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[StorageConfigService] 설정 저장 실패:', err);
    }
  }

  // ── Getters / Setters ────────────────────────────────────────────────────────

  get adapter(): StorageAdapterType { return this._adapter; }

  async setAdapter(type: StorageAdapterType): Promise<void> {
    this._adapter = type;
    await this._persist();
  }

  get notionToken(): string {
    return this._notionToken ?? process.env['NOTION_API_KEY'] ?? '';
  }

  get notionTeamsDbId(): string {
    return this._notionTeamsDbId ?? process.env['NOTION_TEAMS_DB_ID'] ?? '';
  }

  get notionDocumentsDbId(): string {
    return this._notionDocumentsDbId ?? process.env['NOTION_DOCUMENTS_DB_ID'] ?? '';
  }

  get obsidianApiUrl(): string {
    return this._obsidianApiUrl ?? process.env['OBSIDIAN_API_URL'] ?? 'https://127.0.0.1:27124';
  }

  get obsidianApiKey(): string {
    return this._obsidianApiKey ?? process.env['OBSIDIAN_API_KEY'] ?? '';
  }

  async configure(dto: {
    notionToken?:          string;
    notionTeamsDbId?:      string;
    notionDocumentsDbId?:  string;
    obsidianApiUrl?:       string;
    obsidianApiKey?:       string;
  }): Promise<void> {
    if (dto.notionToken           !== undefined) this._notionToken          = dto.notionToken;
    if (dto.notionTeamsDbId       !== undefined) this._notionTeamsDbId      = dto.notionTeamsDbId;
    if (dto.notionDocumentsDbId   !== undefined) this._notionDocumentsDbId  = dto.notionDocumentsDbId;
    if (dto.obsidianApiUrl        !== undefined) this._obsidianApiUrl       = dto.obsidianApiUrl;
    if (dto.obsidianApiKey        !== undefined) this._obsidianApiKey       = dto.obsidianApiKey;
    await this._persist();
  }

  // ── Computed ─────────────────────────────────────────────────────────────────

  get notionConfigured(): boolean {
    return !!(this.notionToken && this.notionTeamsDbId);
  }

  get obsidianConfigured(): boolean {
    return !!(this.obsidianApiUrl && this.obsidianApiKey);
  }

  get refreshMs(): number {
    const configured = Number(process.env['STORAGE_REFRESH_MS']);
    if (Number.isFinite(configured) && configured >= 0) return configured;
    return this._adapter === 'notion' ? 30_000 : 2_000;
  }

  get status(): StorageStatus {
    return {
      current:            this._adapter,
      available:          ['obsidian', 'notion'],
      obsidianApiUrl:     this.obsidianConfigured ? this.obsidianApiUrl : undefined,
      obsidianConfigured: this.obsidianConfigured,
      notionConfigured:   this.notionConfigured,
    };
  }
}

/**
 * LocalPersonalSettingsAdapter
 *
 * CollabPersonalSettings를 현재 vault의
 * `collab/settings/personal-settings.collab.yaml`에 읽고 쓴다.
 *
 * 기존 `.collab/personal-settings.yaml`은 canonical 저장소가 없을 때만
 * 읽는 migration fallback이다. 새 쓰기는 vault 설정 파일로 향한다.
 */

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';
import type { CollabPersonalSettings, CollabPersonalSettingsFile } from '../storage/team-contracts.js';
import { ObsidianApiClient } from './obsidian-api-client.js';

const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ??
  join(dirname(fileURLToPath(import.meta.url)), '../../../../../');

const SETTINGS_PATH =
  process.env['PERSONAL_SETTINGS_PATH'] ??
  join(COLLAB_ROOT, '.collab/personal-settings.yaml');

const VAULT_SETTINGS_PATH = 'collab/settings/personal-settings.collab.yaml';

export interface LocalPersonalSettingsStorageConfig {
  readonly obsidianConfigured: boolean;
  readonly obsidianApiUrl: string;
  readonly obsidianApiKey: string;
}

export class LocalPersonalSettingsAdapter {
  private readonly legacyFilePath: string;

  constructor(
    private readonly config?: LocalPersonalSettingsStorageConfig,
    legacyFilePath = SETTINGS_PATH,
  ) {
    this.legacyFilePath = legacyFilePath;
  }

  async readAll(): Promise<CollabPersonalSettings[]> {
    const canonical = await this.readVaultSettings();
    if (canonical) return canonical;
    return this.readLegacySettings();
  }

  async writeAll(settings: CollabPersonalSettings[]): Promise<void> {
    if (this.config?.obsidianConfigured) {
      await this.writeVaultSettings(settings);
      return;
    }

    throw new Error(
      'Obsidian storage is required to write collab/settings/personal-settings.collab.yaml',
    );
  }

  private async readVaultSettings(): Promise<CollabPersonalSettings[] | null> {
    if (!this.config?.obsidianConfigured) return null;
    try {
      const client = new ObsidianApiClient(
        this.config.obsidianApiUrl,
        this.config.obsidianApiKey,
      );
      const content = await client.readFile(VAULT_SETTINGS_PATH);
      const parsed = parse(content) as CollabPersonalSettingsFile | null;
      return Array.isArray(parsed?.settings) ? parsed.settings : [];
    } catch (err: unknown) {
      console.warn(
        '[LocalPersonalSettingsAdapter] vault personal settings 읽기 실패, migration fallback 확인:',
        err,
      );
      return null;
    }
  }

  private async writeVaultSettings(settings: CollabPersonalSettings[]): Promise<void> {
    const client = new ObsidianApiClient(
      this.config!.obsidianApiUrl,
      this.config!.obsidianApiKey,
    );
    await client.writeFile(VAULT_SETTINGS_PATH, this.stringifySettings(settings));
  }

  private async readLegacySettings(): Promise<CollabPersonalSettings[]> {
    try {
      const content = await readFile(this.legacyFilePath, 'utf-8');
      const parsed = parse(content) as CollabPersonalSettingsFile | null;
      return Array.isArray(parsed?.settings) ? parsed.settings : [];
    } catch (err: unknown) {
      // ENOENT: 첫 실행 — 정상
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
      console.warn('[LocalPersonalSettingsAdapter] 읽기 실패:', err);
      return [];
    }
  }

  private stringifySettings(settings: CollabPersonalSettings[]): string {
    const file: CollabPersonalSettingsFile = {
      kind:    'collab-personal-settings',
      version: 1,
      settings,
    };
    return stringify(file);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import {
  createTeamPersonalSettingsStore,
  createTeamRuntimeProfileWriter,
  type CollabPersonalSettings,
  type TeamPersonalSettingsStore,
  type TeamRuntimeProfileWriter,
} from '@collab/feature-team-collaboration/composition';
import { StorageConfigService } from '../storage/runtime-config/storage-config.service.js';
import type { TeamStoreRecord } from '@collab/feature-team-collaboration/read-model';
import type {
  PersonalAgentOverride,
  ModelAuthEntry,
  PersonalAgentSettingsDto,
} from '@collab/app-admin';
import { LocalCliAuthService } from './local-cli-auth.service.js';
import {
  modelConnectionRef,
  normalizePersistedModelAuthUpdate,
  redactModelAuthEntries,
} from '../../../domain/model-connection/model-connection.js';
import { ModelCredentialVault, type ResolvedModelCredential } from './model-credential-vault.js';
import { OpenAiImageModelAccessProbe } from '../../../application/ports/outbound/openai-image-model-access-probe.js';
import type { OpenAiImageModelAccessAttestation } from '../../../application/ports/outbound/openai-image-model-access-probe.js';

export type { PersonalAgentSettingsDto };

export interface PersonalSettingsDto {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  slotPluginMap: Record<string, string[]>;
}

export interface UpdatePersonalSettingsInput {
  userId: string;
  activeTeamId?: string;
  activeProjectId?: string;
  assignedWorkAreaIds?: string[];
  role?: string;
  slotPluginMap?: Record<string, string[]>;
}

export interface UpdatePersonalAgentSettingsInput {
  userId: string;
  overrides?: PersonalAgentOverride[];
  modelAuth?: ModelAuthEntry[];
}

export type PreparedOpenAiCredential = Readonly<{
  userId: string;
  apiKey: string;
  selectedModel: string;
  additionalModels?: string[];
  verification: OpenAiImageModelAccessAttestation;
}>;

@Injectable()
export class PersonalSettingsService {
  private readonly adapter: TeamPersonalSettingsStore;
  private readonly runtimeProfileArtifact: TeamRuntimeProfileWriter;

  constructor(
    @Inject(StorageConfigService)
    config: StorageConfigService,
    @Inject(LocalCliAuthService)
    private readonly localCliAuth: LocalCliAuthService,
    @Inject(ModelCredentialVault)
    private readonly credentialVault: ModelCredentialVault,
    @Inject(OpenAiImageModelAccessProbe)
    private readonly openAiImageModelAccess: OpenAiImageModelAccessProbe,
  ) {
    this.adapter = createTeamPersonalSettingsStore(config);
    this.runtimeProfileArtifact = createTeamRuntimeProfileWriter(config);
  }

  async findByUser(userId: string): Promise<PersonalSettingsDto | undefined> {
    const all = await this.adapter.readAll();
    const found = all.find(s => s.userId === userId);
    if (!found) return undefined;
    return this.toDto(found);
  }

  /**
   * Updates personal settings for a user, validating Team/Project relationships
   * against the loaded team records. Auto-corrects invalid projectId to the
   * first active project in the selected team (per plan section 4).
   */
  async update(
    input: UpdatePersonalSettingsInput,
    teams: TeamStoreRecord[],
  ): Promise<PersonalSettingsDto> {
    const all = await this.adapter.readAll();
    const idx = all.findIndex(s => s.userId === input.userId);
    const existing: CollabPersonalSettings =
      idx >= 0
        ? all[idx]!
        : {
            userId: input.userId,
            activeTeamId: '',
            activeProjectId: '',
            assignedWorkAreaIds: [],
            role: undefined,
          };

    const resolvedTeamId = input.activeTeamId ?? existing.activeTeamId;
    const team = teams.find(t => t.id === resolvedTeamId);

    let resolvedProjectId = input.activeProjectId ?? existing.activeProjectId;
    let resolvedWorkAreaIds = input.assignedWorkAreaIds ?? existing.assignedWorkAreaIds;

    if (team) {
      const validProject = team.projects.find(p => p.id === resolvedProjectId);
      if (!validProject && team.projects.length > 0) {
        resolvedProjectId = team.projects[0]!.id;
      }
    }

    resolvedWorkAreaIds = [...new Set(resolvedWorkAreaIds)];

    const updated: CollabPersonalSettings = {
      userId: input.userId,
      activeTeamId: resolvedTeamId,
      activeProjectId: resolvedProjectId,
      assignedWorkAreaIds: resolvedWorkAreaIds,
      role: input.role ?? existing.role,
      slotPluginMap: input.slotPluginMap ?? existing.slotPluginMap,
    };

    if (idx >= 0) {
      all[idx] = updated;
    } else {
      all.push(updated);
    }

    await this.adapter.writeAll(all);
    await this.runtimeProfileArtifact.writeUserProfile(updated);
    return this.toDto(updated);
  }

  async findAgentSettingsByUser(userId: string): Promise<PersonalAgentSettingsDto | undefined> {
    const all = await this.adapter.readAll();
    const foundIndex = all.findIndex(s => s.userId === userId);
    const found = all[foundIndex];
    if (!found) return undefined;
    const legacyEntries = found.modelAuth ?? [];
    const capturedLegacyCredential = this.captureLegacyCredentials(found.userId, legacyEntries);
    const persistedModelAuth = capturedLegacyCredential
      ? stripCredentialValues(legacyEntries)
      : legacyEntries;
    if (capturedLegacyCredential) {
      const migrated = { ...found, modelAuth: persistedModelAuth };
      all[foundIndex] = migrated;
      await this.adapter.writeAll(all);
      await this.runtimeProfileArtifact.writeUserProfile(migrated);
    }
    const modelAuth = await this.publicModelAuth(found.userId, persistedModelAuth);
    return {
      userId: found.userId,
      overrides: found.workflowOverrides ?? [],
      modelAuth,
    };
  }

  async updateAgentSettings(
    input: UpdatePersonalAgentSettingsInput,
  ): Promise<PersonalAgentSettingsDto> {
    const all = await this.adapter.readAll();
    const idx = all.findIndex(s => s.userId === input.userId);
    const existing: CollabPersonalSettings =
      idx >= 0
        ? all[idx]!
        : { userId: input.userId, activeTeamId: '', activeProjectId: '', assignedWorkAreaIds: [] };

    this.captureLegacyCredentials(input.userId, existing.modelAuth ?? []);
    const modelAuth = input.modelAuth
      ? normalizePersistedModelAuthUpdate({
          userId: input.userId,
          existing: stripCredentialValues(existing.modelAuth ?? []),
          incoming: stripCredentialValues(input.modelAuth),
        })
      : stripCredentialValues(existing.modelAuth ?? []);
    const updated: CollabPersonalSettings = {
      ...existing,
      workflowOverrides: input.overrides ?? existing.workflowOverrides,
      modelAuth,
    };

    if (idx >= 0) {
      all[idx] = updated;
    } else {
      all.push(updated);
    }

    await this.adapter.writeAll(all);
    await this.runtimeProfileArtifact.writeUserProfile(updated);
    return {
      userId: updated.userId,
      overrides: updated.workflowOverrides ?? [],
      modelAuth: await this.publicModelAuth(updated.userId, updated.modelAuth ?? []),
    };
  }

  async defaultAgentSettingsForUser(userId: string): Promise<PersonalAgentSettingsDto> {
    return {
      userId,
      overrides: [],
      modelAuth: await this.publicModelAuth(userId, []),
    };
  }

  async storeOpenAiCredential(input: {
    userId: string;
    apiKey: string;
    selectedModel: string;
    additionalModels?: string[];
  }): Promise<PersonalAgentSettingsDto> {
    return this.commitPreparedOpenAiCredential(await this.prepareOpenAiCredential(input));
  }

  async prepareOpenAiCredential(input: {
    userId: string;
    apiKey: string;
    selectedModel: string;
    additionalModels?: string[];
  }): Promise<PreparedOpenAiCredential> {
    const verification = await this.openAiImageModelAccess.verify({
      apiKey: input.apiKey,
      generatorModel: input.selectedModel,
      ...(input.additionalModels?.[0] ? { criticModel: input.additionalModels[0] } : {}),
    });
    return Object.freeze({
      ...input,
      ...(input.additionalModels ? { additionalModels: [...input.additionalModels] } : {}),
      verification,
    });
  }

  async commitPreparedOpenAiCredential(
    prepared: PreparedOpenAiCredential,
  ): Promise<PersonalAgentSettingsDto> {
    this.credentialVault.storeOpenAiApiKey({
      userId: prepared.userId,
      apiKey: prepared.apiKey,
      selectedModel: prepared.selectedModel,
      ...(prepared.additionalModels ? { additionalModels: [...prepared.additionalModels] } : {}),
      verification: {
        capabilities: prepared.verification.capabilities,
        availableModels: prepared.verification.availableModels,
        checkedAt: prepared.verification.checkedAt,
        revision: prepared.verification.revision,
      },
    });
    const current = await this.findAgentSettingsByUser(prepared.userId);
    return {
      userId: prepared.userId,
      overrides: current?.overrides ?? [],
      modelAuth: await this.publicModelAuth(prepared.userId, current?.modelAuth ?? []),
    };
  }

  resolveModelCredential(
    userId: string,
    connectionRef: string,
  ): ResolvedModelCredential | undefined {
    return this.credentialVault.resolve(userId, connectionRef);
  }

  async listPublicModelAuth(userId: string): Promise<ModelAuthEntry[]> {
    const current = await this.findAgentSettingsByUser(userId);
    return this.publicModelAuth(userId, current?.modelAuth ?? []);
  }

  async revokeModelCredential(
    userId: string,
    connectionRef: string,
  ): Promise<PersonalAgentSettingsDto> {
    this.credentialVault.revoke(userId, connectionRef);
    return (await this.findAgentSettingsByUser(userId)) ?? this.defaultAgentSettingsForUser(userId);
  }

  private async publicModelAuth(
    userId: string,
    entries: ModelAuthEntry[],
  ): Promise<ModelAuthEntry[]> {
    this.captureLegacyCredentials(userId, entries);
    const vaultEntries: ModelAuthEntry[] = this.credentialVault.list(userId).map(entry => ({
      providerId: entry.providerId,
      connectionRef: entry.connectionRef,
      connectionMethod: 'apiKey',
      selectedModel: entry.selectedModel,
      availableModels: entry.availableModels,
      capabilities: entry.capabilities,
      credentialStatus: entry.verified ? 'ready' : 'unavailable',
      checkedAt: entry.checkedAt,
      modelCatalogRevision: entry.modelCatalogRevision,
      apiKey: 'write-only-vault-credential',
    }));
    const mergedEntries = [
      ...stripCredentialValues(entries).filter(
        entry => !vaultEntries.some(vaultEntry => vaultEntry.connectionRef === entry.connectionRef),
      ),
      ...vaultEntries,
    ];
    const connected = (await this.withLocalCliModelAuth(mergedEntries)).map(entry => {
      const connectionRef = entry.connectionRef;
      return connectionRef && this.credentialVault.has(userId, connectionRef)
        ? { ...entry, apiKey: 'write-only-vault-credential' }
        : entry;
    });
    return redactModelAuthEntries(userId, connected);
  }

  private captureLegacyCredentials(userId: string, entries: readonly ModelAuthEntry[]): boolean {
    let containsLegacyCredential = false;
    for (const entry of entries) {
      if (
        entry.providerId === 'openai' &&
        entry.connectionMethod === 'apiKey' &&
        entry.apiKey?.trim() &&
        entry.selectedModel?.trim()
      ) {
        containsLegacyCredential = true;
        const connectionRef =
          entry.connectionRef ??
          modelConnectionRef(userId, entry.providerId, entry.connectionMethod);
        if (this.credentialVault.has(userId, connectionRef)) continue;
        this.credentialVault.storeOpenAiApiKey({
          userId,
          apiKey: entry.apiKey,
          selectedModel: entry.selectedModel,
          additionalModels: entry.availableModels,
        });
      }
    }
    return containsLegacyCredential;
  }

  private async withLocalCliModelAuth(modelAuth: ModelAuthEntry[]): Promise<ModelAuthEntry[]> {
    const now = new Date().toISOString();
    const next = modelAuth.filter(
      entry => !(entry.providerId === 'openai' && entry.connectionMethod === 'cli'),
    );
    const merge = (entry: ModelAuthEntry) => {
      const index = next.findIndex(candidate => candidate.providerId === entry.providerId);
      if (index >= 0) {
        const existing = next[index]!;
        const preservesExplicitApiCredential =
          existing.connectionMethod === 'apiKey' || Boolean(existing.apiKey);
        next[index] = {
          ...entry,
          ...existing,
          authenticated: preservesExplicitApiCredential
            ? existing.authenticated
            : entry.authenticated,
          connectionMethod: preservesExplicitApiCredential
            ? existing.connectionMethod
            : entry.connectionMethod,
          selectedModel:
            existing.selectedModel && entry.availableModels?.includes(existing.selectedModel)
              ? existing.selectedModel
              : entry.selectedModel,
          reasoningEffort: existing.reasoningEffort ?? entry.reasoningEffort,
          availableModels: entry.availableModels,
          modelCatalogRevision: entry.modelCatalogRevision,
          credentialStatus: entry.credentialStatus,
          checkedAt: entry.checkedAt,
        };
      } else {
        next.push(entry);
      }
    };

    const codex = await this.localCliAuth.status('codex');
    if (codex.found) {
      const catalog = codex.modelCatalog;
      merge({
        providerId: 'codex',
        ...(catalog
          ? {
              selectedModel: catalog.selectedModel,
              availableModels: catalog.availableModels,
              modelCatalogRevision: catalog.revision,
            }
          : {
              availableModels: [],
              ...(codex.authenticated ? { credentialStatus: 'unavailable' as const } : {}),
            }),
        reasoningEffort: 'high',
        connectionMethod: 'cli',
        authenticated: codex.authenticated,
        checkedAt: now,
      });
    }

    return next;
  }

  private toDto(s: CollabPersonalSettings): PersonalSettingsDto {
    return {
      userId: s.userId,
      activeTeamId: s.activeTeamId,
      activeProjectId: s.activeProjectId,
      assignedWorkAreaIds: s.assignedWorkAreaIds,
      role: s.role,
      slotPluginMap: s.slotPluginMap ?? {},
    };
  }
}

function stripCredentialValues(entries: readonly ModelAuthEntry[]): ModelAuthEntry[] {
  return entries.map(({ apiKey: _apiKey, ...entry }) => entry);
}

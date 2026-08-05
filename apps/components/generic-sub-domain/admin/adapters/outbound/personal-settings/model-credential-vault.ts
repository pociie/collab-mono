import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { modelConnectionRef } from '../../../domain/model-connection/model-connection.js';
import type { ModelConnectionCapability } from '../../../domain/model-connection/model-connection.js';
import {
  InMemoryModelCredentialStore,
  MODEL_CREDENTIAL_STORE,
  type ModelCredentialStore,
  type StoredModelCredential,
} from './model-credential-store.js';

export type ResolvedModelCredential = {
  connectionRef: string;
  providerId: 'openai';
  secret: string;
  revision: string;
  selectedModel: string;
  availableModels: string[];
  capabilities: ModelConnectionCapability[];
  verified: boolean;
  checkedAt?: string;
  modelCatalogRevision?: string;
};

type VaultRecord = StoredModelCredential;

/** Write-only owner-scoped facade over the composition-selected secret store. */
@Injectable()
export class ModelCredentialVault {
  private readonly store: ModelCredentialStore;

  constructor(
    @Optional()
    @Inject(MODEL_CREDENTIAL_STORE)
    store?: ModelCredentialStore,
  ) {
    this.store = store ?? new InMemoryModelCredentialStore();
  }

  storeOpenAiApiKey(input: {
    userId: string;
    apiKey: string;
    selectedModel: string;
    additionalModels?: string[];
    verification?: {
      capabilities: ModelConnectionCapability[];
      availableModels: string[];
      checkedAt: string;
      revision: string;
    };
  }): Omit<VaultRecord, 'secret' | 'userId'> {
    const secret = input.apiKey.trim();
    const selectedModel = input.selectedModel.trim();
    if (!secret) throw new Error('OpenAI API credential must not be empty.');
    if (!selectedModel) throw new Error('OpenAI image model must not be empty.');
    const availableModels = normalizeModels(
      input.verification?.availableModels ?? [selectedModel, ...(input.additionalModels ?? [])],
    );
    const connectionRef = modelConnectionRef(input.userId, 'openai', 'apiKey');
    const updatedAt = new Date().toISOString();
    const revision = `${updatedAt}:${randomUUID()}`;
    this.store.put({
      userId: input.userId,
      connectionRef,
      providerId: 'openai',
      secret,
      revision,
      selectedModel,
      availableModels,
      capabilities: [...(input.verification?.capabilities ?? [])],
      verified: Boolean(input.verification),
      ...(input.verification?.checkedAt ? { checkedAt: input.verification.checkedAt } : {}),
      ...(input.verification?.revision
        ? { modelCatalogRevision: input.verification.revision }
        : {}),
      updatedAt,
    });
    return {
      connectionRef,
      providerId: 'openai',
      revision,
      selectedModel,
      availableModels,
      capabilities: [...(input.verification?.capabilities ?? [])],
      verified: Boolean(input.verification),
      ...(input.verification?.checkedAt ? { checkedAt: input.verification.checkedAt } : {}),
      ...(input.verification?.revision
        ? { modelCatalogRevision: input.verification.revision }
        : {}),
      updatedAt,
    };
  }

  resolve(userId: string, connectionRef: string): ResolvedModelCredential | undefined {
    const record = this.store.get(userId, connectionRef);
    if (!record) return undefined;
    return {
      connectionRef: record.connectionRef,
      providerId: record.providerId,
      secret: record.secret,
      revision: record.revision,
      selectedModel: record.selectedModel,
      availableModels: [...record.availableModels],
      capabilities: [...record.capabilities],
      verified: record.verified,
      ...(record.checkedAt ? { checkedAt: record.checkedAt } : {}),
      ...(record.modelCatalogRevision ? { modelCatalogRevision: record.modelCatalogRevision } : {}),
    };
  }

  list(userId: string): Array<Omit<VaultRecord, 'secret' | 'userId'>> {
    return this.store
      .list(userId)
      .map(({ secret: _secret, userId: _userId, ...metadata }) => metadata);
  }

  has(userId: string, connectionRef: string): boolean {
    return Boolean(this.store.get(userId, connectionRef));
  }

  revoke(userId: string, connectionRef: string): void {
    this.store.delete(userId, connectionRef);
  }
}

function normalizeModels(models: string[]): string[] {
  const normalized = [...new Set(models.map(model => model.trim()).filter(Boolean))];
  if (normalized.length < 1 || normalized.length > 8) {
    throw new Error('OpenAI model selection must contain between 1 and 8 model IDs.');
  }
  if (normalized.some(model => model.length > 128)) {
    throw new Error('OpenAI model ID is too long.');
  }
  return normalized;
}

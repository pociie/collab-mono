import type { SecretMetadata, SecretReference } from '../../../domain/security-control/index.js';

export interface StoreSecretInput {
  readonly purpose: string;
  readonly value: string;
}

export interface ReplaceSecretInput {
  readonly reference: SecretReference;
  readonly value: string;
}

export interface SecretStore {
  store(input: StoreSecretInput): SecretMetadata;
  read(reference: SecretReference): string;
  replace(input: ReplaceSecretInput): SecretMetadata;
  metadata(reference: SecretReference): SecretMetadata | undefined;
  remove(reference: SecretReference): boolean;
  close(): void;
}

import type {
  ProvisionWorkspaceStorage,
  ProvisionWorkspaceStorageInput,
  WorkspaceStorageAdapterKind,
  WorkspaceStorageProvisionDiagnosticCode,
  WorkspaceStorageProvisionFailureCode,
  WorkspaceStorageProvisionPhase,
  WorkspaceStorageProvisionReceipt,
  WorkspaceStorageProvisionResult,
} from '../ports/inbound/workspace-storage.js';
import type {
  WorkspaceStorageProvisionSuccessEvidence,
  WorkspaceStorageProvisioner,
  WorkspaceStorageProvisioningOutcome,
  WorkspaceStorageReceiptDigester,
} from '../ports/outbound/workspace-storage-provisioning.js';

const MAX_IDENTIFIER_LENGTH = 128;
const MAX_REVISION_LENGTH = 256;
const MAX_WORK_AREA_COUNT = 100;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const DIGEST_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
const RECEIPT_ID_PATTERN = /^workspace-receipt-v1-[A-Za-z0-9_-]{32,128}$/;

const phases = new Set<WorkspaceStorageProvisionPhase>([
  'inspect',
  'write-sentinel',
  'reconcile',
  'reload',
]);
const failureCodes = new Set<WorkspaceStorageProvisionFailureCode>([
  'invalid-input',
  'unavailable',
  'conflict',
  'read-only',
  'invalid-schema',
  'cleanup-required',
  'internal',
]);
const diagnosticCodes = new Set<WorkspaceStorageProvisionDiagnosticCode>([
  'input-invalid',
  'duplicate-work-area',
  'endpoint-unreachable',
  'authentication-rejected',
  'write-verification-failed',
  'sentinel-cleanup-unproven',
  'resource-not-found',
  'resource-conflict',
  'schema-unknown',
  'schema-invalid',
  'provider-read-only',
  'projection-reload-failed',
  'obsidian-create-if-absent-unproven',
  'provider-result-mismatch',
  'success-evidence-invalid',
  'internal-error',
]);

export interface ProvisionWorkspaceStorageDependencies {
  readonly provisioner: WorkspaceStorageProvisioner;
  readonly receiptDigester: WorkspaceStorageReceiptDigester;
}

export function createProvisionWorkspaceStorageUseCase(
  dependencies: ProvisionWorkspaceStorageDependencies,
): ProvisionWorkspaceStorage {
  return {
    async conduct(input) {
      const inputFailure = validateInput(input);
      if (inputFailure) return inputFailure;

      let outcome: WorkspaceStorageProvisioningOutcome;
      try {
        outcome = await dependencies.provisioner.provision(input);
      } catch {
        return internalFailure('inspect');
      }

      if (!outcome || typeof outcome !== 'object') {
        return internalFailure('inspect');
      }
      if (outcome.provider !== input.provider) {
        return internalFailure('inspect', 'provider-result-mismatch');
      }
      if (!outcome.ok) return normalizeFailure(outcome);
      if (!isValidSuccessEvidence(input.provider, outcome.evidence)) {
        return internalFailure('reload', 'success-evidence-invalid');
      }
      if (!areDiagnosticsValid(outcome.diagnostics)) {
        return internalFailure('reload');
      }

      const receipt = await createReceipt(input, outcome.evidence, dependencies.receiptDigester);
      if (!receipt) return internalFailure('reload');
      return {
        ok: true,
        receipt,
        diagnostics: [...outcome.diagnostics],
      };
    },
  };
}

function validateInput(
  input: ProvisionWorkspaceStorageInput,
): WorkspaceStorageProvisionResult | undefined {
  if (
    !input ||
    typeof input !== 'object' ||
    !Array.isArray(input.workAreaIds) ||
    (input.provider !== 'notion' && input.provider !== 'obsidian')
  ) {
    return inputFailure('input-invalid');
  }
  const duplicateWorkAreas = new Set(input.workAreaIds).size !== input.workAreaIds.length;
  if (duplicateWorkAreas) {
    return inputFailure('duplicate-work-area');
  }

  const identifiers = [
    input.operationId,
    input.teamId,
    input.projectId,
    input.credentialHandleId,
    ...input.workAreaIds,
  ];
  const valid =
    Number.isSafeInteger(input.configurationRevision) &&
    input.configurationRevision > 0 &&
    input.workAreaIds.length > 0 &&
    input.workAreaIds.length <= MAX_WORK_AREA_COUNT &&
    identifiers.every(identifier => isBoundedToken(identifier, MAX_IDENTIFIER_LENGTH)) &&
    (input.expectedResourceRevision === undefined ||
      isBoundedToken(input.expectedResourceRevision, MAX_REVISION_LENGTH));

  return valid ? undefined : inputFailure('input-invalid');
}

function inputFailure(
  diagnostic: 'input-invalid' | 'duplicate-work-area',
): WorkspaceStorageProvisionResult {
  return {
    ok: false,
    phase: 'inspect',
    failureCode: 'invalid-input',
    retryable: false,
    reconciliationRequired: false,
    diagnostics: [diagnostic],
  };
}

function normalizeFailure(
  outcome: Extract<WorkspaceStorageProvisioningOutcome, { readonly ok: false }>,
): WorkspaceStorageProvisionResult {
  if (
    !phases.has(outcome.phase) ||
    !failureCodes.has(outcome.failureCode) ||
    typeof outcome.retryable !== 'boolean' ||
    typeof outcome.reconciliationRequired !== 'boolean' ||
    !areDiagnosticsValid(outcome.diagnostics) ||
    (outcome.receiptId !== undefined &&
      (typeof outcome.receiptId !== 'string' || !RECEIPT_ID_PATTERN.test(outcome.receiptId)))
  ) {
    return internalFailure('inspect');
  }

  return {
    ok: false,
    phase: outcome.phase,
    failureCode: outcome.failureCode,
    retryable: outcome.retryable,
    reconciliationRequired: outcome.reconciliationRequired,
    ...(outcome.receiptId === undefined ? {} : { receiptId: outcome.receiptId }),
    diagnostics: [...outcome.diagnostics],
  };
}

function isValidSuccessEvidence(
  provider: WorkspaceStorageAdapterKind,
  evidence: WorkspaceStorageProvisionSuccessEvidence,
): boolean {
  if (!evidence || typeof evidence !== 'object') return false;
  const expectedKind = provider === 'notion' ? 'notion-database' : 'obsidian-vault';
  return (
    evidence.provider === provider &&
    evidence.resourceKind === expectedKind &&
    (evidence.disposition === 'matched' ||
      evidence.disposition === 'created' ||
      evidence.disposition === 'reconciled') &&
    isBoundedToken(evidence.resourceFingerprint, MAX_REVISION_LENGTH) &&
    isBoundedToken(evidence.schemaRevision, MAX_REVISION_LENGTH) &&
    isBoundedToken(evidence.projectionRevision, MAX_REVISION_LENGTH)
  );
}

async function createReceipt(
  input: ProvisionWorkspaceStorageInput,
  evidence: WorkspaceStorageProvisionSuccessEvidence,
  digester: WorkspaceStorageReceiptDigester,
): Promise<WorkspaceStorageProvisionReceipt | undefined> {
  const canonicalReceipt = JSON.stringify([
    1,
    input.operationId,
    input.configurationRevision,
    input.provider,
    evidence.resourceKind,
    evidence.resourceFingerprint,
    evidence.schemaRevision,
    evidence.projectionRevision,
    evidence.disposition,
  ]);

  try {
    const digest = await digester.digest(canonicalReceipt);
    if (typeof digest !== 'string' || !DIGEST_PATTERN.test(digest)) return undefined;
    return {
      version: 1,
      receiptId: `workspace-receipt-v1-${digest}`,
      operationId: input.operationId,
      configurationRevision: input.configurationRevision,
      provider: input.provider,
      resourceKind: evidence.resourceKind,
      resourceFingerprint: evidence.resourceFingerprint,
      schemaRevision: evidence.schemaRevision,
      projectionRevision: evidence.projectionRevision,
      disposition: evidence.disposition,
    };
  } catch {
    return undefined;
  }
}

function internalFailure(
  phase: WorkspaceStorageProvisionPhase,
  diagnostic: WorkspaceStorageProvisionDiagnosticCode = 'internal-error',
): WorkspaceStorageProvisionResult {
  return {
    ok: false,
    phase,
    failureCode: 'internal',
    retryable: false,
    reconciliationRequired: true,
    diagnostics: [diagnostic],
  };
}

function areDiagnosticsValid(
  diagnostics: readonly WorkspaceStorageProvisionDiagnosticCode[] | unknown,
): diagnostics is readonly WorkspaceStorageProvisionDiagnosticCode[] {
  return (
    Array.isArray(diagnostics) &&
    diagnostics.length <= 16 &&
    diagnostics.every(
      code =>
        typeof code === 'string' &&
        diagnosticCodes.has(code as WorkspaceStorageProvisionDiagnosticCode),
    )
  );
}

function isBoundedToken(value: unknown, maximumLength: number): value is string {
  return (
    typeof value === 'string' && value.length <= maximumLength && IDENTIFIER_PATTERN.test(value)
  );
}

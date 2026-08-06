import type {
  ProvisionTeamDirectory,
  ProvisionTeamDirectoryInput,
  TeamDirectoryProvisioningDiagnosticCode,
  TeamDirectoryProvisioningDisposition,
  TeamDirectoryProvisioningEntityReceipt,
  TeamDirectoryProvisioningFailureCode,
  TeamDirectoryProvisioningPhase,
  TeamDirectoryProvisioningResource,
  TeamDirectoryProvisioningResourceReceipt,
  TeamDirectoryProvisioningResult,
} from '../../ports/inbound/team-directory-provisioning.js';
import type {
  TeamDirectoryProvisioner,
  TeamDirectoryProvisioningOutcome,
  TeamDirectoryProvisioningSuccessEvidence,
  TeamDirectoryReceiptDigester,
} from '../../ports/outbound/team-directory-provisioning.js';

const MAX_IDENTIFIER_LENGTH = 128;
const MAX_TEXT_LENGTH = 512;
const MAX_WORK_AREA_COUNT = 100;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const DIGEST_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
const REVISION_DIGEST_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const resourceOrder: readonly TeamDirectoryProvisioningResource[] = [
  'teams',
  'users',
  'memberships',
  'projects',
  'work-areas',
];
const resourceSet = new Set(resourceOrder);
const canonicalPropertyNames = new Set([
  'Name',
  'TeamId',
  'Short',
  'Accent',
  'Language',
  'Status',
  'DisplayName',
  'UserId',
  'User',
  'Role',
  'Title',
  'EnrolledAt',
  'ProjectId',
  'Description',
  'Color',
  'ActiveWorkAreaIds',
  'Label',
  'WorkAreaId',
  'Order',
]);
const phases = new Set<TeamDirectoryProvisioningPhase>([
  'inspect',
  'persist-binding',
  'reconcile-schema',
  'upsert-directory',
]);
const failureCodes = new Set<TeamDirectoryProvisioningFailureCode>([
  'invalid-input',
  'unavailable',
  'conflict',
  'read-only',
  'invalid-schema',
  'cleanup-required',
  'internal',
]);
const diagnosticCodes = new Set<TeamDirectoryProvisioningDiagnosticCode>([
  'input-invalid',
  'authentication-rejected',
  'parent-not-accessible',
  'resource-not-accessible',
  'unconfirmed-existing-resource',
  'ambiguous-resource',
  'title-mismatch',
  'title-property-conflict',
  'property-type-mismatch',
  'rate-limited',
  'provider-unavailable',
  'write-capability-missing',
  'unknown-create-outcome',
  'partial-provider-state',
  'partial-binding-persist',
  'duplicate-stable-id',
  'identity-conflict',
  'provider-result-mismatch',
  'success-evidence-invalid',
  'internal-error',
]);

type TeamDirectoryProvisioningFailure = Omit<
  Extract<TeamDirectoryProvisioningResult, { readonly ok: false }>,
  'ok' | 'receiptId'
>;

export interface ProvisionTeamDirectoryDependencies {
  readonly provisioner: TeamDirectoryProvisioner;
  readonly receiptDigester: TeamDirectoryReceiptDigester;
}

export function createProvisionTeamDirectoryUseCase(
  dependencies: ProvisionTeamDirectoryDependencies,
): ProvisionTeamDirectory {
  return {
    async conduct(input) {
      if (!isValidInput(input)) {
        return createFailureReceipt(
          input,
          {
            phase: 'inspect',
            failureCode: 'invalid-input',
            retryable: false,
            reconciliationRequired: false,
            diagnostics: ['input-invalid'],
          },
          dependencies.receiptDigester,
        );
      }

      let outcome: TeamDirectoryProvisioningOutcome;
      try {
        outcome = await dependencies.provisioner.provision(input);
      } catch {
        return createFailureReceipt(
          input,
          internalFailure('inspect'),
          dependencies.receiptDigester,
        );
      }

      if (!outcome || typeof outcome !== 'object' || outcome.provider !== input.provider) {
        return createFailureReceipt(
          input,
          internalFailure('inspect', 'provider-result-mismatch'),
          dependencies.receiptDigester,
        );
      }
      if (!outcome.ok) {
        const normalized = normalizeFailure(outcome);
        return createFailureReceipt(input, normalized, dependencies.receiptDigester);
      }
      if (
        outcome.evidence?.provider !== input.provider ||
        !isValidSuccessEvidence(outcome.evidence, input.scope) ||
        !areDiagnosticsValid(outcome.diagnostics)
      ) {
        return createFailureReceipt(
          input,
          internalFailure('upsert-directory', 'success-evidence-invalid'),
          dependencies.receiptDigester,
        );
      }

      const receiptId = await digestReceipt(
        dependencies.receiptDigester,
        JSON.stringify([
          1,
          input.operationId,
          input.configurationRevision,
          input.provider,
          input.scope,
          outcome.evidence.resourceRevision,
          outcome.evidence.schemaRevision,
          outcome.evidence.projectionRevision,
        ]),
      );
      if (!receiptId) {
        return createFailureReceipt(
          input,
          internalFailure('upsert-directory'),
          dependencies.receiptDigester,
        );
      }

      return {
        ok: true,
        receipt: {
          version: 1,
          receiptId: `team-${input.scope}-receipt-v1-${receiptId}`,
          operationId: input.operationId,
          configurationRevision: input.configurationRevision,
          provider: input.provider,
          scope: input.scope,
          contractVersion: input.scope === 'storage' ? 'team-storage-v1' : 'team-directory-v1',
          resourceRevision: outcome.evidence.resourceRevision,
          schemaRevision: outcome.evidence.schemaRevision,
          projectionRevision: outcome.evidence.projectionRevision,
          disposition: outcome.evidence.disposition,
          resources: outcome.evidence.resources.map(resource => ({
            ...resource,
            addedProperties: [...resource.addedProperties],
          })),
          entities: outcome.evidence.entities.map(entity => ({ ...entity })),
        },
        diagnostics: [...outcome.diagnostics],
      };
    },
  };
}

function isValidInput(input: ProvisionTeamDirectoryInput): boolean {
  if (
    !input ||
    typeof input !== 'object' ||
    (input.provider !== 'notion' && input.provider !== 'obsidian') ||
    (input.scope !== 'storage' && input.scope !== 'directory') ||
    !Number.isSafeInteger(input.configurationRevision) ||
    input.configurationRevision <= 0 ||
    !input.selection ||
    (input.selection.mode !== 'use-existing' && input.selection.mode !== 'provision-new') ||
    !input.user ||
    typeof input.user !== 'object' ||
    !input.team ||
    typeof input.team !== 'object' ||
    !input.membership ||
    typeof input.membership !== 'object' ||
    !input.project ||
    typeof input.project !== 'object' ||
    !Array.isArray(input.project.activeWorkAreaIds) ||
    !Array.isArray(input.workAreas) ||
    input.workAreas.length === 0 ||
    input.workAreas.length > MAX_WORK_AREA_COUNT ||
    input.workAreas.some(workArea => !workArea || typeof workArea !== 'object') ||
    (input.selection.bindings !== undefined && !Array.isArray(input.selection.bindings))
  ) {
    return false;
  }

  const identifiers = [
    input.operationId,
    input.credentialHandleId,
    input.selection.parentId,
    input.user.userId,
    input.team.teamId,
    input.team.handle,
    input.membership.teamId,
    input.membership.userId,
    input.project.projectId,
    input.project.teamId,
    ...input.project.activeWorkAreaIds,
    ...input.workAreas.map(workArea => workArea.workAreaId),
  ];
  if (!identifiers.every(identifier => isBoundedIdentifier(identifier))) return false;

  const textValues = [
    input.user.displayName,
    input.team.name,
    input.team.color,
    input.team.language,
    input.membership.title,
    input.project.name,
    input.project.description,
    input.project.color,
    ...input.workAreas.flatMap(workArea => [workArea.label, workArea.description, workArea.color]),
  ].filter((value): value is string => value !== undefined);
  if (
    textValues.some(
      value => typeof value !== 'string' || value.length === 0 || value.length > MAX_TEXT_LENGTH,
    )
  ) {
    return false;
  }

  const workAreaIds = input.workAreas.map(workArea => workArea.workAreaId);
  if (
    new Set(workAreaIds).size !== workAreaIds.length ||
    new Set(input.project.activeWorkAreaIds).size !== input.project.activeWorkAreaIds.length ||
    input.project.activeWorkAreaIds.some(workAreaId => !workAreaIds.includes(workAreaId)) ||
    input.membership.teamId !== input.team.teamId ||
    input.membership.userId !== input.user.userId ||
    input.project.teamId !== input.team.teamId
  ) {
    return false;
  }
  if (
    !(input.membership.enrolledAt instanceof Date) ||
    !Number.isFinite(input.membership.enrolledAt.getTime()) ||
    input.team.status !== 'active' ||
    input.project.status !== 'active' ||
    input.membership.role !== 'owner' ||
    input.workAreas.some(
      workArea =>
        workArea.order !== undefined &&
        (!Number.isSafeInteger(workArea.order) || workArea.order < 0),
    )
  ) {
    return false;
  }

  const bindings = input.selection.bindings ?? [];
  if (input.scope === 'directory' && input.selection.mode !== 'use-existing') {
    return false;
  }
  if (input.selection.mode === 'provision-new') return bindings.length === 0;
  if (bindings.length !== resourceOrder.length) return false;
  if (new Set(bindings.map(binding => binding.resource)).size !== resourceOrder.length) {
    return false;
  }
  return bindings.every(
    binding =>
      resourceSet.has(binding.resource) &&
      isBoundedIdentifier(binding.containerId) &&
      isBoundedIdentifier(binding.collectionId),
  );
}

function normalizeFailure(
  outcome: Extract<TeamDirectoryProvisioningOutcome, { readonly ok: false }>,
): TeamDirectoryProvisioningFailure {
  if (
    !phases.has(outcome.phase) ||
    !failureCodes.has(outcome.failureCode) ||
    typeof outcome.retryable !== 'boolean' ||
    typeof outcome.reconciliationRequired !== 'boolean' ||
    !areDiagnosticsValid(outcome.diagnostics)
  ) {
    return internalFailure('inspect');
  }
  return {
    phase: outcome.phase,
    failureCode: outcome.failureCode,
    retryable: outcome.retryable,
    reconciliationRequired: outcome.reconciliationRequired,
    diagnostics: [...outcome.diagnostics],
  };
}

function isValidSuccessEvidence(
  evidence: TeamDirectoryProvisioningSuccessEvidence,
  scope: ProvisionTeamDirectoryInput['scope'],
): boolean {
  return (
    evidence &&
    typeof evidence === 'object' &&
    (evidence.provider === 'notion' || evidence.provider === 'obsidian') &&
    isValidRevision(evidence.provider, 'resource', evidence.resourceRevision) &&
    isValidRevision(evidence.provider, 'schema', evidence.schemaRevision) &&
    isValidRevision(evidence.provider, 'projection', evidence.projectionRevision) &&
    isValidDisposition(evidence.disposition) &&
    areResourcesValid(evidence.resources) &&
    (scope === 'storage'
      ? Array.isArray(evidence.entities) && evidence.entities.length === 0
      : areEntitiesValid(evidence.entities))
  );
}

function isValidDisposition(
  disposition: unknown,
): disposition is TeamDirectoryProvisioningDisposition {
  return disposition === 'matched' || disposition === 'created' || disposition === 'reconciled';
}

function areResourcesValid(
  resources: readonly TeamDirectoryProvisioningResourceReceipt[] | unknown,
): resources is readonly TeamDirectoryProvisioningResourceReceipt[] {
  if (!Array.isArray(resources) || resources.length !== resourceOrder.length) {
    return false;
  }
  return resources.every(
    (resource, index) =>
      resource &&
      typeof resource === 'object' &&
      resource.resource === resourceOrder[index] &&
      (resource.outcome === 'matched' ||
        resource.outcome === 'created' ||
        resource.outcome === 'patched') &&
      Array.isArray(resource.addedProperties) &&
      resource.addedProperties.length <= 16 &&
      resource.addedProperties.every(
        (property: unknown) => typeof property === 'string' && canonicalPropertyNames.has(property),
      ),
  );
}

function areEntitiesValid(
  entities: readonly TeamDirectoryProvisioningEntityReceipt[] | unknown,
): entities is readonly TeamDirectoryProvisioningEntityReceipt[] {
  return (
    Array.isArray(entities) &&
    entities.length >= 5 &&
    entities.length <= 4 + MAX_WORK_AREA_COUNT &&
    entities.every((entity, index) => {
      const expectedKind =
        index === 0
          ? 'team'
          : index === 1
            ? 'user'
            : index === 2
              ? 'membership'
              : index === 3
                ? 'project'
                : 'work-area';
      return (
        entity &&
        typeof entity === 'object' &&
        entity.kind === expectedKind &&
        (entity.outcome === 'matched' ||
          entity.outcome === 'created' ||
          entity.outcome === 'reconciled')
      );
    })
  );
}

async function createFailureReceipt(
  input: Partial<ProvisionTeamDirectoryInput> | undefined,
  failure: TeamDirectoryProvisioningFailure,
  digester: TeamDirectoryReceiptDigester,
): Promise<TeamDirectoryProvisioningResult> {
  const safeOperationId = isBoundedIdentifier(input?.operationId)
    ? input.operationId
    : 'invalid-operation';
  const safeRevision =
    Number.isSafeInteger(input?.configurationRevision) && (input?.configurationRevision ?? 0) > 0
      ? input!.configurationRevision!
      : 0;
  const safeProvider =
    input?.provider === 'notion' || input?.provider === 'obsidian' ? input.provider : 'notion';
  const safeScope =
    input?.scope === 'storage' || input?.scope === 'directory' ? input.scope : 'bootstrap';
  const digest = await digestReceipt(
    digester,
    JSON.stringify([
      1,
      safeOperationId,
      safeRevision,
      safeProvider,
      safeScope,
      failure.phase,
      failure.failureCode,
      failure.retryable,
      failure.reconciliationRequired,
      failure.diagnostics,
    ]),
  );
  return {
    ok: false,
    ...failure,
    ...(digest ? { receiptId: `team-${safeScope}-failure-v1-${digest}` } : {}),
  };
}

function isValidRevision(
  provider: 'notion' | 'obsidian',
  kind: 'resource' | 'schema' | 'projection',
  revision: unknown,
): revision is string {
  if (typeof revision !== 'string') return false;
  const prefix = `team-${provider}-${kind}-v1-`;
  return revision.startsWith(prefix) && REVISION_DIGEST_PATTERN.test(revision.slice(prefix.length));
}

function internalFailure(
  phase: TeamDirectoryProvisioningPhase,
  diagnostic: TeamDirectoryProvisioningDiagnosticCode = 'internal-error',
): TeamDirectoryProvisioningFailure {
  return {
    phase,
    failureCode: 'internal',
    retryable: false,
    reconciliationRequired: true,
    diagnostics: [diagnostic],
  };
}

function areDiagnosticsValid(
  diagnostics: readonly TeamDirectoryProvisioningDiagnosticCode[] | unknown,
): diagnostics is readonly TeamDirectoryProvisioningDiagnosticCode[] {
  return (
    Array.isArray(diagnostics) &&
    diagnostics.length <= 16 &&
    diagnostics.every(
      diagnostic =>
        typeof diagnostic === 'string' &&
        diagnosticCodes.has(diagnostic as TeamDirectoryProvisioningDiagnosticCode),
    )
  );
}

function isBoundedIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_IDENTIFIER_LENGTH &&
    IDENTIFIER_PATTERN.test(value)
  );
}

async function digestReceipt(
  digester: TeamDirectoryReceiptDigester,
  canonicalReceipt: string,
): Promise<string | undefined> {
  try {
    const digest = await digester.digest(canonicalReceipt);
    return typeof digest === 'string' && DIGEST_PATTERN.test(digest) ? digest : undefined;
  } catch {
    return undefined;
  }
}

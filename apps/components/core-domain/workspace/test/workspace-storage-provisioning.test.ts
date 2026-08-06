import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type {
  ProvisionWorkspaceStorageInput,
  WorkspaceStorageProvisionDiagnosticCode,
  WorkspaceStorageProvisionDisposition,
  WorkspaceStorageProvisionFailureCode,
  WorkspaceStorageProvisionPhase,
} from '../application/ports/inbound/workspace-storage.js';
import type {
  WorkspaceStorageProvisionSuccessEvidence,
  WorkspaceStorageProvisioner,
  WorkspaceStorageProvisioningOutcome,
} from '../application/ports/outbound/workspace-storage-provisioning.js';
import { createProvisionWorkspaceStorageUseCase } from '../application/use-cases/provision-workspace-storage-use-case.js';

describe('Workspace storage provisioning', () => {
  it.each<WorkspaceStorageProvisionDisposition>(['matched', 'created', 'reconciled'])(
    'returns a deterministic receipt for %s evidence only after complete reconciliation evidence',
    async disposition => {
      const evidence = successEvidence({ disposition });
      const provision = createUseCase(async () => successOutcome(evidence));

      const result = await provision.conduct(input());

      expect(result).toMatchObject({
        ok: true,
        receipt: {
          version: 1,
          operationId: 'operation-1',
          configurationRevision: 7,
          provider: 'notion',
          resourceKind: 'notion-database',
          resourceFingerprint: 'resource-fingerprint-1',
          schemaRevision: 'schema-revision-1',
          projectionRevision: 'projection-revision-1',
          disposition,
        },
      });
      if (!result.ok) throw new Error('Expected a success receipt');
      expect(result.receipt.receiptId).toMatch(/^workspace-receipt-v1-[A-Za-z0-9_-]{43}$/);
    },
  );

  it('replays the same receipt and changes it for every relevant safe evidence field', async () => {
    let evidence = successEvidence();
    const provision = createUseCase(async () => successOutcome(evidence));

    const first = await provision.conduct(input());
    const replay = await provision.conduct(input());
    expect(receiptId(replay)).toBe(receiptId(first));

    const changedInputs: ProvisionWorkspaceStorageInput[] = [
      input({ operationId: 'operation-2' }),
      input({ configurationRevision: 8 }),
    ];
    for (const changedInput of changedInputs) {
      expect(receiptId(await provision.conduct(changedInput))).not.toBe(receiptId(first));
    }

    const changedEvidence: WorkspaceStorageProvisionSuccessEvidence[] = [
      successEvidence({ resourceFingerprint: 'resource-fingerprint-2' }),
      successEvidence({ schemaRevision: 'schema-revision-2' }),
      successEvidence({ projectionRevision: 'projection-revision-2' }),
      successEvidence({ disposition: 'reconciled' }),
    ];
    for (const nextEvidence of changedEvidence) {
      evidence = nextEvidence;
      expect(receiptId(await provision.conduct(input()))).not.toBe(receiptId(first));
    }
  });

  it.each([
    ['conflict', 'reconcile', false, true, 'resource-conflict'],
    ['read-only', 'write-sentinel', false, false, 'provider-read-only'],
    ['invalid-schema', 'reconcile', false, true, 'schema-invalid'],
    ['cleanup-required', 'write-sentinel', false, true, 'sentinel-cleanup-unproven'],
    ['unavailable', 'inspect', true, false, 'endpoint-unreachable'],
  ] as const)(
    'preserves bounded %s provider failures',
    async (failureCode, phase, retryable, reconciliationRequired, diagnostic) => {
      const provision = createUseCase(async () =>
        failureOutcome({
          failureCode,
          phase,
          retryable,
          reconciliationRequired,
          diagnostics: [diagnostic],
        }),
      );

      await expect(provision.conduct(input())).resolves.toEqual({
        ok: false,
        phase,
        failureCode,
        retryable,
        reconciliationRequired,
        diagnostics: [diagnostic],
      });
    },
  );

  it('maps provider disagreement, incomplete evidence, and exceptions to safe failures', async () => {
    const mismatch = createUseCase(async () => ({
      ...successOutcome(successEvidence()),
      provider: 'obsidian',
    }));
    await expect(mismatch.conduct(input())).resolves.toEqual({
      ok: false,
      phase: 'inspect',
      failureCode: 'internal',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['provider-result-mismatch'],
    });

    const incompleteEvidence = createUseCase(async () =>
      successOutcome(successEvidence({ projectionRevision: '' })),
    );
    await expect(incompleteEvidence.conduct(input())).resolves.toMatchObject({
      ok: false,
      phase: 'reload',
      failureCode: 'internal',
      diagnostics: ['success-evidence-invalid'],
    });

    const exception = createUseCase(async () => {
      throw new Error('raw credential and provider response must not escape');
    });
    const result = await exception.conduct(input());
    expect(result).toEqual({
      ok: false,
      phase: 'inspect',
      failureCode: 'internal',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['internal-error'],
    });
    expect(JSON.stringify(result)).not.toContain('raw credential');
  });

  it('rejects bounded identifier, revision, provider, and work-area violations before invoking the provider', async () => {
    const provisioner = vi.fn<WorkspaceStorageProvisioner['provision']>();
    const provision = createUseCase(provisioner);

    const invalidInputs = [
      input({ operationId: '' }),
      input({ projectId: 'project/unsafe' }),
      input({ configurationRevision: 0 }),
      input({ expectedResourceRevision: 'x'.repeat(257) }),
      input({ workAreaIds: [] }),
      input({
        workAreaIds: Array.from({ length: 101 }, (_, index) => `work-area-${index}`),
      }),
      { ...input(), provider: 'dropbox' } as unknown as ProvisionWorkspaceStorageInput,
    ];
    for (const invalidInput of invalidInputs) {
      await expect(provision.conduct(invalidInput)).resolves.toEqual({
        ok: false,
        phase: 'inspect',
        failureCode: 'invalid-input',
        retryable: false,
        reconciliationRequired: false,
        diagnostics: ['input-invalid'],
      });
    }
    await expect(
      provision.conduct(input({ workAreaIds: ['work-area-1', 'work-area-1'] })),
    ).resolves.toMatchObject({
      ok: false,
      failureCode: 'invalid-input',
      diagnostics: ['duplicate-work-area'],
    });
    expect(provisioner).not.toHaveBeenCalled();
  });

  it('replaces malformed provider failures with the closed internal envelope', async () => {
    const provision = createUseCase(
      async () =>
        ({
          ok: false,
          provider: 'notion',
          phase: 'provider-body-phase',
          failureCode: 'raw-provider-error',
          retryable: 'sometimes',
          reconciliationRequired: false,
          diagnostics: ['unbounded-provider-message'],
        }) as unknown as WorkspaceStorageProvisioningOutcome,
    );

    const result = await provision.conduct(input());

    expect(result).toEqual({
      ok: false,
      phase: 'inspect',
      failureCode: 'internal',
      retryable: false,
      reconciliationRequired: true,
      diagnostics: ['internal-error'],
    });
    expect(JSON.stringify(result)).not.toMatch(/provider-body-phase|raw-provider-error|unbounded/);
  });

  it('stops on an absent Obsidian resource without asking the fake to mutate', async () => {
    let mutationCount = 0;
    const provisioner: WorkspaceStorageProvisioner = {
      async provision(providerInput) {
        if (providerInput.provider === 'obsidian') {
          return failureOutcome({
            provider: 'obsidian',
            failureCode: 'conflict',
            phase: 'inspect',
            retryable: false,
            reconciliationRequired: true,
            diagnostics: ['resource-not-found', 'obsidian-create-if-absent-unproven'],
          });
        }
        mutationCount += 1;
        return successOutcome(successEvidence());
      },
    };
    const provision = createUseCase(input => provisioner.provision(input));

    const result = await provision.conduct(
      input({
        provider: 'obsidian',
        expectedResourceRevision: undefined,
      }),
    );

    expect(result).toMatchObject({
      ok: false,
      phase: 'inspect',
      failureCode: 'conflict',
      diagnostics: ['resource-not-found', 'obsidian-create-if-absent-unproven'],
    });
    expect(mutationCount).toBe(0);
  });

  it('never includes the credential handle or unbounded provider data in digest input or output', async () => {
    const canonicalInputs: string[] = [];
    const provision = createProvisionWorkspaceStorageUseCase({
      provisioner: {
        async provision() {
          return successOutcome(successEvidence());
        },
      },
      receiptDigester: {
        digest(canonicalReceipt) {
          canonicalInputs.push(canonicalReceipt);
          return digest(canonicalReceipt);
        },
      },
    });
    const result = await provision.conduct(
      input({ credentialHandleId: 'credential-handle-sensitive-marker' }),
    );
    const serialized = JSON.stringify(result);

    expect(canonicalInputs).toHaveLength(1);
    expect(canonicalInputs[0]).not.toContain('credential-handle-sensitive-marker');
    expect(serialized).not.toContain('credential-handle-sensitive-marker');
    expect(serialized).not.toMatch(
      /credentialHandle|credential|secretReference|providerBody|requestId|https?:|displayLabel/i,
    );
  });
});

function createUseCase(provision: WorkspaceStorageProvisioner['provision']) {
  return createProvisionWorkspaceStorageUseCase({
    provisioner: { provision },
    receiptDigester: { digest },
  });
}

function input(
  overrides: Partial<ProvisionWorkspaceStorageInput> = {},
): ProvisionWorkspaceStorageInput {
  return {
    operationId: 'operation-1',
    configurationRevision: 7,
    provider: 'notion',
    teamId: 'team-1',
    projectId: 'project-1',
    workAreaIds: ['work-area-1', 'work-area-2'],
    expectedResourceRevision: 'resource-revision-1',
    credentialHandleId: 'credential-handle-1',
    ...overrides,
  };
}

function successEvidence(
  overrides: Partial<WorkspaceStorageProvisionSuccessEvidence> = {},
): WorkspaceStorageProvisionSuccessEvidence {
  return {
    provider: 'notion',
    resourceKind: 'notion-database',
    resourceFingerprint: 'resource-fingerprint-1',
    schemaRevision: 'schema-revision-1',
    projectionRevision: 'projection-revision-1',
    disposition: 'matched',
    ...overrides,
  };
}

function successOutcome(
  evidence: WorkspaceStorageProvisionSuccessEvidence,
): WorkspaceStorageProvisioningOutcome {
  return {
    ok: true,
    provider: evidence.provider,
    evidence,
    diagnostics: [],
  };
}

function failureOutcome(overrides: {
  readonly provider?: 'notion' | 'obsidian';
  readonly failureCode: WorkspaceStorageProvisionFailureCode;
  readonly phase: WorkspaceStorageProvisionPhase;
  readonly retryable: boolean;
  readonly reconciliationRequired: boolean;
  readonly diagnostics: readonly WorkspaceStorageProvisionDiagnosticCode[];
}): WorkspaceStorageProvisioningOutcome {
  return {
    ok: false,
    provider: overrides.provider ?? 'notion',
    phase: overrides.phase,
    failureCode: overrides.failureCode,
    retryable: overrides.retryable,
    reconciliationRequired: overrides.reconciliationRequired,
    diagnostics: overrides.diagnostics,
  };
}

function receiptId(
  result: Awaited<ReturnType<ReturnType<typeof createUseCase>['conduct']>>,
): string {
  if (!result.ok) throw new Error('Expected a success receipt');
  return result.receipt.receiptId;
}

function digest(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('base64url');
}

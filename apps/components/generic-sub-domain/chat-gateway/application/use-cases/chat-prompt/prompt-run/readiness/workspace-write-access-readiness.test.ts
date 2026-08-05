import { describe, expect, it, vi } from 'vitest';
import type {
  WorkspaceWriteAuthorityPreparationInput,
  WorkspaceWriteAuthorityPreparationResult,
} from '../../../../../domain/prompt-run/workspace-edit/workspace-write-authority.js';
import type { WorkspaceWriteAuthoritySource } from '../../../../ports/outbound/workspace/workspace-write-authority-source.js';
import { WorkspaceWriteAccessReadiness } from './workspace-write-access-readiness.js';

const resolutionInput = Object.freeze({
  requestRefId: 'request-reference-one',
  principal: Object.freeze({
    teamId: 'team-reference-one',
    userId: 'user-reference-one',
  }),
  candidateRoot: '/workspace/project',
  observedAt: 100,
});

const unavailableResult = (
  reasonCode: WorkspaceWriteAuthorityPreparationResult extends infer TResult
    ? TResult extends { status: 'unavailable' }
      ? TResult['reasonCode']
      : never
    : never = 'workspace_write_authority_unavailable',
): WorkspaceWriteAuthorityPreparationResult =>
  Object.freeze({
    phase: 'prepare',
    status: 'unavailable',
    policyVersion: 'workspace-write-authority-v1',
    requestRefId: resolutionInput.requestRefId,
    operation: 'workspace_edit_plan',
    observedAt: resolutionInput.observedAt,
    reasonCode,
  });

const authorizedResult = (
  overrides: {
    readonly requestRefId?: string;
    readonly operation?: string;
    readonly canonicalRoot?: string;
    readonly issuedAt?: number;
    readonly expiresAt?: number;
    readonly revocationState?: string;
    readonly cancellationState?: string;
    readonly consumptionState?: string;
    readonly rootRevision?: string;
    readonly evidenceRefs?: readonly string[];
  } = {},
): WorkspaceWriteAuthorityPreparationResult =>
  Object.freeze({
    phase: 'prepare',
    status: 'authorized',
    policyVersion: 'workspace-write-authority-v1',
    requestRefId: overrides.requestRefId ?? resolutionInput.requestRefId,
    operation: overrides.operation ?? 'workspace_edit_plan',
    root: Object.freeze({
      canonicalRoot: overrides.canonicalRoot ?? resolutionInput.candidateRoot,
      rootVerificationRef: 'wra_5f64941e8fd74f2e',
      rootRevision: overrides.rootRevision ?? 'revision-root-one',
      issuedAt: overrides.issuedAt ?? 90,
      observedAt: resolutionInput.observedAt,
      expiresAt: overrides.expiresAt ?? 110,
    }),
    authority: Object.freeze({
      authorityRevision: 'revision-authority-one',
      revocationRevision: 'revision-revocation-one',
      cancellationRevision: 'revision-cancellation-one',
      consumptionRevision: 'revision-consumption-one',
      issuedAt: overrides.issuedAt ?? 90,
      observedAt: resolutionInput.observedAt,
      expiresAt: overrides.expiresAt ?? 110,
      revocationState: overrides.revocationState ?? 'active',
      cancellationState: overrides.cancellationState ?? 'active',
      consumptionState: overrides.consumptionState ?? 'available',
    }),
    authorizationRef: 'wra_b9b016937d7f42d0',
    requestRunBindingRef: 'wra_51cb92dbd6654671',
    evidenceRefs: Object.freeze([...(overrides.evidenceRefs ?? ['wra_474e691fd9de463f'])]),
  }) as WorkspaceWriteAuthorityPreparationResult;

const verifiedReadOnlyResult = (
  overrides: {
    readonly canonicalRoot?: string;
    readonly issuedAt?: number;
    readonly expiresAt?: number;
  } = {},
): WorkspaceWriteAuthorityPreparationResult =>
  Object.freeze({
    phase: 'prepare',
    status: 'verified_read_only',
    policyVersion: 'workspace-write-authority-v1',
    requestRefId: resolutionInput.requestRefId,
    operation: 'workspace_edit_plan',
    root: Object.freeze({
      canonicalRoot: overrides.canonicalRoot ?? resolutionInput.candidateRoot,
      rootVerificationRef: 'wra_3d64c67cc79d4f86',
      rootRevision: 'revision-root-one',
      issuedAt: overrides.issuedAt ?? 90,
      observedAt: resolutionInput.observedAt,
      expiresAt: overrides.expiresAt ?? 110,
    }),
    evidenceRefs: Object.freeze(['wra_e1e482f9ef6a4a31']),
    reasonCode: 'workspace_write_authority_approval_unsettled',
  });

function sourceReturning(result: unknown): WorkspaceWriteAuthoritySource {
  return {
    prepare: vi.fn(async () => result) as WorkspaceWriteAuthoritySource['prepare'],
    bindRun: vi.fn(),
    consume: vi.fn(),
  };
}

const sourceProvidedReferenceRows = [
  ['report 71 reason reproduction', 'workspace_write_authority_expired'],
  ['report 71 base64 path reproduction', 'L3dvcmtzcGFjZS9wcm9qZWN0'],
  ['report 71 approval reproduction', 'approval_unsettled'],
  ['report 74 truncated path hash', 'wra_e3af8a7251583e76'],
  ['report 74 truncated reason hash', 'wra_0f2112fcdcc3cf1b'],
  ['report 74 reversible path hex', 'wra_2f6162632f646566'],
  ['report 74 reversible request hex', 'wra_6162636431323334'],
  ['report 74 reversible request base64', 'wra_deadbeefdeadbeef'],
  ['report 74 reversible approval hex', 'wra_617070726f766564'],
  ['report 74 reversed identifier concatenation', 'wra_4321dcba8765feeb'],
  ['arbitrary canonical-shape control', 'wra_0123456789abcdef'],
  ['arbitrary non-shaped control', 'caller-authored-reference'],
] as const;

describe('WorkspaceWriteAccessReadiness', () => {
  it('fails closed with deeply immutable unavailable evidence when the source is omitted', async () => {
    const evidence = await WorkspaceWriteAccessReadiness.from().resolve(resolutionInput);

    expect(evidence).toEqual({
      hasWriteAccess: false,
      workspacePath: '/workspace/project',
      source: 'unavailable',
      evidenceRefs: [],
    });
    expect(Object.isFrozen(evidence)).toBe(true);
    expect(Object.isFrozen(evidence.evidenceRefs)).toBe(true);
  });

  it('calls a source exactly once with a frozen exact preparation snapshot', async () => {
    const source = sourceReturning(unavailableResult());

    await WorkspaceWriteAccessReadiness.from({ source }).resolve(resolutionInput);

    expect(source.prepare).toHaveBeenCalledTimes(1);
    const preparation = vi.mocked(source.prepare).mock.calls[0]?.[0];
    expect(preparation).toEqual({
      phase: 'prepare',
      policyVersion: 'workspace-write-authority-v1',
      requestRefId: 'request-reference-one',
      principal: {
        teamId: 'team-reference-one',
        userId: 'user-reference-one',
      },
      operation: 'workspace_edit_plan',
      candidateRoot: '/workspace/project',
      observedAt: 100,
    });
    expect(Object.isFrozen(preparation)).toBe(true);
    expect(Object.isFrozen(preparation?.principal)).toBe(true);
    expect(source.bindRun).not.toHaveBeenCalled();
    expect(source.consume).not.toHaveBeenCalled();
  });

  it.each([
    ['unavailable', unavailableResult()],
    ['authorized', authorizedResult()],
    ['verified_read_only', verifiedReadOnlyResult()],
  ] as const)(
    'maps the %s source status to exact frozen unavailable evidence',
    async (_status, result) => {
      const source = sourceReturning(result);

      const evidence = await WorkspaceWriteAccessReadiness.from({ source }).resolve(
        resolutionInput,
      );

      expect(evidence).toEqual({
        hasWriteAccess: false,
        workspacePath: '/workspace/project',
        source: 'unavailable',
        evidenceRefs: [],
      });
      expect(Object.isFrozen(evidence)).toBe(true);
      expect(Object.isFrozen(evidence.evidenceRefs)).toBe(true);
      expect(source.prepare).toHaveBeenCalledTimes(1);
      expect(source.bindRun).not.toHaveBeenCalled();
      expect(source.consume).not.toHaveBeenCalled();
    },
  );

  it.each(sourceProvidedReferenceRows)(
    'projects no caller-supplied reference for %s',
    async (_label, reference) => {
      const source = sourceReturning(
        authorizedResult({
          evidenceRefs: [reference],
        }),
      );

      const evidence = await WorkspaceWriteAccessReadiness.from({
        source,
      }).resolve(resolutionInput);

      expect(evidence).toEqual({
        hasWriteAccess: false,
        workspacePath: '/workspace/project',
        source: 'unavailable',
        evidenceRefs: [],
      });
      expect(Object.isFrozen(evidence)).toBe(true);
      expect(Object.isFrozen(evidence.evidenceRefs)).toBe(true);
      expect(source.prepare).toHaveBeenCalledTimes(1);
      expect(source.bindRun).not.toHaveBeenCalled();
      expect(source.consume).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['request mismatch', authorizedResult({ requestRefId: 'another-request' })],
    ['operation mismatch', authorizedResult({ operation: 'another_operation' })],
    ['root mismatch', authorizedResult({ canonicalRoot: '/another/root' })],
    ['not yet valid', authorizedResult({ issuedAt: 101 })],
    ['expired', authorizedResult({ expiresAt: 100 })],
    ['revision material missing', authorizedResult({ rootRevision: '' })],
    ['revoked', authorizedResult({ revocationState: 'revoked' })],
    ['cancelled', authorizedResult({ cancellationState: 'cancelled' })],
    ['consumed', authorizedResult({ consumptionState: 'consumed' })],
    ['verified root expired', verifiedReadOnlyResult({ expiresAt: 100 })],
  ])('maps %s material to fixed unavailable evidence', async (_label, result) => {
    const evidence = await WorkspaceWriteAccessReadiness.from({
      source: sourceReturning(result),
    }).resolve(resolutionInput);

    expect(evidence).toEqual({
      hasWriteAccess: false,
      workspacePath: '/workspace/project',
      source: 'unavailable',
      evidenceRefs: [],
    });
  });

  it.each([
    'workspace_write_authority_material_malformed',
    'workspace_write_authority_revision_stale',
    'workspace_write_authority_revoked',
    'workspace_write_authority_cancelled',
    'workspace_write_authority_consumed',
    'workspace_write_authority_run_unbound',
    'workspace_write_authority_run_mismatch',
    'workspace_write_authority_approval_unsettled',
  ] as const)('keeps the source negative state %s unavailable', async reasonCode => {
    const evidence = await WorkspaceWriteAccessReadiness.from({
      source: sourceReturning(unavailableResult(reasonCode)),
    }).resolve(resolutionInput);

    expect(evidence.hasWriteAccess).toBe(false);
    expect(evidence.source).toBe('unavailable');
    expect(evidence.evidenceRefs).toEqual([]);
  });

  it('fails closed on source throws, mutable material, unknown discriminants, accessors, and proxy traps', async () => {
    const thrownSource: WorkspaceWriteAuthoritySource = {
      prepare: vi.fn(async () => {
        throw new Error('private source material');
      }),
      bindRun: vi.fn(),
      consume: vi.fn(),
    };
    const mutableSource = sourceReturning({ ...unavailableResult() });
    const unknownSource = sourceReturning(
      Object.freeze({
        ...unavailableResult(),
        status: 'unexpected',
      }),
    );
    const accessorMaterial = {
      ...unavailableResult(),
    };
    Object.defineProperty(accessorMaterial, 'status', {
      enumerable: true,
      get: () => 'authorized',
    });
    Object.freeze(accessorMaterial);
    const accessorSource = sourceReturning(accessorMaterial);
    const proxySource = sourceReturning(
      new Proxy(
        {},
        {
          ownKeys() {
            throw new Error('trapped');
          },
        },
      ),
    );

    for (const source of [
      thrownSource,
      mutableSource,
      unknownSource,
      accessorSource,
      proxySource,
    ]) {
      await expect(
        WorkspaceWriteAccessReadiness.from({ source }).resolve(resolutionInput),
      ).resolves.toEqual({
        hasWriteAccess: false,
        workspacePath: '/workspace/project',
        source: 'unavailable',
        evidenceRefs: [],
      });
    }
  });

  it('rejects malformed, inherited, accessor-backed, and proxy-trapped inputs before calling the source', async () => {
    const source = sourceReturning(authorizedResult());
    const inherited = Object.create(resolutionInput) as WorkspaceWriteAuthorityPreparationInput;
    const accessorInput = {
      requestRefId: resolutionInput.requestRefId,
      principal: resolutionInput.principal,
      observedAt: resolutionInput.observedAt,
    };
    Object.defineProperty(accessorInput, 'candidateRoot', {
      enumerable: true,
      get: () => resolutionInput.candidateRoot,
    });
    const proxyInput = new Proxy(
      {},
      {
        getOwnPropertyDescriptor() {
          throw new Error('trapped');
        },
      },
    );

    for (const input of [
      inherited,
      accessorInput,
      proxyInput,
      {
        ...resolutionInput,
        requestRefId: ' ',
      },
      {
        ...resolutionInput,
        principal: Object.create(resolutionInput.principal),
      },
    ]) {
      const evidence = await WorkspaceWriteAccessReadiness.from({
        source,
      }).resolve(input as never);
      expect(evidence.hasWriteAccess).toBe(false);
      expect(evidence.source).toBe('unavailable');
    }
    expect(source.prepare).not.toHaveBeenCalled();
  });
});

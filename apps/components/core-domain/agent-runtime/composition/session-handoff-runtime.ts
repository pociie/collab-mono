import type {
  RecordSessionHandoffResumedInput,
  SealSessionHandoffInput,
} from '../application/ports/inbound/manage-session-handoff.js';
import type { SessionHandoffCapsuleDigester } from '../application/ports/outbound/session-handoff-capsule-digester.js';
import type { SessionHandoffContentPort } from '../application/ports/outbound/session-handoff-content-port.js';
import type { SessionHandoffRepository } from '../application/ports/outbound/session-handoff-repository.js';
import type {
  SessionHandoffCanonicalRevalidation,
  SessionHandoffExternalLifecycleEvidencePort,
  SessionHandoffExternalLifecycleObservation,
  SessionHandoffModeShadowEvidencePort,
  SessionHandoffModeShadowObservation,
  SessionHandoffOwnershipSettlementPort,
  SessionHandoffRetrySettlementPort,
  SessionHandoffTargetRevalidationPort,
} from '../application/ports/outbound/session-handoff-runtime-ports.js';
import { ManageSessionHandoffUseCase } from '../application/use-cases/session-handoff/manage-session-handoff-use-case.js';
import {
  MANAGED_HANDOFF_CONTENT_KINDS,
  SESSION_HANDOFF_PRERESUME_OPERATIONS,
  SESSION_HANDOFF_READINESS_CHECKS,
  SessionHandoffInvariantError,
  type ManagedHandoffContentAvailability,
  type ManagedHandoffContentClassification,
  type ManagedHandoffContentEvidence,
  type ManagedHandoffContentKind,
  type SessionHandoffAggregateSnapshot,
  type SessionHandoffResumeReadinessSnapshot,
  type SessionHandoffSha256Digest,
  type SessionHandoffTargetBinding,
} from '../domain/session-handoff/index.js';
import {
  HARNESS_EXECUTION_MODES,
  type HarnessExecutionMode,
} from '../domain/execution-mode/index.js';
import {
  canonicalSessionHandoffJson,
  sha256SessionHandoffDigest,
} from '../adapters/outbound/session-handoff/sha256-session-handoff-capsule-digester.js';

export type SessionHandoffManagedContentMaterial =
  | {
      readonly kind: ManagedHandoffContentKind;
      readonly availability: 'captured';
      readonly classification: ManagedHandoffContentClassification;
      readonly bytes: Uint8Array;
      readonly contentDigest: SessionHandoffSha256Digest;
      readonly accessPolicyRef: string;
      readonly retentionPolicyRef: string;
      readonly capturedAt: string;
    }
  | {
      readonly kind: ManagedHandoffContentKind;
      readonly availability: Exclude<ManagedHandoffContentAvailability, 'captured'>;
      readonly classification: ManagedHandoffContentClassification;
      readonly accessPolicyRef: string;
      readonly retentionPolicyRef: string;
    };

export interface SessionHandoffShadowModeInput {
  readonly mode: HarnessExecutionMode;
  readonly status: 'matched' | 'mismatch' | 'unavailable';
  readonly evidenceRefs: readonly string[];
}

export type SessionHandoffRuntimeCompositionInput =
  | { readonly enabled?: false }
  | {
      readonly enabled: true;
      readonly repository: SessionHandoffRepository;
      readonly digester: SessionHandoffCapsuleDigester;
      readonly content: SessionHandoffContentPort;
      readonly targetRevalidation: SessionHandoffTargetRevalidationPort;
      readonly ownershipSettlement: SessionHandoffOwnershipSettlementPort;
      readonly retrySettlement: SessionHandoffRetrySettlementPort;
      readonly externalLifecycleEvidence?: SessionHandoffExternalLifecycleEvidencePort;
      readonly modeShadowEvidence?: SessionHandoffModeShadowEvidencePort;
    };

export type SessionHandoffAcceptanceBindingResult =
  | {
      readonly status: 'accepted';
      readonly snapshot: SessionHandoffAggregateSnapshot;
      readonly externalObservation: SessionHandoffExternalLifecycleObservation;
    }
  | {
      readonly status: 'human_gate_required';
      readonly humanGateRefs: readonly string[];
      readonly evidenceRefs: readonly string[];
      readonly externalObservation: SessionHandoffExternalLifecycleObservation;
      readonly authorityEffect: 'none';
    };

export type SessionHandoffResumePreparationResult =
  | {
      readonly status: 'report_ready';
      readonly report: SessionHandoffResumeReadinessSnapshot;
      readonly shadowDelivery: SessionHandoffShadowDelivery;
      readonly externalObservation: SessionHandoffExternalLifecycleObservation;
      readonly authorityEffect: 'none';
    }
  | {
      readonly status: 'human_gate_required' | 'ownership_blocked' | 'retry_blocked';
      readonly humanGateRefs: readonly string[];
      readonly evidenceRefs: readonly string[];
      readonly failureCode: string;
      readonly shadowDelivery: SessionHandoffShadowDelivery;
      readonly externalObservation: SessionHandoffExternalLifecycleObservation;
      readonly authorityEffect: 'none';
    };

export type SessionHandoffShadowDelivery =
  | { readonly status: 'disabled'; readonly observedModes: readonly [] }
  | {
      readonly status: 'recorded' | 'failed';
      readonly observedModes: readonly HarnessExecutionMode[];
      readonly failureCodes: readonly string[];
      readonly authorityEffect: 'none';
    };

export interface SessionHandoffRuntime {
  prepareManagedContentEvidence(
    materials: readonly SessionHandoffManagedContentMaterial[],
  ): Promise<readonly ManagedHandoffContentEvidence[]>;
  seal(input: SealSessionHandoffInput): Promise<SessionHandoffAggregateSnapshot>;
  offer(input: {
    readonly handoffId: string;
    readonly capsuleDigest: SessionHandoffSha256Digest;
    readonly deliveryRef: string;
  }): Promise<SessionHandoffAggregateSnapshot>;
  acceptAfterRevalidation(input: {
    readonly handoffId: string;
    readonly capsuleDigest: SessionHandoffSha256Digest;
    readonly target: SessionHandoffTargetBinding;
    readonly recordedAt: string;
    readonly resolvedCapsuleHumanGateRefs: readonly string[];
    readonly resolvedDriftGateRefs?: readonly string[];
  }): Promise<SessionHandoffAcceptanceBindingResult>;
  prepareResume(input: {
    readonly handoffId: string;
    readonly capsuleDigest: SessionHandoffSha256Digest;
    readonly target: SessionHandoffTargetBinding;
    readonly reportId: string;
    readonly evaluatedAt: string;
    readonly shadowModes?: readonly SessionHandoffShadowModeInput[];
    readonly resolvedDriftGateRefs?: readonly string[];
  }): Promise<SessionHandoffResumePreparationResult>;
  recordResumed(input: RecordSessionHandoffResumedInput): Promise<SessionHandoffAggregateSnapshot>;
}

/** Default-off, package-private composition. It does not activate dispatch. */
export function createSessionHandoffRuntime(
  input: SessionHandoffRuntimeCompositionInput = {},
): SessionHandoffRuntime | undefined {
  if (input.enabled !== true) return undefined;
  const manage = new ManageSessionHandoffUseCase(input.repository, input.digester);

  const runtime: SessionHandoffRuntime = {
    async prepareManagedContentEvidence(materials) {
      return prepareManagedContentEvidence(input.content, materials);
    },
    seal: value => manage.seal(value),
    offer: value => manage.offer(value),
    async acceptAfterRevalidation(value) {
      const handoff = await requireHandoff(input.repository, value.handoffId);
      const canonical = await input.targetRevalidation.revalidate({
        handoff,
        target: value.target,
        evaluatedAt: value.recordedAt,
      });
      const external = await observeExternal(
        input.externalLifecycleEvidence,
        handoff,
        value.target,
      );
      const gates = reconciliationGates(canonical, external, handoff, value.target);
      const resolved = new Set(value.resolvedDriftGateRefs ?? []);
      const unresolved = gates.humanGateRefs.filter(ref => !resolved.has(ref));
      if (unresolved.length > 0) {
        return {
          status: 'human_gate_required',
          humanGateRefs: unresolved,
          evidenceRefs: gates.evidenceRefs,
          externalObservation: external,
          authorityEffect: 'none',
        };
      }
      const snapshot = await manage.accept({
        handoffId: value.handoffId,
        capsuleDigest: value.capsuleDigest,
        target: value.target,
        observed: canonical.observed,
        acceptedClaimRefs: handoff.capsule.ownershipClaims.map(claim => claim.claimRef),
        resolvedHumanGateRefs: unique([
          ...value.resolvedCapsuleHumanGateRefs,
          ...(value.resolvedDriftGateRefs ?? []),
        ]),
        recordedAt: value.recordedAt,
      });
      return { status: 'accepted', snapshot, externalObservation: external };
    },
    async prepareResume(value) {
      const handoff = await requireHandoff(input.repository, value.handoffId);
      requireExactCapsuleDigest(handoff, value.capsuleDigest);
      const shadowDelivery = deliverShadow(
        input.modeShadowEvidence,
        value.handoffId,
        value.shadowModes ?? [],
      );
      const acceptedTarget = handoff.acceptance?.target;
      if (
        !acceptedTarget ||
        canonicalSessionHandoffJson(acceptedTarget) !== canonicalSessionHandoffJson(value.target)
      ) {
        const external = await observeExternal(
          input.externalLifecycleEvidence,
          handoff,
          acceptedTarget ?? value.target,
        );
        const discrepancy = {
          kind: 'accepted_target_binding_mismatch',
          expected: acceptedTarget,
          observed: value.target,
        };
        return {
          status: 'human_gate_required',
          humanGateRefs: [
            `human-gate:session-handoff-drift:${sha256SessionHandoffDigest(
              canonicalSessionHandoffJson(discrepancy),
            )}`,
          ],
          evidenceRefs: external.evidenceRefs,
          failureCode: 'accepted_target_binding_mismatch',
          shadowDelivery,
          externalObservation: external,
          authorityEffect: 'none',
        };
      }
      const canonical = await input.targetRevalidation.revalidate({
        handoff,
        target: acceptedTarget,
        evaluatedAt: value.evaluatedAt,
      });
      const external = await observeExternal(
        input.externalLifecycleEvidence,
        handoff,
        acceptedTarget,
      );
      const gates = reconciliationGates(canonical, external, handoff, acceptedTarget);
      const resolved = new Set(value.resolvedDriftGateRefs ?? []);
      const unresolved = gates.humanGateRefs.filter(ref => !resolved.has(ref));
      if (unresolved.length > 0) {
        return {
          status: 'human_gate_required',
          humanGateRefs: unresolved,
          evidenceRefs: gates.evidenceRefs,
          failureCode: 'canonical_external_lifecycle_drift',
          shadowDelivery,
          externalObservation: external,
          authorityEffect: 'none',
        };
      }

      const ownership = await input.ownershipSettlement.settle({
        handoff,
        target: canonical.target,
        recordedAt: value.evaluatedAt,
      });
      if ('failureCode' in ownership) {
        return {
          status: 'ownership_blocked',
          humanGateRefs: [],
          evidenceRefs: ownership.evidenceRefs,
          failureCode: ownership.failureCode,
          shadowDelivery,
          externalObservation: external,
          authorityEffect: 'none',
        };
      }
      const transferred = await manage.transfer({
        handoffId: value.handoffId,
        capsuleDigest: value.capsuleDigest,
        settlements: ownership.settlements,
        recordedAt: value.evaluatedAt,
      });

      const retry = await input.retrySettlement.createNewSessionAttempts({
        handoffId: value.handoffId,
        target: canonical.target,
        pendingAttempts: transferred.capsule.work.pendingAttempts,
        settledTaskRefs: transferred.capsule.work.settledTaskRefs,
      });
      if ('failureCode' in retry) {
        return {
          status: 'retry_blocked',
          humanGateRefs: [],
          evidenceRefs: retry.evidenceRefs,
          failureCode: retry.failureCode,
          shadowDelivery,
          externalObservation: external,
          authorityEffect: 'none',
        };
      }

      const externalReceipts =
        external.status === 'observed' && external.evidenceRefs.length > 0
          ? external.evidenceRefs
          : ['session-handoff:external-control-plane-disabled-or-unavailable'];
      const readinessEvidence = {
        capsule_digest: canonical.receiptRefs.capsuleDigest,
        acceptance_binding: [`session-handoff:acceptance:${value.handoffId}`],
        checkpoint_freshness: canonical.receiptRefs.freshness,
        canonical_projection_reconciled: canonical.receiptRefs.canonicalProjection,
        source_claims_released_or_transfer_authorized: ownership.sourceReceiptRefs,
        target_claims_reacquired: ownership.targetReceiptRefs,
        external_control_plane_reconciled: externalReceipts,
        target_run_recorded: canonical.receiptRefs.targetRun,
      } as const;
      const operationEvidence = [
        canonical.receiptRefs.capsuleDigest,
        canonical.receiptRefs.freshness,
        canonical.receiptRefs.canonicalProjection,
        ownership.sourceReceiptRefs,
        ownership.targetReceiptRefs,
        externalReceipts,
        canonical.receiptRefs.targetRun,
      ] as const;
      const report = await manage.evaluateResumeReadiness({
        handoffId: value.handoffId,
        reportId: value.reportId,
        capsuleDigest: value.capsuleDigest,
        evaluatedAt: value.evaluatedAt,
        targetSessionRef: canonical.target.sessionRef,
        targetRunRef: canonical.target.runRef,
        targetRecoveryEpoch: canonical.target.recoveryEpoch,
        observed: canonical.observed,
        readinessChecks: SESSION_HANDOFF_READINESS_CHECKS.map(code => ({
          code,
          status: readinessEvidence[code].length > 0 ? 'passed' : 'failed',
          evidenceRefs: readinessEvidence[code],
        })),
        operationReceipts: SESSION_HANDOFF_PRERESUME_OPERATIONS.map((kind, index) => ({
          sequence: index + 1,
          kind,
          status: operationEvidence[index]!.length > 0 ? 'passed' : 'failed',
          receiptRefs: operationEvidence[index]!,
        })),
        retryAttempts: retry.retryAttempts,
        reconciledUnknownOutcomeAttemptRefs: retry.reconciledUnknownOutcomeAttemptRefs,
        unresolvedHumanGateRefs: [],
      });
      return {
        status: 'report_ready',
        report,
        shadowDelivery,
        externalObservation: external,
        authorityEffect: 'none',
      };
    },
    recordResumed: value => manage.recordResumed(value),
  };
  return Object.freeze(runtime);
}

async function prepareManagedContentEvidence(
  content: SessionHandoffContentPort,
  materials: readonly SessionHandoffManagedContentMaterial[],
): Promise<readonly ManagedHandoffContentEvidence[]> {
  const byKind = new Map(materials.map(material => [material.kind, material]));
  if (byKind.size !== MANAGED_HANDOFF_CONTENT_KINDS.length || byKind.size !== materials.length) {
    throw new Error('managed_handoff_content_requires_exactly_six_unique_kinds');
  }
  const evidence: ManagedHandoffContentEvidence[] = [];
  for (const kind of MANAGED_HANDOFF_CONTENT_KINDS) {
    const material = byKind.get(kind);
    if (!material) throw new Error(`managed_handoff_content_kind_missing:${kind}`);
    if (material.availability !== 'captured') {
      evidence.push({
        kind,
        availability: material.availability,
        classification: material.classification,
        accessPolicyRef: material.accessPolicyRef,
        retentionPolicyRef: material.retentionPolicyRef,
      });
      continue;
    }
    const stored = await content.store({
      kind,
      classification: material.classification,
      bytes: material.bytes,
      expectedDigest: material.contentDigest,
      accessPolicyRef: material.accessPolicyRef,
      retentionPolicyRef: material.retentionPolicyRef,
      capturedAt: material.capturedAt,
    });
    if ('failureCode' in stored) {
      throw new Error(stored.failureCode);
    }
    evidence.push(stored.evidence);
  }
  return evidence;
}

async function requireHandoff(
  repository: SessionHandoffRepository,
  handoffId: string,
): Promise<SessionHandoffAggregateSnapshot> {
  const handoff = await repository.findById(handoffId);
  if (!handoff) throw new Error(`session_handoff_not_found:${handoffId}`);
  return handoff;
}

function requireExactCapsuleDigest(
  handoff: SessionHandoffAggregateSnapshot,
  capsuleDigest: SessionHandoffSha256Digest,
): void {
  if (!handoff.capsuleDigest || handoff.capsuleDigest !== capsuleDigest) {
    throw new SessionHandoffInvariantError('operation must bind the exact sealed capsule digest');
  }
}

async function observeExternal(
  port: SessionHandoffExternalLifecycleEvidencePort | undefined,
  handoff: SessionHandoffAggregateSnapshot,
  target: SessionHandoffTargetBinding,
): Promise<SessionHandoffExternalLifecycleObservation> {
  if (!port) {
    return {
      status: 'unavailable',
      system: 'external_control_plane',
      reason: 'disabled',
      evidenceRefs: [],
      authorityEffect: 'none',
    };
  }
  try {
    return await port.observe({ handoff, target });
  } catch (error) {
    return {
      status: 'unavailable',
      system: 'external_control_plane',
      reason: error instanceof Error ? error.message : 'observation_failed',
      evidenceRefs: [],
      authorityEffect: 'none',
    };
  }
}

function reconciliationGates(
  canonical: SessionHandoffCanonicalRevalidation,
  external: SessionHandoffExternalLifecycleObservation,
  handoff: SessionHandoffAggregateSnapshot,
  expectedTarget: SessionHandoffTargetBinding,
): { readonly humanGateRefs: readonly string[]; readonly evidenceRefs: readonly string[] } {
  const discrepancies: unknown[] = canonical.unresolvedClaimRefs.map(ref => ({
    kind: 'unresolved_claim',
    ref,
  }));
  if (
    canonicalSessionHandoffJson(canonical.target) !== canonicalSessionHandoffJson(expectedTarget)
  ) {
    discrepancies.push({
      kind: 'target_binding_drift',
      expected: expectedTarget,
      observed: canonical.target,
    });
  }
  const expectedClaims = handoff.capsule.ownershipClaims.map(claim => claim.claimRef).sort();
  const observedClaims = [...canonical.activeClaimRefs].sort();
  if (canonicalSessionHandoffJson(expectedClaims) !== canonicalSessionHandoffJson(observedClaims)) {
    discrepancies.push({
      kind: 'claim_set_drift',
      expected: expectedClaims,
      observed: observedClaims,
    });
  }
  const expectedObserved = {
    checkpointRef: handoff.capsule.checkpoint.checkpointRef,
    canonicalEventOffset: handoff.capsule.checkpoint.canonicalEventOffset,
    sessionRevision: handoff.capsule.checkpoint.sessionRevision,
    projectionRevision: handoff.capsule.checkpoint.projectionRevision,
    stateDigest: handoff.capsule.checkpoint.stateDigest,
    sourceRevision: handoff.capsule.source.sourceRevision,
    preconditionDigest: handoff.capsule.freshness.preconditionDigest,
  };
  if (
    canonicalSessionHandoffJson(canonical.observed) !==
    canonicalSessionHandoffJson(expectedObserved)
  ) {
    discrepancies.push({
      kind: 'checkpoint_freshness_drift',
      expected: expectedObserved,
      observed: canonical.observed,
    });
  }
  if (external.status === 'observed') {
    const canonicalFacts = new Map(
      canonical.lifecycleFacts.map(fact => [fact.factRef, fact.state]),
    );
    const externalFacts = new Map(external.lifecycleFacts.map(fact => [fact.factRef, fact.state]));
    for (const [factRef, state] of canonicalFacts) {
      if (externalFacts.get(factRef) !== state) {
        discrepancies.push({
          kind: 'lifecycle_drift',
          factRef,
          canonical: state,
          external: externalFacts.get(factRef),
        });
      }
    }
    for (const [factRef, state] of externalFacts) {
      if (!canonicalFacts.has(factRef)) {
        discrepancies.push({ kind: 'external_only_fact', factRef, external: state });
      }
    }
  }
  const humanGateRefs = discrepancies.map(
    discrepancy =>
      `human-gate:session-handoff-drift:${sha256SessionHandoffDigest(
        canonicalSessionHandoffJson(discrepancy),
      )}`,
  );
  return {
    humanGateRefs: unique(humanGateRefs),
    evidenceRefs: unique([...canonical.evidenceRefs, ...external.evidenceRefs]),
  };
}

function deliverShadow(
  observer: SessionHandoffModeShadowEvidencePort | undefined,
  handoffId: string,
  inputs: readonly SessionHandoffShadowModeInput[],
): SessionHandoffShadowDelivery {
  if (!observer) return { status: 'disabled', observedModes: [] };
  const byMode = new Map(inputs.map(input => [input.mode, input]));
  const failures: string[] = [];
  const observedModes: HarnessExecutionMode[] = [];
  for (const mode of HARNESS_EXECUTION_MODES) {
    const input = byMode.get(mode);
    const observation: SessionHandoffModeShadowObservation = {
      handoffId,
      mode,
      status: input?.status ?? 'unavailable',
      evidenceRefs: input ? [...input.evidenceRefs] : [],
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      authorityEffect: 'none',
    };
    try {
      observer.observe(observation);
      observedModes.push(mode);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : `shadow_observer_failed:${mode}`);
    }
  }
  return {
    status: failures.length > 0 ? 'failed' : 'recorded',
    observedModes,
    failureCodes: failures,
    authorityEffect: 'none',
  };
}

function unique(values: readonly string[]): readonly string[] {
  return [...new Set(values)];
}

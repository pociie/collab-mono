import { createHash } from 'node:crypto';
import type { DesignImageConcept } from './design-concept-contracts.js';
import type {
  DesignConceptImageCandidateRequest,
  DesignConceptImageGenerationPort,
  ImageAssetMaterializationPort,
  ImageGenerationOperationProjection,
} from './design-image-generation-port.js';
import { runDesignConceptImageGeneration } from './design-image-generation-port.js';
import type {
  DesignImageCancellationEvidence,
  DesignImageGenerationOperation,
  DesignImageOperationCommandResult,
  DesignImageProviderAttempt,
} from './design-image-operation-contracts.js';
import {
  authorizeDesignImageOperation,
  beginDesignImageOperation,
  finalizeDesignImageOperation,
  fingerprintDesignImageRequest,
  readDesignImageCancellationIntent,
  readDesignImageOperationArtifact,
  startDesignImageOperation,
} from './design-image-operation-store.js';
import type { DesignConceptImageGenerationRequest } from './design-image-generation-port.js';
import {
  critiqueDesignImageConcept,
  duplicateDesignImageConceptReason,
} from './design-image-concept-critic.js';
import {
  evaluateDesignImageQualityObservation,
  type DesignImageQualityCriticPort,
} from './design-image-quality-critic-port.js';
import type {
  ImageGenerationGovernanceAuthorization,
  ImageGenerationGovernancePort,
} from './design-image-generation-governance-port.js';

export interface GenerateAndMaterializeDesignImagesResult {
  dispatch: 'executed' | 'replayed' | 'blocked-active';
  operationResult: DesignImageOperationCommandResult;
  projection?: ImageGenerationOperationProjection;
  imageConcepts: DesignImageConcept[];
}

export async function generateAndMaterializeDesignImages(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  idempotencyKey: string;
  request: DesignConceptImageGenerationRequest;
  port: DesignConceptImageGenerationPort;
  materializer: ImageAssetMaterializationPort;
  qualityCritic?: DesignImageQualityCriticPort;
  governance?: ImageGenerationGovernancePort;
  signal: AbortSignal;
  maxImageBytes: number;
  retryOfOperationId?: string;
}): Promise<GenerateAndMaterializeDesignImagesResult> {
  const requestFingerprint = fingerprintDesignImageRequest({
    requestId: input.request.requestId,
    promptProfileVersion: input.request.promptProfileVersion,
    brief: input.request.brief,
    targetSnapshot: input.request.targetSnapshot,
    directions: input.request.directions,
    plan: input.request.plan,
    candidates: input.request.candidates.map(candidate => ({
      candidateId: candidate.candidateId,
      directionId: candidate.directionId,
      promptHash: candidate.promptHash,
      size: candidate.size,
    })),
  });
  const retryScope = await resolveManualRetryScope({
    workspaceRoot: input.workspaceRoot,
    runId: input.runId,
    appId: input.appId,
    request: input.request,
    requestFingerprint,
    retryOfOperationId: input.retryOfOperationId,
  });
  const generationRequest = retryScope.request;
  const begun = await beginDesignImageOperation({
    workspaceRoot: input.workspaceRoot,
    runId: input.runId,
    appId: input.appId,
    operationId: input.request.operationId,
    idempotencyKey: input.idempotencyKey,
    requestId: input.request.requestId,
    requestFingerprint,
    candidateCount: generationRequest.candidates.length,
    retryOfOperationId: input.retryOfOperationId,
  });
  if (begun.status === 'replayed') {
    return {
      dispatch: isTerminal(begun.operation) ? 'replayed' : 'blocked-active',
      operationResult: begun,
      imageConcepts: [],
    };
  }

  if (input.signal.aborted) {
    return terminalWithoutDispatch(
      input,
      begun,
      'cancelled',
      abortReason(input.signal, 'image-generation-cancelled-before-dispatch'),
    );
  }

  const capability = await input.port.capability();
  if (capability.status !== 'available') {
    return terminalWithoutDispatch(input, begun, 'unavailable', capability.reason);
  }
  if (
    capability.quota &&
    capability.quota.unit === 'image' &&
    capability.quota.remaining < generationRequest.candidates.length
  ) {
    return terminalWithoutDispatch(
      input,
      begun,
      'unavailable',
      `image-generation-quota-insufficient: required=${generationRequest.candidates.length}, remaining=${capability.quota.remaining}`,
    );
  }
  const modelId = capability.modelIds[0];
  if (!capability.providerId || !modelId) {
    return terminalWithoutDispatch(
      input,
      begun,
      'unavailable',
      'image-generation-capability-incomplete',
    );
  }
  const qualityCapability = input.qualityCritic
    ? await input.qualityCritic.capability().catch(error => ({
        status: 'unavailable' as const,
        readiness: 'incomplete' as const,
        code: 'provider-not-selected' as const,
        reason: error instanceof Error ? error.message : String(error),
      }))
    : {
        status: 'unavailable' as const,
        readiness: 'disabled' as const,
        code: 'provider-not-selected' as const,
        reason: 'image-quality-critic-not-supplied',
      };
  if (qualityCapability.status === 'unavailable' && qualityCapability.readiness === 'incomplete') {
    return terminalWithoutDispatch(input, begun, 'unavailable', qualityCapability.reason);
  }
  let governanceAuthorization:
    | Extract<ImageGenerationGovernanceAuthorization, { approved: true }>
    | undefined;
  let reservedOperation = begun;
  const generationMetered = capability.billing?.mode === 'metered';
  const criticMetered =
    qualityCapability.status === 'available' && qualityCapability.billing?.mode === 'metered';
  if (generationMetered || criticMetered) {
    const generationCurrency = generationMetered ? capability.billing?.currency?.trim() : undefined;
    const criticCurrency = criticMetered ? qualityCapability.billing?.currency?.trim() : undefined;
    const currency = generationCurrency ?? criticCurrency;
    const unitCostMinor = generationMetered ? capability.billing?.estimatedMinorUnitsPerImage : 0;
    const criticUnitCostMinor = criticMetered
      ? qualityCapability.billing?.estimatedMinorUnitsPerEvaluation
      : undefined;
    if (
      !input.governance ||
      !currency ||
      !Number.isSafeInteger(unitCostMinor) ||
      (unitCostMinor ?? -1) < 0 ||
      (criticMetered &&
        (!Number.isSafeInteger(criticUnitCostMinor) || (criticUnitCostMinor ?? -1) < 0)) ||
      (generationCurrency !== undefined &&
        criticCurrency !== undefined &&
        generationCurrency !== criticCurrency)
    ) {
      return terminalWithoutDispatch(
        input,
        begun,
        'unavailable',
        'image-generation-governance-incomplete: metered providers require an explicit cost quote and governance port',
      );
    }
    const authorization = await input.governance.authorize({
      operationId: begun.operation.id,
      idempotencyKey: input.idempotencyKey,
      providerId: capability.providerId,
      modelId,
      currency,
      unitCostMinor: unitCostMinor!,
      requestedUnitLimit: generationRequest.plan.budget.maxCandidates,
      ...(criticMetered
        ? {
            criticQuote: {
              providerId: qualityCapability.providerId,
              modelId: qualityCapability.modelId,
              unitCostMinor: criticUnitCostMinor!,
              requestedUnitLimit: generationRequest.plan.budget.maxCandidates,
            },
          }
        : {}),
    });
    if (!authorization.approved) {
      return terminalWithoutDispatch(
        input,
        begun,
        'unavailable',
        `image-generation-governance-denied:${authorization.reason}:${authorization.detail}`,
      );
    }
    governanceAuthorization = authorization;
    reservedOperation = await authorizeDesignImageOperation({
      workspaceRoot: input.workspaceRoot,
      runId: input.runId,
      appId: input.appId,
      operationId: begun.operation.id,
      expectedOperationRevision: begun.operation.revision,
      authorizationId: authorization.authorizationId,
      currency: authorization.currency,
      unitCostMinor: authorization.unitCostMinor,
      authorizedMinorUnits: authorization.authorizedMinorUnits,
      unitLimit: authorization.unitLimit,
      critic: authorization.critic,
    });
  }
  if (input.signal.aborted) {
    if (governanceAuthorization) {
      await input.governance!.release({
        authorization: governanceAuthorization,
        reason: abortReason(input.signal, 'image-generation-cancelled-before-dispatch'),
      });
    }
    return terminalWithoutDispatch(
      input,
      reservedOperation,
      'cancelled',
      abortReason(input.signal, 'image-generation-cancelled-before-dispatch'),
      governanceAuthorization
        ? {
            status: 'released',
            consumedUnits: 0,
            criticConsumedUnits: 0,
            settledMinorUnits: 0,
          }
        : undefined,
    );
  }

  let started: DesignImageOperationCommandResult;
  try {
    started = await startDesignImageOperation({
      workspaceRoot: input.workspaceRoot,
      runId: input.runId,
      appId: input.appId,
      operationId: begun.operation.id,
      expectedOperationRevision: reservedOperation.operation.revision,
      providerId: capability.providerId,
      modelId,
    });
  } catch (error) {
    if (governanceAuthorization) {
      await input.governance!.release({
        authorization: governanceAuthorization,
        reason: 'image-generation-operation-start-failed',
      });
    }
    throw error;
  }
  let journaledProviderCandidateStartCount = 0;
  const explicitlyJournaledStarts = new Set<string>();
  const observeGeneratorStart =
    (round: number) =>
    async (event: { candidateId: string }): Promise<void> => {
      if (!governanceAuthorization) return;
      const result = await input.governance!.observeUnit({
        authorization: governanceAuthorization,
        unit: 'generator-candidate',
        unitId: `round:${round}:candidate:${event.candidateId}`,
      });
      if (result === 'recorded') journaledProviderCandidateStartCount += 1;
      explicitlyJournaledStarts.add(`${round}:${event.candidateId}`);
    };
  const journalImplicitGeneratorStarts = async (
    round: number,
    candidateIds: readonly string[],
  ): Promise<void> => {
    if (!governanceAuthorization) return;
    for (const candidateId of candidateIds) {
      if (explicitlyJournaledStarts.has(`${round}:${candidateId}`)) continue;
      const result = await input.governance!.observeUnit({
        authorization: governanceAuthorization,
        unit: 'generator-candidate',
        unitId: `compat-implicit:round:${round}:candidate:${candidateId}`,
      });
      if (result === 'recorded') journaledProviderCandidateStartCount += 1;
    }
  };
  let projection = await runDesignConceptImageGeneration({
    port: input.port,
    request: generationRequest,
    signal: input.signal,
    onCandidateStarted: governanceAuthorization ? observeGeneratorStart(0) : undefined,
  });
  await journalImplicitGeneratorStarts(0, projection.startedCandidateIds);
  let observedProviderCandidateStartCount = projection.startedCandidateIds.length;
  const candidates = new Map(
    generationRequest.candidates.map(candidate => [candidate.candidateId, candidate]),
  );
  const directions = new Map(
    generationRequest.directions.map(direction => [direction.id, direction]),
  );
  const imageConcepts: DesignImageConcept[] = [...retryScope.preservedConcepts];
  let cancellationObserved = projection.state === 'cancelled' || input.signal.aborted;
  cancellationObserved ||= input.signal.aborted;
  let qualityCriticProviderStartCount = 0;
  let qualityEvaluatedCandidateCount = 0;
  let qualityRejectedCandidateCount = 0;
  let qualityCritiqueFailureCount = 0;
  const providerAttempts = new Map<string, DesignImageProviderAttempt>();
  const failuresByCandidate = new Map<string, DesignImageGenerationOperation['failures'][number]>();
  for (const failure of retryScope.carriedFailures) {
    failuresByCandidate.set(failure.candidateId, failure);
  }
  const recordProjectionFailures = (current: ImageGenerationOperationProjection) => {
    for (const failure of current.failures) {
      failuresByCandidate.set(failure.candidateId, failure);
    }
  };
  const recordProviderAttemptEvidence = (
    current: ImageGenerationOperationProjection,
    round: number,
  ) => {
    for (const receipt of current.succeededReceipts) {
      providerAttempts.set(`${round}:${receipt.candidateId}`, {
        candidateId: receipt.candidateId,
        directionId: receipt.directionId,
        providerId: receipt.providerId,
        modelId: receipt.modelId,
        round,
        outcome: 'succeeded',
        attemptCount: receipt.attemptCount ?? 1,
        ...(receipt.providerRequestId ? { providerRequestId: receipt.providerRequestId } : {}),
      });
    }
    for (const failure of current.failures) {
      providerAttempts.set(`${round}:${failure.candidateId}`, {
        candidateId: failure.candidateId,
        directionId: failure.directionId,
        providerId: capability.providerId!,
        modelId,
        round,
        outcome: 'failed',
        attemptCount: failure.attemptCount ?? 1,
        retryable: failure.retryable,
        ...(failure.providerRequestId ? { providerRequestId: failure.providerRequestId } : {}),
        ...(failure.failureCode ? { failureCode: failure.failureCode } : {}),
      });
    }
  };
  recordProjectionFailures(projection);
  recordProviderAttemptEvidence(projection, 0);

  const materializeProjection = async (
    current: ImageGenerationOperationProjection,
    regenerationRound: number,
  ) => {
    for (const receipt of current.succeededReceipts) {
      if (input.signal.aborted) {
        cancellationObserved = true;
        break;
      }
      const candidate = candidates.get(receipt.candidateId);
      if (!candidate || candidate.directionId !== receipt.directionId) {
        failuresByCandidate.set(receipt.candidateId, {
          candidateId: receipt.candidateId,
          directionId: receipt.directionId,
          reason: 'provider receipt does not match a planned image candidate',
          retryable: false,
        });
        continue;
      }
      try {
        const materialized = await input.materializer.materialize({
          receipt,
          requestId: generationRequest.requestId,
          promptProfileVersion: generationRequest.promptProfileVersion,
          title: candidate.title,
          rationale: candidate.rationale,
          altDescription: candidate.altDescription,
          maxBytes: input.maxImageBytes,
        });
        if (input.signal.aborted) {
          cancellationObserved = true;
          await discardMaterializedConcept(
            input.materializer,
            materialized,
            abortReason(input.signal, 'image-generation-cancelled-after-materialization'),
          );
          break;
        }
        const critique = critiqueDesignImageConcept({
          concept: materialized,
          direction: directions.get(materialized.directionId),
        });
        let concept: DesignImageConcept = {
          ...materialized,
          generationPrompt: {
            profileVersion: generationRequest.promptProfileVersion,
            promptHash: candidate.promptHash,
          },
          critique: {
            ...critique,
            deduplicationDisposition: 'accepted',
          },
        };
        const duplicateReason = duplicateDesignImageConceptReason({
          candidate: concept,
          candidateDirection: directions.get(concept.directionId),
          accepted: imageConcepts,
          directions,
        });
        if (duplicateReason) {
          if (
            !duplicateReason.startsWith('duplicate-image-content:') &&
            input.materializer.discard
          ) {
            await input.materializer.discard({
              concept,
              reason: duplicateReason,
            });
          }
          failuresByCandidate.set(receipt.candidateId, {
            candidateId: receipt.candidateId,
            directionId: receipt.directionId,
            reason:
              regenerationRound > 0
                ? `${duplicateReason}:after-regeneration-${regenerationRound}`
                : duplicateReason,
            retryable: true,
          });
          continue;
        }
        if (
          qualityCapability.status === 'available' &&
          input.qualityCritic &&
          generationRequest.brief
        ) {
          if (input.signal.aborted) {
            cancellationObserved = true;
            await discardMaterializedConcept(
              input.materializer,
              concept,
              abortReason(input.signal, 'image-generation-cancelled-before-quality-check'),
            );
            break;
          }
          try {
            const quality = evaluateDesignImageQualityObservation({
              observation: await input.qualityCritic.critique(
                {
                  brief: generationRequest.brief,
                  direction: directions.get(concept.directionId) ?? missingDirection(concept),
                  targetSnapshot: generationRequest.targetSnapshot,
                  concept,
                },
                input.signal,
                async () => {
                  if (governanceAuthorization?.critic) {
                    const result = await input.governance!.observeUnit({
                      authorization: governanceAuthorization,
                      unit: 'vision-critic-evaluation',
                      unitId: `round:${regenerationRound}:candidate:${receipt.candidateId}`,
                    });
                    if (result === 'recorded') qualityCriticProviderStartCount += 1;
                    return;
                  }
                  qualityCriticProviderStartCount += 1;
                },
              ),
            });
            if (input.signal.aborted) {
              cancellationObserved = true;
              await discardMaterializedConcept(
                input.materializer,
                concept,
                abortReason(input.signal, 'image-generation-cancelled-after-quality-check'),
              );
              break;
            }
            qualityEvaluatedCandidateCount += 1;
            if (quality.disposition === 'regenerate') {
              qualityRejectedCandidateCount += 1;
              if (input.materializer.discard) {
                await input.materializer.discard({
                  concept,
                  reason: `image-quality-rejected:${quality.rejectedCriteria.join(',')}`,
                });
              }
              failuresByCandidate.set(receipt.candidateId, {
                candidateId: receipt.candidateId,
                directionId: receipt.directionId,
                reason: qualityFailureReason(quality),
                retryable: true,
              });
              continue;
            }
            concept = {
              ...concept,
              critique: {
                ...concept.critique!,
                quality: {
                  ...quality,
                  disposition: 'accepted',
                  rejectedCriteria: [],
                },
              },
            };
          } catch (error) {
            if (input.signal.aborted) {
              cancellationObserved = true;
              await discardMaterializedConcept(
                input.materializer,
                concept,
                abortReason(input.signal, 'image-generation-cancelled-during-quality-check'),
              );
              break;
            }
            qualityCritiqueFailureCount += 1;
            const reason = `image-quality-critic-failed:${
              error instanceof Error ? error.message : String(error)
            }`;
            if (input.materializer.discard) {
              await input.materializer.discard({ concept, reason });
            }
            failuresByCandidate.set(receipt.candidateId, {
              candidateId: receipt.candidateId,
              directionId: receipt.directionId,
              reason,
              retryable: true,
            });
            continue;
          }
        }
        if (input.signal.aborted) {
          cancellationObserved = true;
          await discardMaterializedConcept(
            input.materializer,
            concept,
            abortReason(input.signal, 'image-generation-cancelled-before-acceptance'),
          );
          break;
        }
        failuresByCandidate.delete(receipt.candidateId);
        imageConcepts.push(concept);
      } catch (error) {
        if (input.signal.aborted) {
          cancellationObserved = true;
          break;
        }
        failuresByCandidate.set(receipt.candidateId, {
          candidateId: receipt.candidateId,
          directionId: receipt.directionId,
          reason: error instanceof Error ? error.message : String(error),
          retryable: false,
        });
      }
    }
  };
  await materializeProjection(projection, 0);
  cancellationObserved ||= input.signal.aborted;

  let regenerationRounds = 0;
  let regeneratedCandidateCount = 0;
  const providerBudget = Math.max(
    0,
    Math.min(
      generationRequest.plan.budget.maxCandidates,
      capability.quota?.unit === 'image'
        ? capability.quota.remaining
        : generationRequest.plan.budget.maxCandidates,
    ) - generationRequest.candidates.length,
  );
  const regenerationCandidates =
    projection.state === 'cancelled' ||
    projection.state === 'unavailable' ||
    cancellationObserved ||
    input.signal.aborted
      ? []
      : generationRequest.candidates
          .filter(candidate => failuresByCandidate.get(candidate.candidateId)?.retryable)
          .slice(0, providerBudget);
  if (
    regenerationCandidates.length > 0 &&
    generationRequest.plan.budget.maxRegenerationRounds > 0
  ) {
    regenerationRounds = 1;
    regeneratedCandidateCount = regenerationCandidates.length;
    const regenerated = regenerationCandidates.map(candidate =>
      regeneratedCandidate(
        candidate,
        imageConcepts,
        failuresByCandidate.get(candidate.candidateId)?.reason,
      ),
    );
    const regenerationRequest: DesignConceptImageGenerationRequest = {
      ...generationRequest,
      plan: {
        ...generationRequest.plan,
        targetCount: regenerated.length,
        batchSize: Math.min(generationRequest.plan.batchSize, regenerated.length),
      },
      candidates: regenerated,
    };
    projection = await runDesignConceptImageGeneration({
      port: input.port,
      request: regenerationRequest,
      signal: input.signal,
      onCandidateStarted: governanceAuthorization
        ? observeGeneratorStart(regenerationRounds)
        : undefined,
    });
    await journalImplicitGeneratorStarts(regenerationRounds, projection.startedCandidateIds);
    observedProviderCandidateStartCount += projection.startedCandidateIds.length;
    recordProjectionFailures(projection);
    recordProviderAttemptEvidence(projection, regenerationRounds);
    await materializeProjection(projection, regenerationRounds);
    cancellationObserved ||= projection.state === 'cancelled' || input.signal.aborted;
  }

  const failures = [...failuresByCandidate.values()];
  const terminalState = terminalStateFor(
    projection,
    imageConcepts.length,
    failures.length,
    cancellationObserved || input.signal.aborted,
  );
  const providerCandidateDispatchCount = governanceAuthorization
    ? journaledProviderCandidateStartCount
    : observedProviderCandidateStartCount;
  if (governanceAuthorization) {
    await input.governance!.settle({
      authorization: governanceAuthorization,
      consumedUnits: providerCandidateDispatchCount,
      criticConsumedUnits: governanceAuthorization.critic ? qualityCriticProviderStartCount : 0,
    });
  }
  const cancellation =
    terminalState === 'cancelled'
      ? await cancellationEvidenceFor({
          workspaceRoot: input.workspaceRoot,
          runId: input.runId,
          appId: input.appId,
          operationId: started.operation.id,
          reason: abortReason(input.signal, projection.reason ?? 'image-generation-cancelled'),
          signal: input.signal,
          providerCandidateDispatchCount,
          settlement: governanceAuthorization ? 'settled-observed-units' : 'not-authorized',
        })
      : undefined;
  const finalized = await finalizeDesignImageOperation({
    workspaceRoot: input.workspaceRoot,
    runId: input.runId,
    appId: input.appId,
    operationId: started.operation.id,
    expectedOperationRevision: started.operation.revision,
    state: terminalState,
    imageConcepts,
    failures,
    providerAttempts: [...providerAttempts.values()],
    reason:
      terminalState === 'cancelled'
        ? abortReason(input.signal, projection.reason ?? 'image-generation-cancelled')
        : projection.reason,
    regeneratedCandidateCount,
    regenerationRounds,
    providerCandidateDispatchCount,
    qualityCriticProviderStartCount,
    qualityEvaluatedCandidateCount,
    qualityRejectedCandidateCount,
    qualityCritiqueFailureCount,
    cancellation,
    governanceSettlement: governanceAuthorization
      ? {
          status: 'settled',
          consumedUnits: providerCandidateDispatchCount,
          criticConsumedUnits: governanceAuthorization.critic ? qualityCriticProviderStartCount : 0,
          settledMinorUnits:
            providerCandidateDispatchCount * governanceAuthorization.unitCostMinor +
            qualityCriticProviderStartCount * (governanceAuthorization.critic?.unitCostMinor ?? 0),
        }
      : undefined,
  });
  return {
    dispatch: 'executed',
    operationResult: finalized,
    projection,
    imageConcepts,
  };
}

async function resolveManualRetryScope(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  request: DesignConceptImageGenerationRequest;
  requestFingerprint: `sha256:${string}`;
  retryOfOperationId?: string;
}): Promise<{
  request: DesignConceptImageGenerationRequest;
  preservedConcepts: DesignImageConcept[];
  carriedFailures: DesignImageGenerationOperation['failures'];
}> {
  if (!input.retryOfOperationId) {
    return { request: input.request, preservedConcepts: [], carriedFailures: [] };
  }
  const artifact = await readDesignImageOperationArtifact(input);
  const previous = artifact.operations.find(operation => operation.id === input.retryOfOperationId);
  if (!previous || !['partial', 'failed', 'cancelled', 'unavailable'].includes(previous.state)) {
    throw new Error(
      `image operation retry requires a partial, failed, cancelled, or unavailable predecessor: ${input.retryOfOperationId}`,
    );
  }
  if (previous.requestFingerprint !== input.requestFingerprint) {
    throw new Error(`image operation retry fingerprint mismatch: ${input.retryOfOperationId}`);
  }

  const preservedConcepts = previous.imageConcepts;
  const acceptedIds = new Set(preservedConcepts.map(concept => concept.id));
  const retryableFailureIds = new Set(
    previous.failures.filter(failure => failure.retryable).map(failure => failure.candidateId),
  );
  const retryAllMissing =
    previous.state === 'cancelled' ||
    previous.state === 'unavailable' ||
    (previous.state === 'failed' && previous.failures.length === 0);
  const candidates = input.request.candidates.filter(
    candidate =>
      !acceptedIds.has(candidate.candidateId) &&
      (retryAllMissing || retryableFailureIds.has(candidate.candidateId)),
  );
  if (candidates.length === 0) {
    throw new Error(
      `image operation retry has no retryable missing candidates: ${input.retryOfOperationId}`,
    );
  }
  const retriedIds = new Set(candidates.map(candidate => candidate.candidateId));
  return {
    request: {
      ...input.request,
      candidates,
      plan: {
        ...input.request.plan,
        targetCount: candidates.length,
        batchSize: Math.min(input.request.plan.batchSize, candidates.length),
        budget: {
          maxCandidates: candidates.length,
          maxRegenerationRounds: input.request.plan.budget.maxRegenerationRounds,
        },
      },
    },
    preservedConcepts,
    carriedFailures: previous.failures.filter(failure => !retriedIds.has(failure.candidateId)),
  };
}

function regeneratedCandidate(
  candidate: DesignConceptImageCandidateRequest,
  accepted: readonly DesignImageConcept[],
  rejectionReason?: string,
): DesignConceptImageCandidateRequest {
  const prompt = [
    candidate.prompt,
    '',
    'BOUNDED_REGENERATION_ROUND_1',
    'The prior result for this slot was missing, failed transiently, or was too similar to another accepted result.',
    'Generate a substantially different visual solution while preserving the same product data, target, accessibility, and direction intent.',
    'Differentiate information hierarchy, spatial composition, chart grammar, and interaction implication; a palette-only change is insufficient.',
    `Already accepted directions to avoid copying: ${accepted
      .map(concept => `${concept.directionId}: ${concept.title}`)
      .join(' | ')}`,
    rejectionReason
      ? `Specific rejected-result evidence to correct: ${rejectionReason.slice(0, 900)}`
      : '',
  ].join('\n');
  return {
    ...candidate,
    prompt,
    promptHash: `sha256:${createHash('sha256').update(prompt).digest('hex')}`,
  };
}

function missingDirection(concept: DesignImageConcept): never {
  throw new Error(`image quality critic direction not found: ${concept.directionId}`);
}

function qualityFailureReason(
  quality: ReturnType<typeof evaluateDesignImageQualityObservation>,
): string {
  return [
    `image-quality-rejected:${quality.rejectedCriteria.join(',')}`,
    `overall=${quality.overallScore}`,
    `guidance=${quality.regenerationGuidance.replace(/\s+/gu, ' ').slice(0, 600)}`,
  ].join(';');
}

function abortReason(signal: AbortSignal, fallback: string): string {
  return typeof signal.reason === 'string' && signal.reason.trim() ? signal.reason : fallback;
}

async function terminalWithoutDispatch(
  input: {
    workspaceRoot: string;
    runId: string;
    appId: string;
    signal?: AbortSignal;
  },
  begun: DesignImageOperationCommandResult,
  state: 'failed' | 'cancelled' | 'unavailable',
  reason?: string,
  governanceSettlement?: {
    status: 'settled' | 'released';
    consumedUnits: number;
    criticConsumedUnits?: number;
    settledMinorUnits: number;
  },
): Promise<GenerateAndMaterializeDesignImagesResult> {
  const cancellation =
    state === 'cancelled'
      ? await cancellationEvidenceFor({
          workspaceRoot: input.workspaceRoot,
          runId: input.runId,
          appId: input.appId,
          operationId: begun.operation.id,
          reason: reason ?? 'image-generation-cancelled-before-dispatch',
          signal: input.signal,
          providerCandidateDispatchCount: 0,
          settlement: governanceSettlement?.status === 'released' ? 'released' : 'not-authorized',
        })
      : undefined;
  const finalized = await finalizeDesignImageOperation({
    workspaceRoot: input.workspaceRoot,
    runId: input.runId,
    appId: input.appId,
    operationId: begun.operation.id,
    expectedOperationRevision: begun.operation.revision,
    state,
    reason,
    cancellation,
    governanceSettlement,
  });
  return {
    dispatch: 'executed',
    operationResult: finalized,
    imageConcepts: [],
  };
}

async function cancellationEvidenceFor(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
  operationId: string;
  reason: string;
  signal?: AbortSignal;
  providerCandidateDispatchCount: number;
  settlement: DesignImageCancellationEvidence['settlement'];
}): Promise<DesignImageCancellationEvidence> {
  const intent = await readDesignImageCancellationIntent({
    workspaceRoot: input.workspaceRoot,
    runId: input.runId,
    appId: input.appId,
    operationId: input.operationId,
  });
  const reason = intent?.reason ?? input.reason;
  return {
    operationId: input.operationId,
    reason,
    requestedAt: intent?.requestedAt ?? new Date().toISOString(),
    origin: intent
      ? 'user'
      : reason.includes('timeout')
        ? 'timeout'
        : input.signal?.aborted
          ? 'user'
          : 'provider',
    runtimeAbortObserved: input.signal?.aborted ?? false,
    providerCompletion:
      input.providerCandidateDispatchCount === 0
        ? 'not-dispatched'
        : input.signal?.aborted
          ? 'uncertain-after-abort'
          : 'completed-before-cancel',
    settlement: input.settlement,
  };
}

function terminalStateFor(
  projection: ImageGenerationOperationProjection,
  imageCount: number,
  failureCount: number,
  cancellationObserved = false,
): 'partial' | 'completed' | 'failed' | 'cancelled' | 'unavailable' {
  if (cancellationObserved || projection.state === 'cancelled') return 'cancelled';
  if (projection.state === 'unavailable') return 'unavailable';
  if (imageCount > 0 && failureCount === 0) return 'completed';
  if (imageCount > 0) return 'partial';
  return 'failed';
}

async function discardMaterializedConcept(
  materializer: ImageAssetMaterializationPort,
  concept: DesignImageConcept,
  reason: string,
): Promise<void> {
  if (!materializer.discard) return;
  await materializer.discard({ concept, reason });
}

function isTerminal(operation: DesignImageGenerationOperation): boolean {
  return ['partial', 'completed', 'failed', 'cancelled', 'unavailable'].includes(operation.state);
}

import type { DecideConversationPurpose } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type {
  CloseRuntimeRouteSession,
  DeriveRuntimeExecutionProfile,
  OpenRuntimeRouteSession,
  RuntimeModeModelPreparationInput,
  RuntimeRouteSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { TeamModelSettingsReader } from '../../../../ports/outbound/model-settings/team-model-settings.js';
import type {
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeBindingSeedIssuer,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type {
  OrchestratorRun,
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type { OrchestratorRunCreator } from '../../../../ports/outbound/run/run-state-collaboration.js';
import { gatewayReferenceId } from '../../support/gateway-reference-id.js';
import type { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import type { PromptRunShadowModeBindingLifetimeOwner } from '../lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import type { PromptRunFailurePublication } from '../failure/prompt-run-failure-response.js';
import type { PromptRunCommunicationDirectExecution } from './prompt-run-communication-direct-execution.js';
import type {
  PreparedPromptRunCommunicationModel,
  PromptRunCommunicationModelPreparation,
  PromptRunCommunicationTranscript,
} from './prompt-run-communication-model-preparation.js';

const FAILURE_MESSAGE = 'Communication model execution failed.';
const CANDIDATE_REQUEST_REF_ID = 'communication-activation-candidate';
const POLICY_VERSION = 'runtime-mode-policy-v1';
const EMPTY = Object.freeze([]);
const TASK_STATUSES: readonly string[] = Object.freeze([
  'queued',
  'running',
  'completed',
  'failed',
]);
const COMMUNICATION_PROFILE: RuntimeModeModelPreparationInput['profile'] = Object.freeze({
  execution: Object.freeze({
    policyVersion: POLICY_VERSION,
    mode: 'communication',
    modelTier: 'small',
    reasoningEffort: 'low',
    workflow: 'direct',
    workspaceRequirement: 'none',
    capabilityRequests: EMPTY,
    budget: Object.freeze({
      contextTokenBudget: 8_000,
      costBudget: 1,
      workerBudget: 0,
      retryBudget: 0,
      loopBudget: 0,
      parallelismBudget: 1,
    }),
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  }),
  workstreams: EMPTY,
  enforcementPosture: 'enforced',
  workspace: Object.freeze({ status: 'not_requested' }),
  capabilityDecision: Object.freeze({
    decision: 'allow',
    allowedCapabilityIds: EMPTY,
    degradedCapabilityIds: EMPTY,
    deniedCapabilityIds: EMPTY,
    requiredActions: EMPTY,
    zeroGrant: true,
  }),
  zeroGrant: true,
  hardSafety: 'preserved',
  finalEdgeEnforcement: 'required',
});

declare const communicationCommitmentBrand: unique symbol;

export interface PromptRunCommunicationActivationCommitment {
  readonly [communicationCommitmentBrand]: true;
}

interface CommittedMaterial {
  readonly request: SubmitPromptRequest;
  readonly requestRef: PromptRunRequestRef;
  readonly bindingRequestRefId: string;
  readonly profile: RuntimeModeModelPreparationInput['profile'];
  readonly transcript: PromptRunCommunicationTranscript;
  readonly bindingSeed: PromptRunShadowModeBindingSeed;
}

export interface PromptRunCommunicationActivationDependencies {
  readonly decideConversationPurpose: DecideConversationPurpose;
  readonly deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile;
  readonly seedIssuer: PromptRunShadowModeBindingSeedIssuer;
  readonly bindingLifetime: PromptRunShadowModeBindingLifetimeOwner;
  readonly teamModelSettingsReader: TeamModelSettingsReader;
  readonly modelPreparation: PromptRunCommunicationModelPreparation;
  readonly openRuntimeRouteSession: OpenRuntimeRouteSession;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  readonly runs: OrchestratorRunCreator;
  readonly failureResponse: { publish(input: PromptRunFailurePublication): unknown };
  readonly directExecutionFor: (
    client: ChatPromptClientConnectionPort,
  ) => PromptRunCommunicationDirectExecution;
  readonly requestId?: () => string;
  readonly now?: () => number;
}

export class PromptRunCommunicationActivation {
  private readonly commitments = new WeakMap<
    PromptRunCommunicationActivationCommitment,
    CommittedMaterial
  >();
  private readonly requestId: () => string;
  private readonly now: () => number;

  private constructor(private readonly dependencies: PromptRunCommunicationActivationDependencies) {
    this.requestId = dependencies.requestId ?? (() => gatewayReferenceId('req'));
    this.now = dependencies.now ?? Date.now;
  }

  static from(
    dependencies: PromptRunCommunicationActivationDependencies,
  ): PromptRunCommunicationActivation {
    return new PromptRunCommunicationActivation(dependencies);
  }

  commit(input: {
    readonly request: SubmitPromptRequest;
  }): PromptRunCommunicationActivationCommitment | undefined {
    try {
      const request = requestFrom(input?.request);
      if (!request) return undefined;
      const correlationId = request.requestRef?.id ?? CANDIDATE_REQUEST_REF_ID;
      const purpose = purposeFrom(
        this.dependencies.decideConversationPurpose.conduct({
          content: request.content,
          requestRefId: correlationId,
          ...(request.taskRef === undefined ? {} : { taskRefId: request.taskRef.id }),
        }),
        correlationId,
      );
      if (!purpose) return undefined;
      const derived = this.dependencies.deriveRuntimeExecutionProfile.conduct({
        mode: 'communication',
        workstreams: [],
        capabilityRequests: [],
        workspace: { status: 'not_requested' },
        enforcementPosture: 'enforced',
      });
      if (!isExactCommunicationProfile(derived)) return undefined;
      const bindingRequestRefId = bindingRequestRefIdFrom(this.requestId());
      const requestRef = request.requestRef ?? requestRefFrom(bindingRequestRefId, request.content);

      const commitment = Object.freeze({}) as PromptRunCommunicationActivationCommitment;
      this.commitments.set(
        commitment,
        Object.freeze({
          request,
          requestRef,
          bindingRequestRefId,
          profile: COMMUNICATION_PROFILE,
          transcript: transcriptFrom(request),
          bindingSeed: bindingSeedFrom(purpose.evidence),
        }),
      );
      return commitment;
    } catch {
      return undefined;
    }
  }

  async executeCommitted(input: {
    readonly client: ChatPromptClientConnectionPort;
    readonly commitment: PromptRunCommunicationActivationCommitment;
    readonly continuableRequests: ContinuablePromptRequests;
  }): Promise<void> {
    const committed = this.claim(input.commitment);
    if (!committed) return;
    const requestRef = committed.requestRef;
    let candidate: object | undefined;
    let attachedAttemptCancellation: { cancelAttempt(): void } | undefined;
    let runtimeRouteSession: RuntimeRouteSession | undefined;
    let orchestratorRun: OrchestratorRun | undefined;
    let delegated = false;
    let attached = false;

    try {
      input.continuableRequests.remember({
        requestRef,
        request: committed.request,
      });
      const seedReceipt = this.dependencies.seedIssuer.issue(committed.bindingSeed);
      const staged = this.dependencies.bindingLifetime.stageOpeningSeed({
        requestRefId: committed.bindingRequestRefId,
        ...(committed.request.taskRef === undefined
          ? {}
          : { taskRefId: committed.request.taskRef.id }),
        seedReceipt,
      });
      switch (staged.status) {
        case 'completed':
          break;
        default:
          throw new Error(FAILURE_MESSAGE);
      }
      const candidateResult = this.dependencies.bindingLifetime.createCandidate({
        requestRefId: committed.bindingRequestRefId,
        ...(committed.request.taskRef === undefined
          ? {}
          : { taskRefId: committed.request.taskRef.id }),
        claimedPrincipal: {
          connectionId: input.client.id,
          claimedTeamId: committed.request.teamId,
          claimedUserId: committed.request.userId,
        },
        expiresAt: this.now() + 300_000,
      });
      switch (candidateResult.status) {
        case 'completed':
          break;
        default:
          throw new Error(FAILURE_MESSAGE);
      }
      candidate = candidateResult.value;

      const settings = await this.dependencies.teamModelSettingsReader.read(
        committed.request.teamId,
        committed.request.userId,
      );
      const prepared = this.dependencies.modelPreparation.prepare({
        profile: committed.profile,
        modelProviders: settings.modelProviders,
        modelAuth: settings.modelAuth,
        transcript: committed.transcript,
      });
      if (prepared.status !== 'ready') throw new Error(FAILURE_MESSAGE);

      runtimeRouteSession = this.dependencies.openRuntimeRouteSession.open();
      orchestratorRun = this.dependencies.runs.createOrchestratorRun(input.client, {
        requestRef,
        ...(committed.request.taskRef === undefined ? {} : { taskRef: committed.request.taskRef }),
        content: committed.request.content,
        contextRefs: [],
      });
      const attachment = this.dependencies.bindingLifetime.attach({
        candidate: candidate as never,
        persistedOrchestratorRunId: orchestratorRun.id,
      });
      switch (attachment.status) {
        case 'completed':
          break;
        default:
          throw new Error(FAILURE_MESSAGE);
      }
      attached = true;
      attachedAttemptCancellation = attachment.value.attemptCancellation;

      const execution = this.dependencies.directExecutionFor(input.client);
      delegated = true;
      await execution.execute({
        client: input.client,
        requestRef,
        ...(committed.request.taskRef === undefined ? {} : { taskRef: committed.request.taskRef }),
        orchestratorRun,
        runtimeRouteSession,
        preparedModel: prepared as PreparedPromptRunCommunicationModel,
        attemptCancellation: attachedAttemptCancellation as never,
      });
    } catch {
      if (!delegated) {
        try {
          attachedAttemptCancellation?.cancelAttempt();
        } catch {
          // Terminal failure still owns the persisted run and binding cleanup.
        }
        if (runtimeRouteSession) {
          try {
            this.dependencies.closeRuntimeRouteSession.close(runtimeRouteSession);
          } catch {
            // The effective lane is terminal even if best-effort cleanup rejects.
          }
        }
        this.publishFailure(input.client, requestRef, committed.request, orchestratorRun);
      }
    } finally {
      if (candidate && !attached) {
        try {
          this.dependencies.bindingLifetime.discard(candidate as never);
        } catch {
          // Candidate cleanup cannot reopen the legacy path.
        }
      }
    }
  }

  private claim(
    commitment: PromptRunCommunicationActivationCommitment,
  ): CommittedMaterial | undefined {
    try {
      const material = this.commitments.get(commitment);
      if (!material) return undefined;
      this.commitments.delete(commitment);
      return material;
    } catch {
      return undefined;
    }
  }

  private publishFailure(
    client: ChatPromptClientConnectionPort,
    requestRef: PromptRunRequestRef,
    request: SubmitPromptRequest,
    orchestratorRun: OrchestratorRun | undefined,
  ): void {
    try {
      this.dependencies.failureResponse.publish({
        client,
        error: new Error(FAILURE_MESSAGE),
        requestRef,
        ...(request.taskRef === undefined ? {} : { taskRef: request.taskRef }),
        ...(orchestratorRun === undefined ? {} : { orchestratorRun }),
      });
    } catch {
      // Failure publication is best effort and never permits legacy replay.
    }
  }
}

function requestFrom(value: unknown): SubmitPromptRequest | undefined {
  const record = dataRecord(
    value,
    ['teamId', 'userId', 'content', 'history'],
    [
      'providerId',
      'model',
      'reasoningEffort',
      'attachments',
      'contextRefs',
      'workspacePath',
      'requestRef',
      'taskRef',
    ],
  );
  if (!record) return undefined;
  if (
    !boundedText(record.teamId, 256) ||
    !boundedText(record.userId, 256) ||
    !boundedText(record.content, 8_001) ||
    record.workspacePath !== undefined ||
    !emptyOptionalArray(record.attachments) ||
    !emptyOptionalArray(record.contextRefs)
  ) {
    return undefined;
  }
  const history = historyFrom(record.history);
  if (!history) return undefined;
  const requestRef =
    record.requestRef === undefined ? undefined : requestRefSnapshot(record.requestRef);
  if (record.requestRef !== undefined && !requestRef) return undefined;
  const taskRef = record.taskRef === undefined ? undefined : taskRefSnapshot(record.taskRef);
  if (record.taskRef !== undefined && !taskRef) return undefined;
  if (
    (record.providerId !== undefined && !boundedText(record.providerId, 256)) ||
    (record.model !== undefined && !boundedText(record.model, 256)) ||
    (record.reasoningEffort !== undefined &&
      record.reasoningEffort !== 'low' &&
      record.reasoningEffort !== 'medium' &&
      record.reasoningEffort !== 'high')
  ) {
    return undefined;
  }
  return Object.freeze({
    teamId: record.teamId,
    userId: record.userId,
    content: record.content,
    ...(record.providerId === undefined ? {} : { providerId: record.providerId }),
    ...(record.model === undefined ? {} : { model: record.model }),
    ...(record.reasoningEffort === undefined ? {} : { reasoningEffort: record.reasoningEffort }),
    history,
    ...(requestRef === undefined ? {} : { requestRef }),
    ...(taskRef === undefined ? {} : { taskRef }),
  }) as SubmitPromptRequest;
}

function purposeFrom(
  value: unknown,
  correlationId: string,
): { readonly evidence: readonly string[] } | undefined {
  const record = dataRecord(
    value,
    ['purpose', 'confidence', 'evidence', 'requestRefId'],
    ['taskRefId', 'control'],
  );
  if (
    !record ||
    record.purpose !== 'communication' ||
    typeof record.confidence !== 'number' ||
    !Number.isFinite(record.confidence) ||
    record.confidence < 0.8 ||
    record.requestRefId !== correlationId ||
    record.control !== undefined
  ) {
    return undefined;
  }
  const evidence = valueFreeRefs(record.evidence);
  return evidence ? Object.freeze({ evidence }) : undefined;
}

function isExactCommunicationProfile(value: unknown): boolean {
  const profile = dataRecord(value, [
    'execution',
    'workstreams',
    'enforcementPosture',
    'workspace',
    'capabilityDecision',
    'zeroGrant',
    'hardSafety',
    'finalEdgeEnforcement',
  ]);
  if (!profile) return false;
  const execution = dataRecord(profile.execution, [
    'policyVersion',
    'mode',
    'modelTier',
    'reasoningEffort',
    'workflow',
    'workspaceRequirement',
    'capabilityRequests',
    'budget',
    'zeroGrant',
    'hardSafety',
    'finalEdgeEnforcement',
  ]);
  const budget =
    execution &&
    dataRecord(execution.budget, [
      'contextTokenBudget',
      'costBudget',
      'workerBudget',
      'retryBudget',
      'loopBudget',
      'parallelismBudget',
    ]);
  const workspace = dataRecord(profile.workspace, ['status']);
  const decision = dataRecord(
    profile.capabilityDecision,
    [
      'decision',
      'allowedCapabilityIds',
      'degradedCapabilityIds',
      'deniedCapabilityIds',
      'requiredActions',
      'zeroGrant',
    ],
    ['stopCondition'],
  );
  return Boolean(
    execution &&
    budget &&
    workspace &&
    decision &&
    execution.policyVersion === POLICY_VERSION &&
    execution.mode === 'communication' &&
    execution.modelTier === 'small' &&
    execution.reasoningEffort === 'low' &&
    execution.workflow === 'direct' &&
    execution.workspaceRequirement === 'none' &&
    exactEmptyArray(execution.capabilityRequests) &&
    budget.contextTokenBudget === 8_000 &&
    budget.costBudget === 1 &&
    budget.workerBudget === 0 &&
    budget.retryBudget === 0 &&
    budget.loopBudget === 0 &&
    budget.parallelismBudget === 1 &&
    execution.zeroGrant === true &&
    execution.hardSafety === 'preserved' &&
    execution.finalEdgeEnforcement === 'required' &&
    exactEmptyArray(profile.workstreams) &&
    profile.enforcementPosture === 'enforced' &&
    workspace.status === 'not_requested' &&
    decision.decision === 'allow' &&
    exactEmptyArray(decision.allowedCapabilityIds) &&
    exactEmptyArray(decision.degradedCapabilityIds) &&
    exactEmptyArray(decision.deniedCapabilityIds) &&
    exactEmptyArray(decision.requiredActions) &&
    decision.stopCondition === undefined &&
    decision.zeroGrant === true &&
    profile.zeroGrant === true &&
    profile.hardSafety === 'preserved' &&
    profile.finalEdgeEnforcement === 'required',
  );
}

function bindingSeedFrom(evidenceRefs: readonly string[]): PromptRunShadowModeBindingSeed {
  return deepFreeze({
    schemaVersion: 1 as const,
    mode: 'communication' as const,
    policyVersion: POLICY_VERSION,
    workstreams: [],
    capabilityRequests: [],
    capabilityDecision: {
      decision: 'allow' as const,
      allowedCapabilityIds: [],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true as const,
    },
    workspaceStatus: 'not_requested' as const,
    budget: {
      contextTokenBudget: 8_000,
      costBudget: 1,
      workerBudget: 0,
      retryBudget: 0,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    evidenceRefs: [...evidenceRefs],
    zeroGrant: true as const,
    hardSafety: 'preserved' as const,
    finalEdgeEnforcement: 'required' as const,
  });
}

function transcriptFrom(request: SubmitPromptRequest): PromptRunCommunicationTranscript {
  return Object.freeze({
    messages: Object.freeze([
      ...request.history.map(message =>
        Object.freeze({ role: message.role, content: message.content }),
      ),
      Object.freeze({ role: 'user' as const, content: request.content }),
    ]),
  });
}

function requestRefFrom(id: string, content: string): PromptRunRequestRef {
  if (!boundedRef(id)) throw new Error(FAILURE_MESSAGE);
  return Object.freeze({
    id,
    label: '요청',
    excerpt: content.replace(/\s+/g, ' ').trim().slice(0, 48),
  });
}

function bindingRequestRefIdFrom(value: unknown): string {
  if (typeof value !== 'string' || !/^req-[a-z0-9][a-z0-9._-]{0,155}$/i.test(value)) {
    throw new Error(FAILURE_MESSAGE);
  }
  return value;
}

function requestRefSnapshot(value: unknown): PromptRunRequestRef | undefined {
  const record = dataRecord(value, ['id', 'label', 'excerpt']);
  return record &&
    boundedRef(record.id) &&
    boundedText(record.label, 256) &&
    typeof record.excerpt === 'string'
    ? Object.freeze({ id: record.id, label: record.label, excerpt: record.excerpt.slice(0, 512) })
    : undefined;
}

function taskRefSnapshot(value: unknown): SubmitPromptRequest['taskRef'] | undefined {
  const record = dataRecord(value, ['id', 'label'], ['status']);
  if (!record || !boundedRef(record.id) || !boundedText(record.label, 256)) return undefined;
  let status: PromptRunTaskRef['status'] = undefined;
  if (record.status !== undefined) {
    status = taskStatusFrom(record.status);
    if (status === undefined) return undefined;
  }
  return Object.freeze({
    id: record.id,
    label: record.label,
    ...(status === undefined ? {} : { status }),
  });
}

function taskStatusFrom(value: unknown): PromptRunTaskRef['status'] {
  return typeof value === 'string' && TASK_STATUSES.includes(value)
    ? (value as PromptRunTaskRef['status'])
    : undefined;
}

function historyFrom(value: unknown): SubmitPromptRequest['history'] | undefined {
  const values = arraySnapshot(value, 256);
  if (!values) return undefined;
  const history: Array<{ readonly role: 'user' | 'assistant'; readonly content: string }> = [];
  for (const item of values) {
    const record = dataRecord(item, ['role', 'content']);
    if (
      !record ||
      (record.role !== 'user' && record.role !== 'assistant') ||
      typeof record.content !== 'string'
    )
      return undefined;
    history.push(Object.freeze({ role: record.role, content: record.content }));
  }
  return Object.freeze(history);
}

function valueFreeRefs(value: unknown): readonly string[] | undefined {
  const refs = arraySnapshot(value, 64);
  if (!refs || refs.length === 0) return undefined;
  if (refs.some(ref => typeof ref !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(ref))) {
    return undefined;
  }
  return Object.freeze([...new Set(refs as string[])]);
}

function emptyOptionalArray(value: unknown): boolean {
  return value === undefined || exactEmptyArray(value);
}

function exactEmptyArray(value: unknown): boolean {
  const snapshot = arraySnapshot(value, 0);
  return snapshot !== undefined && snapshot.length === 0;
}

function arraySnapshot(value: unknown, maximumLength: number): readonly unknown[] | undefined {
  try {
    if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return undefined;
    if (value.length > maximumLength) return undefined;
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const keys = Reflect.ownKeys(value);
    if (keys.length !== value.length + 1) return undefined;
    const snapshot: unknown[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !('value' in descriptor) || !descriptor.enumerable) return undefined;
      snapshot.push(descriptor.value);
    }
    return snapshot;
  } catch {
    return undefined;
  }
}

function dataRecord(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): Readonly<Record<string, unknown>> | undefined {
  try {
    if (
      typeof value !== 'object' ||
      value === null ||
      Object.getPrototypeOf(value) !== Object.prototype
    ) {
      return undefined;
    }
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const keys = Reflect.ownKeys(value);
    const allowed = new Set([...required, ...optional]);
    if (
      required.some(key => descriptors[key] === undefined) ||
      keys.some(key => typeof key !== 'string' || !allowed.has(key))
    )
      return undefined;
    const snapshot: Record<string, unknown> = {};
    for (const key of keys as string[]) {
      const descriptor = descriptors[key];
      if (!descriptor || !('value' in descriptor) || !descriptor.enumerable) return undefined;
      snapshot[key] = descriptor.value;
    }
    return Object.freeze(snapshot);
  } catch {
    return undefined;
  }
}

function boundedText(value: unknown, maximumLength: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maximumLength;
}

function boundedRef(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value);
}

function deepFreeze<T>(value: T): T {
  if (Array.isArray(value)) value.forEach(deepFreeze);
  else if (value !== null && typeof value === 'object') Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { PreExecutionInterruptionSnapshot } from '../../../../domain/prompt-run/index.js';
import { PromptRunRuntimePreparationSettlement } from '../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  RuntimeExecutionPreparation,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  HandoffReloadPlan,
  MaterializedDynamicWorkflowPlan,
} from '../../../ports/outbound/runtime/index.js';
import type { SubAgentRun } from '../../../../domain/prompt-run/index.js';
import {
  runtimeExecutionPreparationInput,
  type RuntimePreparationRequest,
} from './runtime-execution-preparation-request.js';
import type { PrepareRuntimeExecution } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

import type { HandoffReloadRequestStore } from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type { ManifestRecordingCollaboration } from '../../../ports/outbound/run/run-state-collaboration.js';
import { RuntimeManifestPreparationRecording } from './runtime-manifest-preparation-recording.js';

export interface RuntimeManifestPreparationRequest extends RuntimePreparationRequest {
  readonly evaluateSufficiency?: EvaluateContextSufficiency;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
}

export interface ManifestPreparationResult {
  readonly manifest: RuntimeExecutionPreparation['manifest'];
  readonly assemblyPlan: RuntimeExecutionPreparation['assemblyPlan'];
  readonly handoffPackage?: RuntimeExecutionPreparation['handoffPackage'];
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
  readonly capabilityCards?: RuntimeExecutionPreparation['capabilityCards'];
  readonly runtimeAccess: RuntimeExecutionPreparation['runtimeAccess'];
  readonly preExecutionBlock?: PreExecutionInterruptionSnapshot;
}

export function createRuntimeManifestPreparation(
  client: ChatPromptClientPort,
  runs: ManifestRecordingCollaboration,
  prepareRuntimeExecution: PrepareRuntimeExecution,
  subAgentRun: SubAgentRun,
  input: RuntimeManifestPreparationRequest,
): ManifestPreparationResult {
  const preparation = prepareRuntimeExecution.conduct(
    runtimeExecutionPreparationInput(subAgentRun, input),
  );
  const { inspection } = preparation;
  const manifest = preparation.manifest;
  const settlement = PromptRunRuntimePreparationSettlement.fromRuntimePreparation({
    runId: subAgentRun.id,
    runKind: 'sub_agent',
    manifest,
    handoffPackage: preparation.handoffPackage,
    traceItems: preparation.traceProjection.items,
    inspection,
    confidence: preparation.confidence,
    lowConfidenceAction: preparation.lowConfidenceAction,
    blockingGuardrail: preparation.runtimeAccess.effectiveBlockingGuardrail,
  });
  const preparationRecording = RuntimeManifestPreparationRecording.from({
    client,
    runs,
    handoffReloadRequests: input.handoffReloadRequests,
    evaluateSufficiency: input.evaluateSufficiency,
  }).record({
    subAgentRun,
    settlement,
    workspacePath: input.workspacePath,
    userRequest: input.userRequest,
    intent: input.intent,
    inspection,
  });
  return {
    manifest,
    assemblyPlan: preparation.assemblyPlan,
    handoffPackage: preparation.handoffPackage,
    handoffReloadPlan: preparation.handoffReloadPlan,
    dynamicWorkflow: preparation.dynamicWorkflow,
    capabilityCards: preparation.capabilityCards,
    runtimeAccess: preparation.runtimeAccess,
    preExecutionBlock: preparationRecording.preExecutionBlock,
  };
}

import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import {
  chatSystemPrompt,
  workspaceEditPrompt,
} from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';
import type {
  WorkspaceEditPlanningPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  GenerateStructuredOutput,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  SubAgentReasoningTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditPlanning,
  WorkspaceEditPlanningProgress,
} from '../../../../domain/prompt-run/index.js';

export interface WorkspaceEditPlanGenerationInput {
  readonly client: ChatPromptClientPort;
  readonly clientPublisher: WorkspaceEditPlanningPublisher;
  readonly runs: SubAgentReasoningTraceCollaboration;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly subAgentRun: SubAgentRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly content: string;
  readonly workspacePath: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly attachments?: readonly PromptRunPromptFileAttachment[];
  readonly promptRunLookup: PromptRunLookup;
  readonly claimedAgentInstructions?: string;
  readonly model?: string;
  readonly providerId?: string;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
}

export interface WorkspaceEditPlanGenerationResult {
  readonly plan: WorkspaceEditPlan;
  readonly subAgentRun: SubAgentRun;
}

export async function generateWorkspaceEditPlan(
  input: WorkspaceEditPlanGenerationInput,
): Promise<WorkspaceEditPlanGenerationResult> {
  const started = WorkspaceEditPlanningProgress.started({
    runId: input.subAgentRun.id,
    workspacePath: input.workspacePath,
    routeExecutionAuthority: input.routeExecutionAuthority,
  });
  input.clientPublisher.traceEvent(input.client, {
    event: started.clientTraceEvent,
    requestRef: input.requestRef,
    taskRef: input.taskRef,
  });
  input.runs.emitRunTrace(input.client, started.runTrace);
  input.clientPublisher.reasoningDelta(input.client, {
    delta: started.reasoningDelta,
    requestRef: input.requestRef,
    taskRef: input.taskRef,
  });
  let subAgentRun = input.runs.appendSubAgentReasoning(input.client, input.subAgentRun, started.reasoningDelta);

  const plan = await input.generateStructuredOutput.conduct<WorkspaceEditPlan>({
    system: [
      chatSystemPrompt(input.workspacePath),
      input.claimedAgentInstructions
        ? `[Claimed Agent Instructions]\n${input.claimedAgentInstructions}`
        : '',
      'You are a workspace edit planner. Return only JSON matching the schema.',
    ].filter(Boolean).join('\n\n'),
    user: workspaceEditPrompt({
      content: input.content,
      workspacePath: input.workspacePath,
      history: input.history,
      contextRefs: input.contextRefs,
      attachments: input.attachments,
      lookup: input.promptRunLookup,
    }),
    schema: WorkspaceEditPlanning.structuredOutputSchema(),
    model: input.model,
    provider: input.providerId,
    runtimeSandbox: input.runtimeSandbox,
  });

  const completed = WorkspaceEditPlanningProgress.completed({
    runId: subAgentRun.id,
    plan,
  });
  input.clientPublisher.reasoningDelta(input.client, {
    delta: completed.reasoningDelta,
    requestRef: input.requestRef,
    taskRef: input.taskRef,
  });
  subAgentRun = input.runs.appendSubAgentReasoning(input.client, subAgentRun, completed.reasoningDelta);
  input.clientPublisher.traceEvent(input.client, {
    event: completed.clientTraceEvent,
    requestRef: input.requestRef,
    taskRef: input.taskRef,
  });
  input.runs.emitRunTrace(input.client, completed.runTrace);

  return { plan, subAgentRun };
}

import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  DynamicAgentDescriptor,
  DynamicWorkflowExpectedOutput,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../ports/outbound/runtime/index.js';
import type { WorkflowAIToolPolicy } from '../../../ports/outbound/runtime/index.js';
import type { OrchestratorRun } from '../../../../domain/prompt-run/index.js';
import { chatSystemPrompt } from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';
import type {
  GenerateAgentReply,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';

import type { DynamicWorkflowCompanionExecutionCollaboration } from '../../../ports/outbound/run/run-response-collaboration.js';
import {
  PromptRunDynamicWorkflowCompanionTurnProjection,
  PromptRunStreamState,
  type PromptRunWorkflowAIStreamEvent,
} from '../../../../domain/prompt-run/index.js';
import { DynamicWorkflowCompanionRunLifecycle } from './dynamic-workflow-companion-run-lifecycle.js';
import type {
  DynamicWorkflowCompanionExecutionBatch,
  DynamicWorkflowCompanionExecutionEntry,
} from './dynamic-workflow-run-materializer.js';

export interface DynamicWorkflowCompanionExecutionInput {
  readonly client: ChatPromptClientPort;
  readonly runs: DynamicWorkflowCompanionExecutionCollaboration;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly orchestratorRun: OrchestratorRun;
  readonly companionBatch: DynamicWorkflowCompanionExecutionBatch;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly generateAgentReply: GenerateAgentReply;
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
}

export interface DynamicWorkflowCompanionExecutionReport {
  readonly status: 'completed' | 'incomplete';
  readonly settled: boolean;
  readonly completedRuns: readonly SubAgentRun[];
  readonly findings: readonly string[];
}

export interface MissionGoalExecutionArtifact {
  readonly id: string;
  readonly kind: 'document' | 'image' | 'code' | 'link' | 'diff' | 'test_case' | 'text';
  readonly label: string;
  readonly preview?: string;
  readonly content?: string;
  readonly ref?: string;
  readonly source: 'mission_goal_agent';
}

export interface MissionGoalExecutionResult {
  readonly schema: 'collab.mission-goal-result.v1';
  readonly missionId?: string;
  readonly goalId: string;
  readonly outcome: 'completed';
  readonly evidence: readonly string[];
  readonly artifacts: readonly MissionGoalExecutionArtifact[];
}

export async function runDynamicWorkflowCompanions(
  input: DynamicWorkflowCompanionExecutionInput,
): Promise<DynamicWorkflowCompanionExecutionReport> {
  if (input.companionBatch.entries.length === 0) {
    return { status: 'completed', settled: true, completedRuns: [], findings: [] };
  }
  const execute = (entry: DynamicWorkflowCompanionExecutionEntry) => executeCompanion(input, entry);
  const units = input.companionBatch.entries.map(entry => ({
    id: entry.run.id,
    logicalAgentId: entry.logicalAgentId,
    dependsOn: entry.dependsOnRunIds,
    effectClaims: entry.effectClaims,
    agent: entry,
  }));
  const report = input.prepareDynamicWorkflowExecution.executeAgents
    ? await input.prepareDynamicWorkflowExecution.executeAgents({
        workflowId: input.companionBatch.workflowId,
        units,
        maxConcurrency: Math.min(4, Math.max(1, units.length)),
        execute,
      })
    : await executeSequentially({
        workflowId: input.companionBatch.workflowId,
        units,
        execute,
      });
  const completedRuns = report.results.map(result => {
    if (result.result) return result.result;
    if (result.error instanceof CompanionRunExecutionError) return result.error.failedRun;
    return result.agent.run;
  });
  return {
    status: report.settled ? 'completed' : 'incomplete',
    settled: report.settled,
    completedRuns,
    findings: report.findings,
  };
}

async function executeCompanion(
  input: DynamicWorkflowCompanionExecutionInput,
  entry: DynamicWorkflowCompanionExecutionEntry,
): Promise<SubAgentRun> {
  const companionRun = entry.run;
  if (input.runs.isCancelled(input.orchestratorRun, companionRun)) {
    throw new Error(`Companion run ${companionRun.id} was cancelled before execution.`);
  }
  const turnProjection = PromptRunDynamicWorkflowCompanionTurnProjection.from<
    DynamicWorkflowExpectedOutput,
    DynamicAgentDescriptor
  >(companionRun).snapshot();
  const turn = input.prepareCompanionAgentTurn.conduct({
    systemPreamble: chatSystemPrompt(input.workspacePath),
    companion: turnProjection.companion,
    context: turnProjection.context,
    model: turnProjection.model,
    reasoningEffort: input.reasoningEffort,
    toolPolicy: input.toolPolicy,
    runtimeSandbox: input.runtimeSandbox,
  });
  const companionLifecycle = DynamicWorkflowCompanionRunLifecycle.from({
    client: input.client,
    runs: input.runs,
  });
  let activeRun = companionLifecycle.begin({
    companionRun,
    traceSummary: turn.traceSummary,
  });

  let reply = '';
  try {
    for await (const event of input.generateAgentReply.conduct(turn.chatInput)) {
      if (input.runs.isCancelled(input.orchestratorRun, activeRun)) {
        throw new Error(`Companion run ${activeRun.id} was cancelled.`);
      }
      const step = PromptRunStreamState.forRun(activeRun.id).workflowAIStreamStep(
        event as PromptRunWorkflowAIStreamEvent,
        {
          projectTraceEvents: true,
        },
      );
      if (step.reasoningText) {
        activeRun = input.runs.appendSubAgentReasoning(input.client, activeRun, step.reasoningText);
      }
      if (step.trace) {
        input.runs.emitRunTrace(input.client, step.trace);
      }
      if (step.replyDelta) reply += step.replyDelta;
      if (step.completedReply !== undefined) {
        reply = step.completedReply;
      }
    }
  } catch (err) {
    const failedRun = companionLifecycle.fail({
      activeRun,
      error: err,
    });
    throw new CompanionRunExecutionError(failedRun, err);
  }
  let missionGoalResult: MissionGoalExecutionResult | undefined;
  try {
    missionGoalResult = missionGoalSettlement({
      dynamicAgent: turnProjection.companion.dynamicAgent,
      reply,
      runId: activeRun.id,
      label: activeRun.label,
    });
  } catch (err) {
    const failedRun = companionLifecycle.fail({
      activeRun,
      error: err,
    });
    throw new CompanionRunExecutionError(failedRun, err);
  }
  const completedRun = companionLifecycle.complete({
    activeRun,
    reply,
    outputSummary: turn.outputSummary,
    outputData: missionGoalResult
      ? { ...turnProjection.outputData, missionGoalResult }
      : turnProjection.outputData,
  });
  return completedRun;
}

function missionGoalSettlement(input: {
  readonly dynamicAgent: DynamicAgentDescriptor | undefined;
  readonly reply: string;
  readonly runId: string;
  readonly label: string;
}): MissionGoalExecutionResult | undefined {
  const goalSkill = input.dynamicAgent?.runtimeSkills?.find(
    skill => skill.source === 'mission_goal_runtime',
  );
  if (!goalSkill) return undefined;

  const prefix = 'COLLAB_GOAL_RESULT: ';
  let receiptLine: string | undefined;
  for (const line of input.reply.split(/\r?\n/)) {
    const candidate = line.trim();
    if (candidate.startsWith(prefix)) receiptLine = candidate;
  }
  if (!receiptLine) {
    throw new Error(`Goal ${goalSkill.goalId} did not return a settlement receipt.`);
  }

  let receipt: unknown;
  try {
    receipt = JSON.parse(receiptLine.slice(prefix.length));
  } catch {
    throw new Error(`Goal ${goalSkill.goalId} returned an invalid settlement receipt.`);
  }
  if (!isCompletedGoalReceipt(receipt)) {
    throw new Error(`Goal ${goalSkill.goalId} did not report validated completion.`);
  }
  const responseContent = input.reply
    .split(/\r?\n/)
    .filter(line => !line.trim().startsWith(prefix))
    .join('\n')
    .trim();
  const declaredArtifacts = Array.isArray(receipt.artifacts)
    ? receipt.artifacts.flatMap((artifact, index) =>
        normalizeMissionGoalArtifact(artifact, input.runId, index),
      )
    : [];
  const responseArtifact: MissionGoalExecutionArtifact = {
    id: `mission-goal-response:${input.runId}`,
    kind: 'document',
    label: input.label,
    preview: compactPreview(responseContent || receipt.evidence.join(' · ')),
    ...(responseContent ? { content: responseContent } : {}),
    ref: `sub-agent-run:${input.runId}`,
    source: 'mission_goal_agent',
  };
  return {
    schema: 'collab.mission-goal-result.v1',
    ...(goalSkill.missionId ? { missionId: goalSkill.missionId } : {}),
    goalId: goalSkill.goalId,
    outcome: 'completed',
    evidence: receipt.evidence
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 20),
    artifacts: [responseArtifact, ...declaredArtifacts],
  };
}

function isCompletedGoalReceipt(value: unknown): value is {
  readonly outcome: 'completed';
  readonly evidence: readonly string[];
  readonly artifacts?: readonly unknown[];
} {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { outcome?: unknown; evidence?: unknown };
  return (
    candidate.outcome === 'completed' &&
    Array.isArray(candidate.evidence) &&
    candidate.evidence.some(item => typeof item === 'string' && item.trim().length > 0)
  );
}

const MISSION_GOAL_ARTIFACT_KINDS = new Set<MissionGoalExecutionArtifact['kind']>([
  'document',
  'image',
  'code',
  'link',
  'diff',
  'test_case',
  'text',
]);

function normalizeMissionGoalArtifact(
  value: unknown,
  runId: string,
  index: number,
): MissionGoalExecutionArtifact[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  const artifact = value as Record<string, unknown>;
  const kind = artifact.kind;
  const label = artifact.label;
  if (
    typeof kind !== 'string' ||
    !MISSION_GOAL_ARTIFACT_KINDS.has(kind as MissionGoalExecutionArtifact['kind']) ||
    typeof label !== 'string' ||
    !label.trim()
  ) {
    return [];
  }
  const preview = boundedString(artifact.preview, 500);
  const content = boundedString(artifact.content, 100_000);
  const ref = boundedString(artifact.ref, 2_000);
  return [
    {
      id: boundedString(artifact.id, 256) ?? `mission-goal-artifact:${runId}:${index + 1}`,
      kind: kind as MissionGoalExecutionArtifact['kind'],
      label: label.trim().slice(0, 256),
      ...(preview ? { preview } : {}),
      ...(content ? { content } : {}),
      ...(ref ? { ref } : {}),
      source: 'mission_goal_agent',
    },
  ];
}

function compactPreview(value: string): string | undefined {
  const compact = value.replace(/\s+/g, ' ').trim();
  if (!compact) return undefined;
  return compact.length > 500 ? `${compact.slice(0, 499)}…` : compact;
}

function boundedString(value: unknown, maximumLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maximumLength) : undefined;
}

class CompanionRunExecutionError extends Error {
  constructor(
    readonly failedRun: SubAgentRun,
    cause: unknown,
  ) {
    super(`Companion run ${failedRun.id} failed.`, { cause });
    this.name = 'CompanionRunExecutionError';
  }
}

async function executeSequentially<TAgent, TResult>(input: {
  readonly workflowId: string;
  readonly units: readonly {
    readonly id: string;
    readonly agent: TAgent;
    readonly dependsOn: readonly string[];
  }[];
  readonly execute: (agent: TAgent) => Promise<TResult>;
}) {
  const results: Array<{
    unitId: string;
    agent: TAgent;
    status: 'completed' | 'failed' | 'blocked';
    result?: TResult;
    error?: unknown;
  }> = [];
  const completedUnitIds = new Set<string>();
  for (const unit of input.units) {
    const dependencyFailed = unit.dependsOn.some(dependency => !completedUnitIds.has(dependency));
    if (dependencyFailed) {
      results.push({ unitId: unit.id, agent: unit.agent, status: 'blocked' });
      continue;
    }
    try {
      results.push({
        unitId: unit.id,
        agent: unit.agent,
        status: 'completed',
        result: await input.execute(unit.agent),
      });
      completedUnitIds.add(unit.id);
    } catch (error) {
      results.push({ unitId: unit.id, agent: unit.agent, status: 'failed', error });
    }
  }
  const settled = completedUnitIds.size === input.units.length;
  return {
    mechanism: 'mastra' as const,
    workflowId: input.workflowId,
    status: settled ? ('completed' as const) : ('incomplete' as const),
    settled,
    waves: input.units.map((unit, index) => ({ index, unitIds: [unit.id] })),
    results,
    findings: results
      .filter(result => !completedUnitIds.has(result.unitId))
      .map(result => `${result.unitId}:${result.status}`),
  };
}

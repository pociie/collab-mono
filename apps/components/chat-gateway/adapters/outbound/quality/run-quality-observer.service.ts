import { Injectable } from '@nestjs/common';
import type {
  ConsensusAgentOutput,
  WorkflowObservation,
} from '@collab/feature-agent-runtime';
import { createRecordWorkflowObservationUseCase, createValidateAgentConsensusUseCase } from '@collab/feature-agent-runtime';
import {
  InMemoryHarnessMetricConfigRepository,
  InMemoryWorkflowQualityProfileRepository,
} from '@collab/feature-agent-runtime/engine';
import type {
  OrchestratorRunDto,
  RunStatus,
  RunTraceEventDto,
  SubAgentRunDto,
} from '../../../application/services/types.js';
import type { RunQualityObserver } from '../../../application/ports/outbound/chat-prompt-ports.js';

const DYNAMIC_FLOW_ID = 'orchestrator-dynamic';

@Injectable()
export class RunQualityObserverService implements RunQualityObserver {
  private readonly validateAgentConsensusUseCase = createValidateAgentConsensusUseCase();
  private readonly recordWorkflowObservationUseCase = createRecordWorkflowObservationUseCase(
    new InMemoryWorkflowQualityProfileRepository(),
    new InMemoryHarnessMetricConfigRepository(),
  );

  consensusTraceFor(input: {
    orchestratorRun: OrchestratorRunDto;
    subAgentRuns: readonly SubAgentRunDto[];
  }): Omit<RunTraceEventDto, 'id' | 'ts'> | undefined {
    const outputs = this.consensusOutputsFor(input.subAgentRuns);
    if (outputs.length < 2) return undefined;
    const report = this.validateAgentConsensusUseCase.conduct({
      requestRef: input.orchestratorRun.requestRefId,
      outputs,
      quorumSize: 2,
      minAgreementScore: 0.55,
      riskyAction: outputs.some(output => output.requiresApproval),
    });
    return {
      runId: input.orchestratorRun.id,
      runKind: 'orchestrator',
      type: 'consensus',
      status: report.decision === 'proceed' ? 'success' : report.decision === 'stop' ? 'failed' : 'running',
      summary: `합의 ${Math.round(report.agreementScore * 100)}% · ${report.decision}`,
      detail: report,
    };
  }

  recordSubAgentObservation(input: {
    run: SubAgentRunDto;
    status: RunStatus;
    traces: readonly RunTraceEventDto[];
    latestConfidenceTrace?: RunTraceEventDto;
  }): void {
    const outcome = this.outcomeForRunStatus(input.status);
    const startedAt = input.run.startedAt ?? input.run.createdAt;
    const completedAt = input.run.completedAt ?? Date.now();
    const observation: WorkflowObservation = {
      runId: input.run.id,
      declarationId: input.run.flowId ?? DYNAMIC_FLOW_ID,
      capturedAt: new Date(),
      confidence: this.confidenceObservation(input.latestConfidenceTrace, outcome),
      spans: this.spansFor({
        traces: input.traces,
        agentTurns: 1,
        startedAt,
        completedAt,
      }),
      outcome,
    };
    this.recordWorkflowObservationUseCase.conduct({
      declarationId: observation.declarationId,
      observation,
    });
  }

  recordOrchestratorObservation(input: {
    run: OrchestratorRunDto;
    status: RunStatus;
    traces: readonly RunTraceEventDto[];
    latestConsensusTrace?: RunTraceEventDto;
  }): void {
    const consensus = this.consensusObservation(input.latestConsensusTrace);
    if (!consensus) return;
    const outcome = this.outcomeForRunStatus(input.status);
    const startedAt = input.run.startedAt ?? input.run.createdAt;
    const completedAt = input.run.completedAt ?? Date.now();
    const observation: WorkflowObservation = {
      runId: input.run.id,
      declarationId: input.run.boundFlowIds?.[0] ?? DYNAMIC_FLOW_ID,
      capturedAt: new Date(),
      consensus,
      spans: this.spansFor({
        traces: input.traces,
        agentTurns: input.run.subAgentRunIds.length,
        startedAt,
        completedAt,
        guardrailRejections: consensus.decision === 'stop' || consensus.decision === 'request_context' ? 1 : 0,
      }),
      outcome,
    };
    this.recordWorkflowObservationUseCase.conduct({
      declarationId: observation.declarationId,
      observation,
    });
  }

  private consensusOutputsFor(runs: readonly SubAgentRunDto[]): ConsensusAgentOutput[] {
    return runs.map(run => ({
      agentId: run.id,
      label: run.label,
      content: run.output?.content ?? run.output?.summary ?? '',
      risks: run.output?.kind === 'error' ? [run.output.summary] : undefined,
      requiresApproval: run.output?.kind === 'workspace_edit',
    }));
  }

  private confidenceObservation(
    trace: RunTraceEventDto | undefined,
    outcome: WorkflowObservation['outcome'],
  ): WorkflowObservation['confidence'] {
    if (!trace || !trace.detail || typeof trace.detail !== 'object') return undefined;
    const detail = trace.detail as {
      score?: unknown;
      threshold?: unknown;
      decision?: unknown;
      lowConfidenceAction?: unknown;
    };
    if (typeof detail.score !== 'number' || typeof detail.threshold !== 'number') return undefined;
    const wasLow = detail.score < detail.threshold;
    return {
      score: detail.score,
      threshold: detail.threshold,
      decision: typeof detail.decision === 'string' ? detail.decision : 'unknown',
      lowConfidenceAction: typeof detail.lowConfidenceAction === 'string'
        ? detail.lowConfidenceAction
        : undefined,
      recovered: wasLow ? outcome === 'completed' : undefined,
    };
  }

  private consensusObservation(trace: RunTraceEventDto | undefined): WorkflowObservation['consensus'] {
    if (!trace || !trace.detail || typeof trace.detail !== 'object') return undefined;
    const detail = trace.detail as {
      agreementScore?: unknown;
      quorumStatus?: unknown;
      dissentCount?: unknown;
      decision?: unknown;
    };
    if (typeof detail.agreementScore !== 'number') return undefined;
    return {
      agreementScore: detail.agreementScore,
      quorumStatus: typeof detail.quorumStatus === 'string' ? detail.quorumStatus : 'unknown',
      dissentCount: typeof detail.dissentCount === 'number' ? detail.dissentCount : 0,
      decision: typeof detail.decision === 'string' ? detail.decision : 'unknown',
    };
  }

  private outcomeForRunStatus(status: RunStatus): WorkflowObservation['outcome'] {
    if (status === 'completed') return 'completed';
    if (status === 'waiting_approval') return 'approval_required';
    if (status === 'failed' || status === 'cancelled') return 'error';
    return 'policy_exceeded';
  }

  private spansFor(input: {
    traces: readonly RunTraceEventDto[];
    agentTurns: number;
    startedAt: number;
    completedAt: number;
    guardrailRejections?: number;
  }): WorkflowObservation['spans'] {
    return {
      agentTurns: input.agentTurns,
      toolCalls: input.traces.filter(trace => trace.type === 'tool_call' || trace.type === 'web_fetch').length,
      failedToolCalls: input.traces.filter(trace => (
        (trace.type === 'tool_call' || trace.type === 'web_fetch') && trace.status === 'failed'
      )).length,
      handoffs: input.traces.filter(trace => trace.type === 'handoff').length,
      guardrailRejections: input.guardrailRejections ?? input.traces.filter(trace => (
        trace.type === 'confidence' && trace.status === 'failed'
      )).length,
      totalTokens: 0,
      durationMs: Math.max(0, input.completedAt - input.startedAt),
      reasoningSteps: input.traces.filter(trace => trace.type === 'reasoning_delta').length,
    };
  }
}

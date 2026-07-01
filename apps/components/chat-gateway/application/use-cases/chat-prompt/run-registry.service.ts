import { Inject, Injectable } from '@nestjs/common';
import type {
  ApprovalRequestDto,
  ChatContextRefDto,
  ChatRequestRefDto,
  OrchestratorRunDto,
  RunStatus,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
} from '../../services/types.js';
import type { PromptRunLookup } from '../../services/prompt/chat-prompt-composer.js';
import type { SessionPersistence } from '../../services/session/session-persistence.js';
import {
  RUN_GATEWAY_PUBLISHER,
  RUN_QUALITY_OBSERVER,
  RUN_SESSION_PERSISTENCE,
  RUN_STORE,
} from '../../ports/outbound/chat-prompt-ports.js';
import type {
  ChatRunClientPort,
  RunGatewayPublisher,
  RunQualityObserver,
  RunSessionPersistence,
  RunStatusSnapshot,
  RunStore,
} from '../../ports/outbound/chat-prompt-ports.js';

export type { ChatRunClientPort, RunStatusSnapshot };

function runId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function isTerminalOrWaiting(status: RunStatus): boolean {
  return status === 'completed' || status === 'failed' || status === 'cancelled' || status === 'waiting_approval';
}

@Injectable()
export class RunRegistryService {
  constructor(
    @Inject(RUN_STORE)
    private readonly store: RunStore,
    @Inject(RUN_GATEWAY_PUBLISHER)
    private readonly publisher: RunGatewayPublisher,
    @Inject(RUN_SESSION_PERSISTENCE)
    private readonly persistence: RunSessionPersistence,
    @Inject(RUN_QUALITY_OBSERVER)
    private readonly qualityObserver: RunQualityObserver,
  ) {}

  promptRunLookup(): PromptRunLookup {
    return this.store.promptRunLookup();
  }

  hasOrchestratorRun(runId: string): boolean {
    return this.store.hasOrchestratorRun(runId);
  }

  hasSubAgentRun(runId: string): boolean {
    return this.store.hasSubAgentRun(runId);
  }

  getOrchestratorRun(runId: string): OrchestratorRunDto | undefined {
    return this.store.getOrchestratorRun(runId);
  }

  getSubAgentRun(runId: string): SubAgentRunDto | undefined {
    return this.store.getSubAgentRun(runId);
  }

  markCancelled(runId: string): void {
    this.store.markCancelled(runId);
  }

  isCancelled(...runs: Array<OrchestratorRunDto | SubAgentRunDto | undefined>): boolean {
    return runs.some(run => this.store.isCancelled(run));
  }

  emitOrchestratorRun(client: ChatRunClientPort, run: OrchestratorRunDto, event = 'orchestrator_run_updated'): void {
    this.publisher.emitOrchestratorRun(client, run, event);
  }

  emitSubAgentRun(client: ChatRunClientPort, run: SubAgentRunDto, event = 'sub_agent_run_updated'): void {
    this.publisher.emitSubAgentRun(client, run, event);
  }

  emitRunTrace(
    client: ChatRunClientPort,
    event: Omit<RunTraceEventDto, 'id' | 'ts'>,
  ): RunTraceEventDto {
    const trace: RunTraceEventDto = {
      ...event,
      id: runId('trace'),
      ts: Date.now(),
    };
    this.store.appendTrace(trace);
    this.publisher.emitRunTrace(client, trace);
    this.persistence.appendTrace(trace);
    return trace;
  }

  createOrchestratorRun(
    client: ChatRunClientPort,
    input: {
      requestRef: ChatRequestRefDto;
      content: string;
      contextRefs?: readonly ChatContextRefDto[];
    },
    persist?: SessionPersistence,
  ): OrchestratorRunDto {
    const run: OrchestratorRunDto = {
      id: runId('orch'),
      requestRefId: input.requestRef.id,
      userInstruction: input.content,
      status: 'running',
      contextRefs: input.contextRefs ? [...input.contextRefs] : [],
      subAgentRunIds: [],
      createdAt: Date.now(),
      startedAt: Date.now(),
    };
    this.store.saveOrchestratorRun(run);
    this.persistence.attachOrchestratorRun(run, input.content, persist);
    this.publisher.emitOrchestratorRun(client, run, 'orchestrator_run_started');
    this.emitRunTrace(client, {
      runId: run.id,
      runKind: 'orchestrator',
      type: 'instruction_created',
      status: 'success',
      summary: input.content,
    });
    if (run.contextRefs.length > 0) {
      this.emitRunTrace(client, {
        runId: run.id,
        runKind: 'orchestrator',
        type: 'context_resolved',
        status: 'success',
        summary: `@ 컨텍스트 ${run.contextRefs.length}개를 현재 요청에 연결했습니다.`,
        detail: run.contextRefs,
      });
    }
    return run;
  }

  appendOrchestratorReasoning(client: ChatRunClientPort, run: OrchestratorRunDto, text: string): OrchestratorRunDto {
    const next = { ...run, reasoningStream: `${run.reasoningStream ?? ''}${text}` };
    this.store.saveOrchestratorRun(next);
    this.publisher.emitOrchestratorRun(client, next);
    return next;
  }

  appendSubAgentReasoning(client: ChatRunClientPort, run: SubAgentRunDto, text: string): SubAgentRunDto {
    const next = { ...run, reasoningStream: `${run.reasoningStream ?? ''}${text}` };
    this.store.saveSubAgentRun(next);
    this.publisher.emitSubAgentRun(client, next);
    return next;
  }

  createSubAgentRun(
    client: ChatRunClientPort,
    orchestratorRun: OrchestratorRunDto,
    input: {
      label: string;
      purpose: string;
      instruction: string;
      contextRefs?: readonly ChatContextRefDto[];
      providerId?: string;
      model?: string;
      flowId?: string;
    },
  ): SubAgentRunDto {
    const run: SubAgentRunDto = {
      id: runId('sub'),
      orchestratorRunId: orchestratorRun.id,
      label: input.label,
      purpose: input.purpose,
      instruction: input.instruction,
      status: 'running',
      contextRefs: input.contextRefs ? [...input.contextRefs] : [],
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
      createdAt: Date.now(),
      startedAt: Date.now(),
    };
    const nextSubAgentRunIds = [...orchestratorRun.subAgentRunIds, run.id];
    orchestratorRun.subAgentRunIds = nextSubAgentRunIds;
    this.store.saveSubAgentRun(run);
    this.store.saveOrchestratorRun(orchestratorRun);
    this.persistence.attachSubAgentRun(run, orchestratorRun.id);
    this.publisher.emitSubAgentRun(client, run, 'sub_agent_run_started');
    this.publisher.emitOrchestratorRun(client, orchestratorRun);
    this.emitRunTrace(client, {
      runId: orchestratorRun.id,
      runKind: 'orchestrator',
      type: 'handoff',
      status: 'success',
      summary: `${run.label} sub-agent run을 시작했습니다.`,
      detail: { subAgentRunId: run.id, instruction: run.instruction },
    });
    this.emitRunTrace(client, {
      runId: run.id,
      runKind: 'sub_agent',
      type: 'instruction_created',
      status: 'success',
      summary: run.instruction,
    });
    return run;
  }

  updateSubAgentRun(
    client: ChatRunClientPort,
    run: SubAgentRunDto,
    patch: Partial<SubAgentRunDto>,
  ): SubAgentRunDto {
    const next = { ...run, ...patch };
    this.store.saveSubAgentRun(next);
    this.persistence.updateRunStatus(next.id, patch.status);
    this.persistence.appendRunOutput(next, patch.output);
    if (patch.status && isTerminalOrWaiting(patch.status)) {
      this.qualityObserver.recordSubAgentObservation({
        run: next,
        status: patch.status,
        traces: this.store.tracesFor(next.id),
        latestConfidenceTrace: this.store.latestTrace(next.id, 'confidence'),
      });
    }
    this.publisher.emitSubAgentRun(client, next);
    return next;
  }

  updateOrchestratorRun(
    client: ChatRunClientPort,
    run: OrchestratorRunDto,
    patch: Partial<OrchestratorRunDto>,
  ): OrchestratorRunDto {
    const next = { ...run, ...patch };
    this.store.saveOrchestratorRun(next);
    this.persistence.updateRunStatus(next.id, patch.status);
    this.persistence.appendAssistantMessage(next, patch.finalAnswer);
    if (patch.status && isTerminalOrWaiting(patch.status)) {
      this.qualityObserver.recordOrchestratorObservation({
        run: next,
        status: patch.status,
        traces: this.store.tracesFor(next.id),
        latestConsensusTrace: this.store.latestTrace(next.id, 'consensus'),
      });
    }
    this.publisher.emitOrchestratorRun(client, next);
    return next;
  }

  maybeEmitConsensusTrace(
    client: ChatRunClientPort,
    orchestratorRun: OrchestratorRunDto,
  ): void {
    const trace = this.qualityObserver.consensusTraceFor({
      orchestratorRun,
      subAgentRuns: this.store.consensusOutputsFor(orchestratorRun),
    });
    if (!trace) return;
    this.emitRunTrace(client, trace);
  }

  recordManifestSnapshot(client: ChatRunClientPort, manifest: RuntimeManifestSnapshotDto): void {
    this.store.recordManifestSnapshot(manifest);
    this.publisher.emitManifestSnapshot(client, manifest);
    this.persistence.appendManifest(manifest);
  }

  statusSnapshot(pendingApprovals: readonly ApprovalRequestDto[]): RunStatusSnapshot {
    return this.store.statusSnapshot(pendingApprovals);
  }

  publicStatusView(snapshot: RunStatusSnapshot) {
    return this.store.publicStatusView(snapshot);
  }
}

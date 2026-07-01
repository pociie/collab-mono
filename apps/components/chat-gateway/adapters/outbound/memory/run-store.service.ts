import { Injectable } from '@nestjs/common';
import type {
  ApprovalRequestDto,
  OrchestratorRunDto,
  RunStatus,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
} from '../../../application/services/types.js';
import type { PromptRunLookup } from '../../../application/services/prompt/chat-prompt-composer.js';
import type { RunStatusSnapshot, RunStore } from '../../../application/ports/outbound/chat-prompt-ports.js';

function isActiveRunStatus(status: RunStatus): boolean {
  return status === 'queued' || status === 'running' || status === 'waiting_approval';
}

function isSubAgentRunDto(run: OrchestratorRunDto | SubAgentRunDto | undefined): run is SubAgentRunDto {
  return Boolean(run && 'orchestratorRunId' in run);
}

@Injectable()
export class RunStoreService implements RunStore {
  private readonly orchestratorRuns = new Map<string, OrchestratorRunDto>();
  private readonly subAgentRuns = new Map<string, SubAgentRunDto>();
  private readonly runTraceEvents = new Map<string, RunTraceEventDto[]>();
  private readonly manifestSnapshots = new Map<string, RuntimeManifestSnapshotDto>();
  private readonly cancelledRunIds = new Set<string>();

  promptRunLookup(): PromptRunLookup {
    return {
      orchestratorRunById: runId => this.orchestratorRuns.get(runId),
      subAgentRunById: runId => this.subAgentRuns.get(runId),
    };
  }

  hasOrchestratorRun(runId: string): boolean {
    return this.orchestratorRuns.has(runId);
  }

  hasSubAgentRun(runId: string): boolean {
    return this.subAgentRuns.has(runId);
  }

  getOrchestratorRun(runId: string): OrchestratorRunDto | undefined {
    return this.orchestratorRuns.get(runId);
  }

  getSubAgentRun(runId: string): SubAgentRunDto | undefined {
    return this.subAgentRuns.get(runId);
  }

  saveOrchestratorRun(run: OrchestratorRunDto): void {
    this.orchestratorRuns.set(run.id, run);
  }

  saveSubAgentRun(run: SubAgentRunDto): void {
    this.subAgentRuns.set(run.id, run);
  }

  appendTrace(trace: RunTraceEventDto): void {
    this.runTraceEvents.set(trace.runId, [...(this.runTraceEvents.get(trace.runId) ?? []), trace]);
  }

  tracesFor(runId: string): RunTraceEventDto[] {
    return this.runTraceEvents.get(runId) ?? [];
  }

  latestTrace(runId: string, type: RunTraceEventDto['type']): RunTraceEventDto | undefined {
    return [...this.tracesFor(runId)].reverse().find(trace => trace.type === type);
  }

  recordManifestSnapshot(manifest: RuntimeManifestSnapshotDto): void {
    this.manifestSnapshots.set(manifest.id, manifest);
  }

  markCancelled(runId: string): void {
    this.cancelledRunIds.add(runId);
  }

  isCancelled(run: OrchestratorRunDto | SubAgentRunDto | undefined): boolean {
    return Boolean(run && (run.status === 'cancelled' || this.cancelledRunIds.has(run.id)));
  }

  consensusOutputsFor(orchestratorRun: OrchestratorRunDto): SubAgentRunDto[] {
    return orchestratorRun.subAgentRunIds
      .map(id => this.subAgentRuns.get(id))
      .filter((run): run is SubAgentRunDto => Boolean(run?.output?.content));
  }

  statusSnapshot(pendingApprovals: readonly ApprovalRequestDto[]): RunStatusSnapshot {
    const orchestrators = [...this.orchestratorRuns.values()].sort((a, b) => b.createdAt - a.createdAt);
    const subs = [...this.subAgentRuns.values()].sort((a, b) => b.createdAt - a.createdAt);
    const activeOrchestratorRuns = orchestrators.filter(run => isActiveRunStatus(run.status));
    const activeSubAgentRuns = subs.filter(run => isActiveRunStatus(run.status));
    const recentCompletedOrchestratorRuns = orchestrators.filter(run => run.status === 'completed').slice(0, 8);
    const recentCompletedSubAgentRuns = subs.filter(run => run.status === 'completed').slice(0, 12);
    const recentFailedRuns = [
      ...orchestrators.filter(run => run.status === 'failed'),
      ...subs.filter(run => run.status === 'failed'),
    ].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
    const visibleRunIds = new Set([
      ...activeOrchestratorRuns.map(run => run.id),
      ...activeSubAgentRuns.map(run => run.id),
      ...recentCompletedOrchestratorRuns.map(run => run.id),
      ...recentCompletedSubAgentRuns.map(run => run.id),
      ...recentFailedRuns.map(run => run.id),
    ]);
    const tracesByRunId: Record<string, RunTraceEventDto[]> = {};
    for (const id of visibleRunIds) tracesByRunId[id] = this.tracesFor(id).slice(-20);
    return {
      now: new Date().toISOString(),
      activeOrchestratorRuns,
      activeSubAgentRuns,
      recentCompletedOrchestratorRuns,
      recentCompletedSubAgentRuns,
      recentFailedRuns,
      tracesByRunId,
      manifestsById: Object.fromEntries(this.manifestSnapshots),
      pendingApprovals: [...pendingApprovals],
    };
  }

  publicStatusView(snapshot: RunStatusSnapshot) {
    const visibleSubAgents = new Set([
      ...snapshot.activeSubAgentRuns.map(run => run.id),
      ...snapshot.recentCompletedSubAgentRuns.map(run => run.id),
      ...snapshot.recentFailedRuns
        .filter((run): run is SubAgentRunDto => 'orchestratorRunId' in run)
        .map(run => run.id),
    ]);
    const compactTrace = (runId: string) => (snapshot.tracesByRunId[runId] ?? [])
      .slice(-4)
      .map(trace => ({
        phase: trace.type,
        status: trace.status,
        summary: trace.summary.length > 160 ? `${trace.summary.slice(0, 160)}…` : trace.summary,
      }));
    const compactSubAgent = (run: SubAgentRunDto) => ({
      label: run.label,
      purpose: run.purpose,
      status: run.status,
      instruction: run.instruction.replace(/\s+/g, ' ').trim().slice(0, 220),
      provider: run.providerId,
      model: run.model,
      phase: compactTrace(run.id),
      outputSummary: run.output?.summary,
      output: run.output?.content?.replace(/\s+/g, ' ').trim().slice(0, 280),
    });
    const pendingApprovals = snapshot.pendingApprovals
      .filter(approval => approval.status === 'pending')
      .map(approval => ({
        title: approval.title,
        summary: approval.summary,
        reason: approval.reason,
        action: approval.action,
        fileCount: approval.files?.length ?? 0,
      }));

    return {
      now: snapshot.now,
      counts: {
        activeOrchestratorRuns: snapshot.activeOrchestratorRuns.length,
        activeSubAgentRuns: snapshot.activeSubAgentRuns.length,
        pendingApprovals: pendingApprovals.length,
        recentCompleted: snapshot.recentCompletedSubAgentRuns.length,
        recentFailed: snapshot.recentFailedRuns.length,
      },
      activeTasks: snapshot.activeOrchestratorRuns.map(run => ({
        request: run.userInstruction.replace(/\s+/g, ' ').trim().slice(0, 180),
        status: run.status,
        phase: compactTrace(run.id),
        subAgents: run.subAgentRunIds
          .map(id => snapshot.activeSubAgentRuns.find(sub => sub.id === id) ?? this.subAgentRuns.get(id))
          .filter(isSubAgentRunDto)
          .filter(sub => visibleSubAgents.has(sub.id))
          .map(compactSubAgent),
      })),
      pendingApprovals,
      recentCompleted: snapshot.recentCompletedSubAgentRuns.slice(0, 5).map(compactSubAgent),
      recentFailed: snapshot.recentFailedRuns.slice(0, 5).map(run => ({
        kind: isSubAgentRunDto(run) ? 'sub_agent' : 'orchestrator',
        label: 'label' in run ? run.label : 'Orchestrator',
        status: run.status,
        summary: isSubAgentRunDto(run) ? run.output?.summary : run.finalAnswer,
      })),
    };
  }
}

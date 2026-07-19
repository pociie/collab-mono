import { Injectable } from '@nestjs/common';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../domain/prompt-run/index.js';
import type {
  PromptRunLifecycleStatus,
  RuntimeManifestSnapshot,
} from '../../../domain/prompt-run/index.js';
import type {
  RunSessionPersistence,
} from '../../../application/ports/outbound/run/run-session-persistence.js';
import type {
  SessionPersistence,
} from '../../../application/ports/outbound/session/session-persistence.js';
import { RunSessionHandoffArtifact } from './run-session-handoff-artifact.js';
import { RunSessionReloadRequestArtifact } from './run-session-reload-request-artifact.js';

@Injectable()
export class RunSessionPersistenceService implements RunSessionPersistence {
  private readonly persistenceByRunId = new Map<string, SessionPersistence>();

  attachOrchestratorRun(run: OrchestratorRun, content: string, persist?: SessionPersistence): void {
    if (!persist) return;
    this.persistenceByRunId.set(run.id, persist);
    void persist.store.ensureSession({
      sessionId: persist.sessionId,
      teamId: persist.teamId,
      projectId: persist.projectId,
      workspacePath: persist.workspacePath,
      createdAt: run.createdAt,
    }).catch(() => {});
    void persist.store.appendRun({
      sessionId: persist.sessionId,
      runId: run.id,
      requestRefId: run.requestRefId,
      kind: 'orchestrator',
      status: run.status,
      createdAt: run.createdAt,
    }).catch(() => {});
    void persist.store.appendMessage({
      sessionId: persist.sessionId,
      messageId: `${run.requestRefId}:user`,
      requestRefId: run.requestRefId,
      role: 'user',
      content,
      createdAt: run.createdAt,
    }).catch(() => {});
  }

  attachSubAgentRun(run: SubAgentRun, orchestratorRunId: string): void {
    const persist = this.persistenceByRunId.get(orchestratorRunId);
    if (!persist) return;
    this.persistenceByRunId.set(run.id, persist);
    void persist.store.appendRun({
      sessionId: persist.sessionId,
      runId: run.id,
      kind: 'sub_agent',
      status: run.status,
      agentLabel: run.label,
      instruction: run.instruction,
      createdAt: run.createdAt,
    }).catch(() => {});
  }

  appendTrace(trace: RunTraceEvent): void {
    const persist = this.persistenceByRunId.get(trace.runId);
    if (!persist || trace.type === 'reasoning_delta') return;
    void RunSessionReloadRequestArtifact.write(persist, trace).catch(() => {});
    void persist.store.appendTrace({
      sessionId: persist.sessionId,
      traceId: trace.id,
      runId: trace.runId,
      type: trace.type,
      status: trace.status,
      summary: trace.summary,
      detail: trace.detail,
      createdAt: trace.ts,
    }).catch(() => {});
  }

  updateRunStatus(runId: string, status: PromptRunLifecycleStatus | undefined): void {
    if (!status) return;
    const persist = this.persistenceByRunId.get(runId);
    if (!persist) return;
    void persist.store.updateRunStatus(runId, status).catch(() => {});
  }

  appendRunOutput(run: SubAgentRun, output: SubAgentRun['output']): void {
    if (!output) return;
    const persist = this.persistenceByRunId.get(run.id);
    if (!persist) return;
    void persist.store.appendRunOutput({
      sessionId: persist.sessionId,
      runId: run.id,
      source: run.label,
      summary: output.summary,
      content: output.content,
      createdAt: Date.now(),
    }).catch(() => {});
  }

  appendAssistantMessage(run: OrchestratorRun, finalAnswer: string | undefined): void {
    if (!finalAnswer) return;
    const persist = this.persistenceByRunId.get(run.id);
    if (!persist) return;
    void persist.store.appendMessage({
      sessionId: persist.sessionId,
      messageId: `${run.requestRefId}:assistant`,
      requestRefId: run.requestRefId,
      role: 'assistant',
      content: finalAnswer,
      createdAt: Date.now(),
    }).catch(() => {});
  }

  appendManifest(manifest: RuntimeManifestSnapshot): void {
    const persist = this.persistenceByRunId.get(manifest.runId);
    if (!persist) return;
    void RunSessionHandoffArtifact.write(persist, manifest).catch(() => {});
    void persist.store.appendManifest({
      sessionId: persist.sessionId,
      manifestSnapshotId: manifest.id,
      runId: manifest.runId,
      provider: manifest.providerId,
      model: manifest.model,
      loadedContext: manifest.loadedContext,
      handoff: manifest.handoffPackage
        ? { flow: manifest.handoff, package: manifest.handoffPackage }
        : manifest.handoff,
      createdAt: Date.now(),
    }).catch(() => {});
  }
}

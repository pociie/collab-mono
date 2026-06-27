import { Injectable } from '@nestjs/common';
import { runPersistence, type SessionPersistence } from '../../../application/services/session/session-persistence.js';
import type {
  OrchestratorRunDto,
  RunStatus,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
} from '../../../application/services/types.js';
import type { RunSessionPersistence } from '../../../application/ports/outbound/chat-prompt-ports.js';

@Injectable()
export class RunSessionPersistenceService implements RunSessionPersistence {
  attachOrchestratorRun(run: OrchestratorRunDto, content: string, persist?: SessionPersistence): void {
    if (!persist) return;
    runPersistence.set(run.id, persist);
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

  attachSubAgentRun(run: SubAgentRunDto, orchestratorRunId: string): void {
    const persist = runPersistence.get(orchestratorRunId);
    if (!persist) return;
    runPersistence.set(run.id, persist);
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

  appendTrace(trace: RunTraceEventDto): void {
    const persist = runPersistence.get(trace.runId);
    if (!persist || trace.type === 'reasoning_delta') return;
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

  updateRunStatus(runId: string, status: RunStatus | undefined): void {
    if (!status) return;
    const persist = runPersistence.get(runId);
    if (!persist) return;
    void persist.store.updateRunStatus(runId, status).catch(() => {});
  }

  appendRunOutput(run: SubAgentRunDto, output: SubAgentRunDto['output']): void {
    if (!output) return;
    const persist = runPersistence.get(run.id);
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

  appendAssistantMessage(run: OrchestratorRunDto, finalAnswer: string | undefined): void {
    if (!finalAnswer) return;
    const persist = runPersistence.get(run.id);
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

  appendManifest(manifest: RuntimeManifestSnapshotDto): void {
    const persist = runPersistence.get(manifest.runId);
    if (!persist) return;
    void persist.store.appendManifest({
      sessionId: persist.sessionId,
      manifestSnapshotId: manifest.id,
      runId: manifest.runId,
      provider: manifest.providerId,
      model: manifest.model,
      loadedContext: manifest.loadedContext,
      handoff: manifest.handoff,
      createdAt: Date.now(),
    }).catch(() => {});
  }
}

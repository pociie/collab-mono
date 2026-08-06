import { Injectable } from '@nestjs/common';
import { RuntimeWorkSessionCompatibility } from '@collab/feature-agent-runtime/runtime-orchestration';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../domain/prompt-run/index.js';
import { PromptRunLifecycle } from '../../../domain/prompt-run/index.js';
import type {
  PromptRunLifecycleStatus,
  RuntimeManifestSnapshot,
} from '../../../domain/prompt-run/index.js';
import type { RunSessionPersistence } from '../../../application/ports/outbound/run/run-session-persistence.js';
import type { SessionPersistence } from '../../../application/ports/outbound/session/session-persistence.js';
import { RunSessionHandoffArtifact } from './run-session-handoff-artifact.js';
import { RunSessionReloadRequestArtifact } from './run-session-reload-request-artifact.js';

@Injectable()
export class RunSessionPersistenceService implements RunSessionPersistence {
  private readonly persistenceByRunId = new Map<string, SessionPersistence>();
  private readonly orchestratorRunIds = new Set<string>();

  attachOrchestratorRun(run: OrchestratorRun, content: string, persist?: SessionPersistence): void {
    if (!persist) return;
    this.orchestratorRunIds.add(run.id);
    this.persistenceByRunId.set(run.id, persist);
    void persist.store
      .ensureSession({
        sessionId: persist.sessionId,
        teamId: persist.teamId,
        projectId: persist.projectId,
        workspacePath: persist.workspacePath,
        createdAt: run.createdAt,
      })
      .catch(() => {});
    void persist.store
      .appendRun({
        sessionId: persist.sessionId,
        runId: run.id,
        requestRefId: run.requestRefId,
        kind: 'orchestrator',
        status: run.status,
        createdAt: run.createdAt,
      })
      .catch(() => {});
    void persist.store
      .appendMessage({
        sessionId: persist.sessionId,
        messageId: `${run.requestRefId}:user`,
        requestRefId: run.requestRefId,
        role: 'user',
        content,
        createdAt: run.createdAt,
      })
      .catch(() => {});

    const createdAt = new Date(run.createdAt).toISOString();
    const composition = RuntimeWorkSessionCompatibility.composition(persist.sessionId, createdAt);
    const execution = RuntimeWorkSessionCompatibility.orchestratorBinding({
      sessionId: persist.sessionId,
      runId: run.id,
      agentId: 'orchestrator',
      objective: content,
      createdAt,
      status: run.status,
    });
    this.ignore(persist.store.appendComposition?.(composition));
    this.ignore(persist.store.appendAgentBinding?.(execution.binding));
    this.ignore(persist.store.appendAssignment?.(execution.assignment));
    this.ignore(
      persist.store.appendSessionEvent?.({
        eventId: `session:${run.id}:attached`,
        sessionId: persist.sessionId,
        runId: run.id,
        assignmentId: execution.assignment.assignmentId,
        type: 'assignment_attached',
        status: run.status,
        correlationId: run.requestRefId,
        createdAt,
      }),
    );
  }

  attachSubAgentRun(run: SubAgentRun, orchestratorRunId: string): void {
    const persist = this.persistenceByRunId.get(orchestratorRunId);
    if (!persist) return;
    this.persistenceByRunId.set(run.id, persist);
    void persist.store
      .appendRun({
        sessionId: persist.sessionId,
        runId: run.id,
        kind: 'sub_agent',
        status: run.status,
        agentLabel: run.label,
        instruction: run.instruction,
        createdAt: run.createdAt,
      })
      .catch(() => {});
    const createdAt = new Date(run.createdAt).toISOString();
    const execution = RuntimeWorkSessionCompatibility.subAgentBinding({
      sessionId: persist.sessionId,
      runId: run.id,
      parentRunId: orchestratorRunId,
      agentId: run.label,
      objective: run.instruction,
      createdAt,
      provider: run.providerId,
      model: run.model,
      status: run.status,
    });
    this.ignore(persist.store.appendAgentBinding?.(execution.binding));
    this.ignore(persist.store.appendAssignment?.(execution.assignment));
    this.ignore(
      persist.store.appendSessionEvent?.({
        eventId: `session:${run.id}:attached`,
        sessionId: persist.sessionId,
        runId: run.id,
        assignmentId: execution.assignment.assignmentId,
        type: 'sub_agent_assignment_attached',
        status: run.status,
        correlationId: orchestratorRunId,
        causationId: `session:${orchestratorRunId}:attached`,
        createdAt,
      }),
    );
  }

  appendTrace(trace: RunTraceEvent): void {
    const persist = this.persistenceByRunId.get(trace.runId);
    if (!persist || trace.type === 'reasoning_delta') return;
    void RunSessionReloadRequestArtifact.write(persist, trace).catch(() => {});
    void persist.store
      .appendTrace({
        sessionId: persist.sessionId,
        traceId: trace.id,
        runId: trace.runId,
        type: trace.type,
        status: trace.status,
        summary: trace.summary,
        detail: trace.detail,
        createdAt: trace.ts,
      })
      .catch(() => {});
    this.ignore(
      persist.store.appendSessionEvent?.({
        eventId: `session:${trace.id}`,
        sessionId: persist.sessionId,
        runId: trace.runId,
        assignmentId: RuntimeWorkSessionCompatibility.assignmentId(trace.runId),
        type: trace.type,
        status: trace.status ?? 'recorded',
        payload: trace.detail === undefined ? undefined : { detail: trace.detail },
        createdAt: new Date(trace.ts).toISOString(),
      }),
    );
  }

  updateRunStatus(runId: string, status: PromptRunLifecycleStatus | undefined): void {
    if (!status) return;
    const persist = this.persistenceByRunId.get(runId);
    if (!persist) return;
    void persist.store.updateRunStatus(runId, status).catch(() => {});
    const updatedAt = new Date().toISOString();
    this.ignore(
      persist.store.updateAssignmentStatus?.(
        RuntimeWorkSessionCompatibility.assignmentId(runId),
        status,
        updatedAt,
      ),
    );
    if (this.orchestratorRunIds.has(runId)) {
      const sessionState = PromptRunLifecycle.at(status).workSessionState();
      if (sessionState) {
        this.ignore(persist.store.updateSessionState?.(persist.sessionId, sessionState, updatedAt));
      }
    }
    this.ignore(
      persist.store.appendSessionEvent?.({
        eventId: `session:${runId}:status:${status}:${updatedAt}`,
        sessionId: persist.sessionId,
        runId,
        assignmentId: RuntimeWorkSessionCompatibility.assignmentId(runId),
        type: 'assignment_status_changed',
        status,
        createdAt: updatedAt,
      }),
    );
  }

  appendRunOutput(run: SubAgentRun, output: SubAgentRun['output']): void {
    if (!output) return;
    const persist = this.persistenceByRunId.get(run.id);
    if (!persist) return;
    void persist.store
      .appendRunOutput({
        sessionId: persist.sessionId,
        runId: run.id,
        source: run.label,
        summary: output.summary,
        content: output.content,
        createdAt: Date.now(),
      })
      .catch(() => {});
    const createdAt = new Date().toISOString();
    this.ignore(
      persist.store.appendSessionEvent?.({
        eventId: `session:${run.id}:output`,
        sessionId: persist.sessionId,
        runId: run.id,
        assignmentId: RuntimeWorkSessionCompatibility.assignmentId(run.id),
        type: 'assignment_output_recorded',
        status: run.status,
        payload: { kind: output.kind, summary: output.summary },
        createdAt,
      }),
    );
  }

  appendAssistantMessage(run: OrchestratorRun, finalAnswer: string | undefined): void {
    if (!finalAnswer) return;
    const persist = this.persistenceByRunId.get(run.id);
    if (!persist) return;
    void persist.store
      .appendMessage({
        sessionId: persist.sessionId,
        messageId: `${run.requestRefId}:assistant`,
        requestRefId: run.requestRefId,
        role: 'assistant',
        content: finalAnswer,
        createdAt: Date.now(),
      })
      .catch(() => {});
  }

  appendManifest(manifest: RuntimeManifestSnapshot): void {
    const persist = this.persistenceByRunId.get(manifest.runId);
    if (!persist) return;
    void RunSessionHandoffArtifact.write(persist, manifest).catch(() => {});
    void persist.store
      .appendManifest({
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
      })
      .catch(() => {});
  }

  private ignore(operation: Promise<void> | undefined): void {
    void operation?.catch(() => {});
  }
}

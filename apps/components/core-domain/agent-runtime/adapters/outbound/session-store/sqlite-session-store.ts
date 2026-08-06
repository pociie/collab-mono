// 로컬 SQLite 세션 저장소 (node:sqlite, DatabaseSync).
//
// features/agent-runtime가 소유하는 SessionRecallPort 구현. 동기 API를 Promise로 감싸
// 향후 transport 경계 승격에 대비한다. node:sqlite를 쓸 수 없는 런타임에서는
// no-op 저장소로 폴백한다(recall은 빈 결과를 반환하고, gateway는 hot cache로 동작).
//
// 설계 문서: resources/plan/context-engineering-session-store.md

import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import { CHAT_SESSION_SCHEMA } from './chat-session-schema.js';
import { SqliteSessionProjectionWriter } from './sqlite-session-projection-writer.js';
import type {
  AppendManifestInput,
  AppendMessageInput,
  AppendRunInput,
  AppendRunOutputInput,
  AppendTraceInput,
  EnsureSessionInput,
  RunRecallSnapshot,
  SessionRecallHit,
  SessionRecallKind,
  SessionRecallPort,
  SessionRecallSearchInput,
} from '../../../application/ports/outbound/session-recall-port.js';
import type {
  RuntimeSessionAgentBindingSnapshot,
  RuntimeSessionAssignmentSnapshot,
  RuntimeSessionCompositionSnapshot,
  RuntimeSessionDecisionSnapshot,
  RuntimeSessionEventSnapshot,
  RuntimeSessionOwnershipClaimSnapshot,
  RuntimeSessionState,
} from '../../../domain/runtime-session/runtime-work-session.js';

const require = createRequire(import.meta.url);

type SqliteModule = { DatabaseSync: new (path: string) => DatabaseSyncInstance };

function loadSqlite(): SqliteModule | null {
  try {
    return require('node:sqlite') as SqliteModule;
  } catch {
    return null;
  }
}

// node:sqlite는 undefined 바인딩을 거부한다. undefined → null로 정규화한다.
function nv(value: string | number | undefined): string | number | null {
  return value === undefined ? null : value;
}

const DEFAULT_SEARCH_LIMIT = 12;

// FTS5 MATCH 표현식으로 안전하게 변환한다. 각 토큰을 큰따옴표로 감싸 특수문자를
// 이스케이프하고 OR로 연결한다.
function toMatchExpression(query: string): string | null {
  const tokens = query
    .split(/\s+/)
    .map(token => token.trim())
    .filter(Boolean)
    .map(token => `"${token.replace(/"/g, '""')}"`);
  return tokens.length > 0 ? tokens.join(' OR ') : null;
}

// loadedContext(unknown) → FTS 본문 텍스트. label/excerpt를 가진 항목 배열을 가정하되
// 형태가 다르면 JSON 직렬화로 폴백한다.
function loadedContextBody(loadedContext: unknown): string {
  if (Array.isArray(loadedContext)) {
    return loadedContext
      .map(item => {
        if (item && typeof item === 'object') {
          const record = item as Record<string, unknown>;
          return [record['label'], record['path'], record['excerpt']]
            .filter((part): part is string => typeof part === 'string' && part.length > 0)
            .join(' · ');
        }
        return typeof item === 'string' ? item : '';
      })
      .filter(Boolean)
      .join('\n');
  }
  if (loadedContext == null) return '';
  try {
    return JSON.stringify(loadedContext);
  } catch {
    return '';
  }
}

function handoffBody(handoff: unknown): string {
  if (!handoff || typeof handoff !== 'object') return '';
  try {
    const record = handoff as Record<string, unknown>;
    const pkg =
      record['package'] && typeof record['package'] === 'object'
        ? (record['package'] as Record<string, unknown>)
        : record;
    const task =
      pkg['task'] && typeof pkg['task'] === 'object'
        ? (pkg['task'] as Record<string, unknown>)
        : undefined;
    const summary =
      pkg['summary'] && typeof pkg['summary'] === 'object'
        ? (pkg['summary'] as Record<string, unknown>)
        : undefined;
    const selected =
      pkg['selectedCapabilities'] && typeof pkg['selectedCapabilities'] === 'object'
        ? (pkg['selectedCapabilities'] as Record<string, unknown>)
        : undefined;
    const parts = [
      task?.['instruction'],
      task?.['route'],
      summary?.['status'],
      Array.isArray(summary?.['files']) ? summary?.['files'].join(' ') : undefined,
      Array.isArray(summary?.['decisions']) ? summary?.['decisions'].join(' ') : undefined,
      Array.isArray(summary?.['blockers']) ? summary?.['blockers'].join(' ') : undefined,
      Array.isArray(summary?.['next']) ? summary?.['next'].join(' ') : undefined,
      Array.isArray(selected?.['skills']) ? selected?.['skills'].join(' ') : undefined,
      Array.isArray(selected?.['mcps']) ? selected?.['mcps'].join(' ') : undefined,
    ];
    return parts
      .filter((part): part is string => typeof part === 'string' && part.length > 0)
      .join('\n');
  } catch {
    return '';
  }
}

function noopSessionStore(): SessionRecallPort {
  return {
    async ensureSession() {},
    async appendMessage() {},
    async appendRun() {},
    async appendRunOutput() {},
    async updateRunStatus() {},
    async appendTrace() {},
    async appendManifest() {},
    async appendComposition() {},
    async appendAgentBinding() {},
    async appendAssignment() {},
    async updateAssignmentStatus() {},
    async appendOwnershipClaim() {},
    async appendDecision() {},
    async appendSessionEvent() {},
    async updateSessionState() {},
    async search() {
      return [];
    },
    async getRunRecall() {
      return null;
    },
  };
}

export interface CreateSqliteSessionStoreInput {
  // 로컬 DB 파일 경로. 예) <workspaceRoot>/.collab/memory/session.db
  readonly dbPath: string;
}

export function createSqliteSessionStore(input: CreateSqliteSessionStoreInput): SessionRecallPort {
  const sqlite = loadSqlite();
  if (!sqlite) return noopSessionStore();

  let db: DatabaseSyncInstance;
  try {
    if (input.dbPath !== ':memory:') {
      mkdirSync(dirname(input.dbPath), { recursive: true });
    }
    db = new sqlite.DatabaseSync(input.dbPath);
    db.exec(CHAT_SESSION_SCHEMA);
  } catch {
    return noopSessionStore();
  }

  const projection =
    input.dbPath === ':memory:'
      ? undefined
      : new SqliteSessionProjectionWriter(dirname(input.dbPath), db);
  const project = (operation: (() => void) | undefined): void => {
    try {
      operation?.();
    } catch {
      // SQLite remains canonical; a checkpoint can rebuild stale projections.
    }
  };
  project(() => projection?.initialize());

  const insertFts = db.prepare(
    `INSERT INTO recall_fts (kind, ref_id, session_id, run_id, source, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  function indexRecall(
    kind: SessionRecallKind,
    refId: string,
    sessionId: string,
    runId: string | null,
    source: string,
    body: string,
    createdAt: number,
  ): void {
    if (!body.trim()) return;
    insertFts.run(kind, refId, sessionId, nv(runId ?? undefined), source, body, createdAt);
  }

  return {
    async ensureSession(i: EnsureSessionInput) {
      db.prepare(
        `INSERT INTO session (session_id, team_id, project_id, workspace_path, created_at, last_active_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(session_id) DO UPDATE SET last_active_at = excluded.last_active_at`,
      ).run(
        i.sessionId,
        nv(i.teamId),
        nv(i.projectId),
        nv(i.workspacePath),
        i.createdAt,
        i.createdAt,
      );
      const createdAt = new Date(i.createdAt).toISOString();
      db.prepare(
        `INSERT INTO work_session
           (session_id, team_id, project_id, workspace_path, state, revision, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'initializing', 1, ?, ?)
         ON CONFLICT(session_id) DO UPDATE SET
           team_id = COALESCE(excluded.team_id, work_session.team_id),
           project_id = COALESCE(excluded.project_id, work_session.project_id),
           workspace_path = COALESCE(excluded.workspace_path, work_session.workspace_path),
           updated_at = excluded.updated_at`,
      ).run(i.sessionId, nv(i.teamId), nv(i.projectId), nv(i.workspacePath), createdAt, createdAt);
      project(() => projection?.ensureSession(i.sessionId));
    },

    async appendMessage(i: AppendMessageInput) {
      db.prepare(
        `INSERT OR IGNORE INTO message
           (message_id, session_id, request_ref_id, role, content, created_at, parent_message_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        i.messageId,
        i.sessionId,
        nv(i.requestRefId),
        i.role,
        i.content,
        i.createdAt,
        nv(i.parentMessageId),
      );
      indexRecall('message', i.messageId, i.sessionId, null, i.role, i.content, i.createdAt);
    },

    async appendRun(i: AppendRunInput) {
      db.prepare(
        `INSERT OR IGNORE INTO run
           (run_id, session_id, request_ref_id, kind, status, agent_label, instruction, manifest_snapshot_id, output_summary, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        i.runId,
        i.sessionId,
        nv(i.requestRefId),
        i.kind,
        i.status,
        nv(i.agentLabel),
        nv(i.instruction),
        nv(i.manifestSnapshotId),
        nv(i.outputSummary),
        i.createdAt,
      );
      if (i.outputSummary) {
        indexRecall(
          'run_output',
          i.runId,
          i.sessionId,
          i.runId,
          i.agentLabel ?? i.kind,
          i.outputSummary,
          i.createdAt,
        );
      }
      project(() => projection?.refreshRun(i.sessionId, i.runId));
    },

    async appendRunOutput(i: AppendRunOutputInput) {
      db.prepare(`UPDATE run SET output_summary = ? WHERE run_id = ?`).run(i.summary, i.runId);
      indexRecall(
        'run_output',
        i.runId,
        i.sessionId,
        i.runId,
        i.source,
        i.content && i.content.trim() ? i.content : i.summary,
        i.createdAt,
      );
      project(() => projection?.refreshRun(i.sessionId, i.runId));
    },

    async updateRunStatus(runId: string, status: string) {
      db.prepare(`UPDATE run SET status = ? WHERE run_id = ?`).run(status, runId);
      const row = db.prepare(`SELECT session_id FROM run WHERE run_id = ?`).get(runId) as
        | Record<string, unknown>
        | undefined;
      if (row?.['session_id']) {
        project(() => projection?.refreshRun(String(row['session_id']), runId));
      }
    },

    async appendTrace(i: AppendTraceInput) {
      db.prepare(
        `INSERT OR IGNORE INTO trace_event
           (trace_id, session_id, run_id, type, status, summary, detail_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        i.traceId,
        i.sessionId,
        i.runId,
        i.type,
        nv(i.status),
        i.summary,
        i.detail === undefined ? null : JSON.stringify(i.detail),
        i.createdAt,
      );
      indexRecall('trace', i.traceId, i.sessionId, i.runId, i.type, i.summary, i.createdAt);
      project(() => projection?.refreshRun(i.sessionId, i.runId));
    },

    async appendManifest(i: AppendManifestInput) {
      db.prepare(
        `INSERT OR IGNORE INTO manifest_snapshot
           (manifest_snapshot_id, session_id, run_id, provider, model, loaded_context_json, handoff_json, budget_report_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        i.manifestSnapshotId,
        i.sessionId,
        i.runId,
        nv(i.provider),
        nv(i.model),
        i.loadedContext === undefined ? null : JSON.stringify(i.loadedContext),
        i.handoff === undefined ? null : JSON.stringify(i.handoff),
        i.budgetReport === undefined ? null : JSON.stringify(i.budgetReport),
        i.createdAt,
      );
      indexRecall(
        'manifest_context',
        i.manifestSnapshotId,
        i.sessionId,
        i.runId,
        [i.provider, i.model].filter(Boolean).join(' · ') || 'manifest',
        [loadedContextBody(i.loadedContext), handoffBody(i.handoff)].filter(Boolean).join('\n'),
        i.createdAt,
      );
      if (i.budgetReport !== undefined) {
        project(() =>
          projection?.writeMetric(i.sessionId, `manifest-${i.manifestSnapshotId}`, i.budgetReport),
        );
      }
    },

    async appendComposition(i: RuntimeSessionCompositionSnapshot) {
      db.prepare(
        `INSERT INTO composition_snapshot
           (composition_id, session_id, loop_id, framework_catalog_ref,
            project_authority_map_ref, merge_order_json, coordinator_mode,
            integration_owner_binding_ref, profile_refs_json, human_gates_json,
            user_runtime_selection_ref, narrowed_fields_json, source_digest, resolved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(composition_id) DO UPDATE SET
           project_authority_map_ref = excluded.project_authority_map_ref,
           merge_order_json = excluded.merge_order_json,
           coordinator_mode = excluded.coordinator_mode,
           integration_owner_binding_ref = excluded.integration_owner_binding_ref,
           profile_refs_json = excluded.profile_refs_json,
           human_gates_json = excluded.human_gates_json,
           user_runtime_selection_ref = excluded.user_runtime_selection_ref,
           narrowed_fields_json = excluded.narrowed_fields_json,
           source_digest = excluded.source_digest,
           resolved_at = excluded.resolved_at`,
      ).run(
        i.compositionId,
        i.sessionId,
        i.loopId,
        i.frameworkCatalogRef,
        nv(i.projectAuthorityMapRef),
        JSON.stringify(i.mergeOrder),
        i.coordinatorMode,
        nv(i.integrationOwnerBindingRef),
        JSON.stringify(i.profileRefs),
        JSON.stringify(i.humanGates),
        nv(i.userRuntimeSelectionRef),
        JSON.stringify(i.narrowedFields),
        nv(i.sourceDigest),
        i.resolvedAt,
      );
      db.prepare(
        `UPDATE work_session SET
           composition_ref = ?, coordinator_mode = ?,
           integration_owner_binding_ref = ?, updated_at = ?
         WHERE session_id = ?`,
      ).run(
        i.compositionId,
        i.coordinatorMode,
        nv(i.integrationOwnerBindingRef),
        i.resolvedAt,
        i.sessionId,
      );
      project(() => projection?.refreshSession(i.sessionId));
      project(() => projection?.refreshIndex());
    },

    async appendAgentBinding(i: RuntimeSessionAgentBindingSnapshot) {
      db.prepare(
        `INSERT INTO agent_binding
           (binding_id, composition_id, session_id, agent_id, responsibility_class,
            source_layer, profile_ref, activation, authority_mode, outcome_contract,
            output_contract, parent_binding_id, validator_binding_id,
            decision_scopes_json, non_authority_json, delegation_policy_json,
            commit_boundary, escalation_triggers_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(binding_id) DO UPDATE SET
           composition_id = excluded.composition_id,
           agent_id = excluded.agent_id,
           responsibility_class = excluded.responsibility_class,
           source_layer = excluded.source_layer,
           profile_ref = excluded.profile_ref,
           activation = excluded.activation,
           authority_mode = excluded.authority_mode,
           outcome_contract = excluded.outcome_contract,
           output_contract = excluded.output_contract,
           parent_binding_id = excluded.parent_binding_id,
           validator_binding_id = excluded.validator_binding_id,
           decision_scopes_json = excluded.decision_scopes_json,
           non_authority_json = excluded.non_authority_json,
           delegation_policy_json = excluded.delegation_policy_json,
           commit_boundary = excluded.commit_boundary,
           escalation_triggers_json = excluded.escalation_triggers_json`,
      ).run(
        i.bindingId,
        i.compositionId,
        i.sessionId,
        i.agentId,
        i.responsibilityClass,
        i.sourceLayer,
        nv(i.profileRef),
        i.activation,
        i.authorityMode,
        i.outcomeContract,
        i.outputContract,
        nv(i.parentBindingId),
        nv(i.validatorBindingId),
        JSON.stringify(i.decisionScopes),
        JSON.stringify(i.nonAuthority),
        JSON.stringify(i.delegationPolicy),
        i.commitBoundary,
        JSON.stringify(i.escalationTriggers),
      );
    },

    async appendAssignment(i: RuntimeSessionAssignmentSnapshot) {
      db.prepare(
        `INSERT INTO assignment
           (assignment_id, session_id, run_id, parent_assignment_id, binding_id,
            worker_ref, agent_id, objective, output_contract, status, read_refs_json,
            write_scope_json, resource_claim_refs_json, validation_refs_json,
            stop_conditions_json, user_runtime_selection_ref, narrowed_fields_json,
            created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(assignment_id) DO UPDATE SET
           binding_id = excluded.binding_id,
           worker_ref = excluded.worker_ref,
           agent_id = excluded.agent_id,
           objective = excluded.objective,
           output_contract = excluded.output_contract,
           status = excluded.status,
           read_refs_json = excluded.read_refs_json,
           write_scope_json = excluded.write_scope_json,
           resource_claim_refs_json = excluded.resource_claim_refs_json,
           validation_refs_json = excluded.validation_refs_json,
           stop_conditions_json = excluded.stop_conditions_json,
           user_runtime_selection_ref = excluded.user_runtime_selection_ref,
           narrowed_fields_json = excluded.narrowed_fields_json,
           updated_at = excluded.updated_at`,
      ).run(
        i.assignmentId,
        i.sessionId,
        i.runId,
        nv(i.parentAssignmentId),
        i.bindingId,
        i.workerRef,
        i.agentId,
        i.objective,
        i.outputContract,
        i.status,
        JSON.stringify(i.readRefs),
        JSON.stringify(i.writeScope),
        JSON.stringify(i.resourceClaimRefs),
        JSON.stringify(i.validationRefs),
        JSON.stringify(i.stopConditions),
        nv(i.userRuntimeSelectionRef),
        JSON.stringify(i.narrowedFields),
        i.createdAt,
        i.updatedAt,
      );
      project(() => projection?.refreshAssignment(i.sessionId, i.assignmentId));
      project(() => projection?.refreshSession(i.sessionId));
    },

    async updateAssignmentStatus(assignmentId: string, status: string, updatedAt: string) {
      db.prepare(`UPDATE assignment SET status = ?, updated_at = ? WHERE assignment_id = ?`).run(
        status,
        updatedAt,
        assignmentId,
      );
      const row = db
        .prepare(`SELECT session_id FROM assignment WHERE assignment_id = ?`)
        .get(assignmentId) as Record<string, unknown> | undefined;
      if (row?.['session_id']) {
        const sessionId = String(row['session_id']);
        project(() => projection?.refreshAssignment(sessionId, assignmentId));
        project(() => projection?.refreshSession(sessionId));
      }
    },

    async appendOwnershipClaim(i: RuntimeSessionOwnershipClaimSnapshot) {
      db.prepare(
        `INSERT INTO ownership_claim
           (claim_id, session_id, assignment_id, owner_agent_id, scope_kind,
            scope_ref, mode, state, lease_expires_at, transferred_from_claim_id,
            created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(claim_id) DO UPDATE SET
           owner_agent_id = excluded.owner_agent_id,
           mode = excluded.mode,
           state = excluded.state,
           lease_expires_at = excluded.lease_expires_at,
           transferred_from_claim_id = excluded.transferred_from_claim_id,
           updated_at = excluded.updated_at`,
      ).run(
        i.claimId,
        i.sessionId,
        i.assignmentId,
        i.ownerAgentId,
        i.scopeKind,
        i.scopeRef,
        i.mode,
        i.state,
        nv(i.leaseExpiresAt),
        nv(i.transferredFromClaimId),
        i.createdAt,
        i.updatedAt,
      );
      project(() => projection?.refreshAssignment(i.sessionId, i.assignmentId));
      project(() => projection?.refreshSession(i.sessionId));
    },

    async appendDecision(i: RuntimeSessionDecisionSnapshot) {
      db.prepare(
        `INSERT OR IGNORE INTO decision_record
           (decision_id, session_id, assignment_id, kind, authority, outcome,
            rationale, evidence_refs_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        i.decisionId,
        i.sessionId,
        nv(i.assignmentId),
        i.kind,
        i.authority,
        i.outcome,
        i.rationale,
        JSON.stringify(i.evidenceRefs),
        i.createdAt,
      );
      project(() => projection?.writeDecision(i));
      project(() => projection?.refreshSession(i.sessionId));
    },

    async appendSessionEvent(i: RuntimeSessionEventSnapshot) {
      db.prepare(
        `INSERT OR IGNORE INTO session_event
           (event_id, session_id, slice_ref, run_id, assignment_id, type, status,
            correlation_id, causation_id, payload_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        i.eventId,
        i.sessionId,
        nv(i.sliceRef),
        nv(i.runId),
        nv(i.assignmentId),
        i.type,
        i.status,
        nv(i.correlationId),
        nv(i.causationId),
        i.payload === undefined ? null : JSON.stringify(i.payload),
        i.createdAt,
      );
      project(() => projection?.refreshSession(i.sessionId));
    },

    async updateSessionState(sessionId: string, state: RuntimeSessionState, updatedAt: string) {
      db.prepare(
        `UPDATE work_session
         SET state = ?, revision = revision + 1, updated_at = ?
         WHERE session_id = ?`,
      ).run(state, updatedAt, sessionId);
      project(() => projection?.refreshSession(sessionId));
      project(() => projection?.refreshIndex());
    },

    async getRunRecall(runId: string): Promise<RunRecallSnapshot | null> {
      const row = db
        .prepare(
          `SELECT run_id, kind, agent_label, instruction, output_summary, request_ref_id
           FROM run WHERE run_id = ?`,
        )
        .get(runId) as Record<string, unknown> | undefined;
      if (!row) return null;

      const outputRow = db
        .prepare(`SELECT body FROM recall_fts WHERE ref_id = ? AND kind = 'run_output' LIMIT 1`)
        .get(runId) as Record<string, unknown> | undefined;

      const requestRefId = row['request_ref_id'] ? String(row['request_ref_id']) : undefined;
      let userInstruction: string | undefined;
      let finalAnswer: string | undefined;
      if (requestRefId) {
        const messages = db
          .prepare(`SELECT role, content FROM message WHERE request_ref_id = ?`)
          .all(requestRefId) as Array<Record<string, unknown>>;
        for (const message of messages) {
          if (message['role'] === 'user') userInstruction = String(message['content']);
          if (message['role'] === 'assistant') finalAnswer = String(message['content']);
        }
      }

      return {
        runId: String(row['run_id']),
        kind: String(row['kind']) as RunRecallSnapshot['kind'],
        agentLabel: row['agent_label'] ? String(row['agent_label']) : undefined,
        instruction: row['instruction'] ? String(row['instruction']) : undefined,
        outputSummary: row['output_summary'] ? String(row['output_summary']) : undefined,
        outputContent: outputRow?.['body'] ? String(outputRow['body']) : undefined,
        userInstruction,
        finalAnswer,
      };
    },

    async search(i: SessionRecallSearchInput): Promise<readonly SessionRecallHit[]> {
      const match = toMatchExpression(i.query);
      if (!match) return [];
      const limit = i.limit ?? DEFAULT_SEARCH_LIMIT;
      const kindFilter = i.kinds && i.kinds.length > 0 ? i.kinds : null;

      const conditions = ['recall_fts MATCH ?'];
      const params: Array<string | number> = [match];
      if (i.sessionId) {
        conditions.push('session_id = ?');
        params.push(i.sessionId);
      }
      if (kindFilter) {
        conditions.push(`kind IN (${kindFilter.map(() => '?').join(', ')})`);
        params.push(...kindFilter);
      }
      params.push(limit);

      const rows = db
        .prepare(
          `SELECT kind, ref_id, session_id, run_id, source, body, created_at
           FROM recall_fts
           WHERE ${conditions.join(' AND ')}
           ORDER BY rank
           LIMIT ?`,
        )
        .all(...params) as Array<Record<string, unknown>>;

      return rows.map(row => ({
        kind: String(row['kind']) as SessionRecallKind,
        refId: String(row['ref_id']),
        sessionId: String(row['session_id']),
        runId: row['run_id'] ? String(row['run_id']) : undefined,
        excerpt: String(row['body'] ?? ''),
        source: String(row['source'] ?? ''),
        createdAt: Number(row['created_at'] ?? 0),
      }));
    },
  };
}

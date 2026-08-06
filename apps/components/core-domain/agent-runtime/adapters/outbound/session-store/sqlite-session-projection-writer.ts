import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { RuntimeSessionDecisionSnapshot } from '../../../domain/runtime-session/runtime-work-session.js';

const MEMORY_SCHEMA_VERSION = 3;
const PROJECTION_VERSION = 1;

function segment(value: string): string {
  return encodeURIComponent(value.trim() || 'unknown').replace(/\./g, '%2E');
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value ?? undefined;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function atomicJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  renameSync(temporary, path);
}

function sessionProjectionRoot(memoryRoot: string, sessionId: string): string {
  return resolve(memoryRoot, 'sessions', segment(sessionId));
}

/**
 * Replaceable filesystem views of the canonical SQLite ledger.
 * Runtime state changes must go through the store; these files are never read
 * back as authoritative state.
 */
export class SqliteSessionProjectionWriter {
  constructor(
    private readonly memoryRoot: string,
    private readonly db: DatabaseSync,
  ) {}

  initialize(): void {
    mkdirSync(resolve(this.memoryRoot, 'sessions'), { recursive: true });
    atomicJson(resolve(this.memoryRoot, 'schema-version.json'), {
      kind: 'collab-memory-schema',
      schemaVersion: MEMORY_SCHEMA_VERSION,
      projectionVersion: PROJECTION_VERSION,
      canonicalStore: 'session.db',
      generatedAt: new Date().toISOString(),
    });
    this.refreshIndex();
  }

  ensureSession(sessionId: string): void {
    const root = sessionProjectionRoot(this.memoryRoot, sessionId);
    for (const directory of ['runs', 'workers', 'handoffs', 'decisions', 'metrics']) {
      mkdirSync(resolve(root, directory), { recursive: true });
    }
    this.refreshSession(sessionId);
    this.refreshIndex();
  }

  refreshIndex(): void {
    const rows = this.db
      .prepare(
        `SELECT session_id, team_id, project_id, state, revision, plan_ref,
                readiness_ref, active_slice_ref, composition_ref, coordinator_mode,
                integration_owner_binding_ref, created_at, updated_at
         FROM work_session ORDER BY updated_at DESC`,
      )
      .all() as Array<Record<string, unknown>>;
    atomicJson(resolve(this.memoryRoot, 'index.json'), {
      kind: 'collab-memory-index',
      version: PROJECTION_VERSION,
      generatedAt: new Date().toISOString(),
      sessions: rows.map(row => ({
        sessionId: row['session_id'],
        teamId: row['team_id'] ?? undefined,
        projectId: row['project_id'] ?? undefined,
        state: row['state'],
        revision: row['revision'],
        planRef: row['plan_ref'] ?? undefined,
        readinessRef: row['readiness_ref'] ?? undefined,
        activeSliceRef: row['active_slice_ref'] ?? undefined,
        compositionRef: row['composition_ref'] ?? undefined,
        coordinatorMode: row['coordinator_mode'] ?? undefined,
        integrationOwnerBindingRef: row['integration_owner_binding_ref'] ?? undefined,
        createdAt: row['created_at'],
        updatedAt: row['updated_at'],
        projectionRef: `sessions/${segment(String(row['session_id']))}/current.json`,
      })),
    });
  }

  refreshSession(sessionId: string): void {
    const session = this.db
      .prepare(
        `SELECT session_id, team_id, project_id, workspace_path, state, revision,
                plan_ref, readiness_ref, active_slice_ref, composition_ref,
                coordinator_mode, integration_owner_binding_ref, created_at, updated_at
         FROM work_session WHERE session_id = ?`,
      )
      .get(sessionId) as Record<string, unknown> | undefined;
    if (!session) return;
    const assignments = this.db
      .prepare(
        `SELECT assignment_id, parent_assignment_id, run_id, binding_id, worker_ref,
                agent_id, objective, output_contract, status, updated_at
         FROM assignment WHERE session_id = ? ORDER BY created_at`,
      )
      .all(sessionId) as Array<Record<string, unknown>>;
    const claims = this.db
      .prepare(
        `SELECT claim_id, assignment_id, owner_agent_id, scope_kind, scope_ref,
                mode, state, lease_expires_at, updated_at
         FROM ownership_claim WHERE session_id = ? ORDER BY created_at`,
      )
      .all(sessionId) as Array<Record<string, unknown>>;
    const decisions = this.db
      .prepare(
        `SELECT decision_id, assignment_id, kind, authority, outcome, created_at
         FROM decision_record WHERE session_id = ? ORDER BY created_at`,
      )
      .all(sessionId) as Array<Record<string, unknown>>;
    const event = this.db
      .prepare(
        `SELECT MAX(event_offset) AS last_event_offset FROM session_event WHERE session_id = ?`,
      )
      .get(sessionId) as Record<string, unknown> | undefined;

    atomicJson(resolve(sessionProjectionRoot(this.memoryRoot, sessionId), 'current.json'), {
      kind: 'collab-memory-session-projection',
      version: PROJECTION_VERSION,
      generatedAt: new Date().toISOString(),
      session: {
        sessionId: session['session_id'],
        teamId: session['team_id'] ?? undefined,
        projectId: session['project_id'] ?? undefined,
        workspacePath: session['workspace_path'] ?? undefined,
        state: session['state'],
        revision: session['revision'],
        planRef: session['plan_ref'] ?? undefined,
        readinessRef: session['readiness_ref'] ?? undefined,
        activeSliceRef: session['active_slice_ref'] ?? undefined,
        compositionRef: session['composition_ref'] ?? undefined,
        coordinatorMode: session['coordinator_mode'] ?? undefined,
        integrationOwnerBindingRef: session['integration_owner_binding_ref'] ?? undefined,
        createdAt: session['created_at'],
        updatedAt: session['updated_at'],
      },
      lastEventOffset: event?.['last_event_offset'] ?? 0,
      assignments,
      ownershipClaims: claims,
      decisions,
    });
  }

  refreshRun(sessionId: string, runId: string): void {
    const run = this.db
      .prepare(
        `SELECT run_id, request_ref_id, kind, status, agent_label, instruction,
                manifest_snapshot_id, output_summary, created_at
         FROM run WHERE run_id = ? AND session_id = ?`,
      )
      .get(runId, sessionId) as Record<string, unknown> | undefined;
    if (!run) return;
    const traceCount = this.db
      .prepare(`SELECT COUNT(*) AS count FROM trace_event WHERE run_id = ?`)
      .get(runId) as Record<string, unknown>;
    atomicJson(
      resolve(
        sessionProjectionRoot(this.memoryRoot, sessionId),
        'runs',
        segment(runId),
        'current.json',
      ),
      {
        kind: 'collab-memory-run-projection',
        version: PROJECTION_VERSION,
        generatedAt: new Date().toISOString(),
        sessionId,
        ...run,
        traceCount: traceCount['count'],
      },
    );
  }

  refreshAssignment(sessionId: string, assignmentId: string): void {
    const assignment = this.db
      .prepare(`SELECT * FROM assignment WHERE assignment_id = ? AND session_id = ?`)
      .get(assignmentId, sessionId) as Record<string, unknown> | undefined;
    if (!assignment) return;
    const binding = this.db
      .prepare(`SELECT * FROM agent_binding WHERE binding_id = ?`)
      .get(String(assignment['binding_id'])) as Record<string, unknown> | undefined;
    atomicJson(
      resolve(
        sessionProjectionRoot(this.memoryRoot, sessionId),
        'workers',
        segment(assignmentId),
        'current.json',
      ),
      {
        kind: 'collab-memory-worker-projection',
        version: PROJECTION_VERSION,
        generatedAt: new Date().toISOString(),
        sessionId,
        assignment: {
          ...assignment,
          read_refs: parseJson(assignment['read_refs_json']),
          write_scope: parseJson(assignment['write_scope_json']),
          resource_claim_refs: parseJson(assignment['resource_claim_refs_json']),
          validation_refs: parseJson(assignment['validation_refs_json']),
          stop_conditions: parseJson(assignment['stop_conditions_json']),
          narrowed_fields: parseJson(assignment['narrowed_fields_json']),
        },
        binding: binding
          ? {
              ...binding,
              decision_scopes: parseJson(binding['decision_scopes_json']),
              non_authority: parseJson(binding['non_authority_json']),
              delegation_policy: parseJson(binding['delegation_policy_json']),
              escalation_triggers: parseJson(binding['escalation_triggers_json']),
            }
          : undefined,
      },
    );
  }

  writeDecision(input: RuntimeSessionDecisionSnapshot): void {
    atomicJson(
      resolve(
        sessionProjectionRoot(this.memoryRoot, input.sessionId),
        'decisions',
        `${segment(input.decisionId)}.json`,
      ),
      {
        artifactKind: 'collab-memory-decision-projection',
        version: PROJECTION_VERSION,
        ...input,
      },
    );
  }

  writeMetric(sessionId: string, metricId: string, metric: unknown): void {
    atomicJson(
      resolve(
        sessionProjectionRoot(this.memoryRoot, sessionId),
        'metrics',
        `${segment(metricId)}.json`,
      ),
      {
        kind: 'collab-memory-metric-projection',
        version: PROJECTION_VERSION,
        sessionId,
        observedAt: new Date().toISOString(),
        metric,
      },
    );
  }
}

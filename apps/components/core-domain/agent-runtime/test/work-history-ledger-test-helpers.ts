import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import { CHAT_SESSION_SCHEMA } from '../adapters/outbound/session-store/chat-session-schema.js';
import { PHASE_0R_MANAGED_DOCUMENT_IDENTITIES } from '../adapters/outbound/work-history-ledger/runtime-ledger-schema.js';

const require = createRequire(import.meta.url);

export function sha256(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export function temporaryLedgerPath(prefix = 'collab-work-history-ledger-'): {
  readonly root: string;
  readonly memoryRoot: string;
  readonly dbPath: string;
} {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const memoryRoot = join(root, '.collab', 'memory');
  return { root, memoryRoot, dbPath: join(memoryRoot, 'session.db') };
}

export function openDatabase(path: string): DatabaseSyncInstance {
  const sqlite = require('node:sqlite') as {
    readonly DatabaseSync: new (path: string) => DatabaseSyncInstance;
  };
  return new sqlite.DatabaseSync(path);
}

export function createPopulatedSchema3Fixture(dbPath: string): void {
  const db = openDatabase(dbPath);
  db.exec(CHAT_SESSION_SCHEMA);
  const occurredAt = '2026-08-10T00:00:00.000Z';
  db.prepare(
    `INSERT INTO session
       (session_id, workspace_path, created_at, last_active_at)
     VALUES ('session-1', '/workspace', ?, ?)`,
  ).run(Date.parse(occurredAt), Date.parse(occurredAt));
  db.prepare(
    `INSERT INTO work_session
       (session_id, workspace_path, state, revision, plan_ref, readiness_ref, active_slice_ref,
        created_at, updated_at)
     VALUES ('session-1', '/workspace', 'active', 7, 'plan:1', 'ready:1', 'slice:1', ?, ?)`,
  ).run(occurredAt, occurredAt);
  db.prepare(
    `INSERT INTO composition_snapshot
       (composition_id, session_id, loop_id, framework_catalog_ref, merge_order_json,
        coordinator_mode, profile_refs_json, human_gates_json, narrowed_fields_json,
        source_digest, resolved_at)
     VALUES ('composition:1', 'session-1', 'loop:1', 'catalog:1', '[]', 'bounded',
             '[]', '[]', '[]', ?, ?)`,
  ).run(sha256('composition:1'), occurredAt);
  db.prepare(
    `INSERT INTO agent_binding
       (binding_id, composition_id, session_id, agent_id, responsibility_class, source_layer,
        activation, authority_mode, outcome_contract, output_contract, decision_scopes_json,
        non_authority_json, delegation_policy_json, commit_boundary, escalation_triggers_json)
     VALUES ('binding:1', 'composition:1', 'session-1', 'agent:1', 'implementation', 'project',
             'active', 'bounded', 'outcome:1', 'output:1', '[]', '[]', '{}', 'phase', '[]')`,
  ).run();
  db.prepare(
    `INSERT INTO assignment
       (assignment_id, session_id, run_id, binding_id, worker_ref, agent_id, objective,
        output_contract, status, read_refs_json, write_scope_json, resource_claim_refs_json,
        validation_refs_json, stop_conditions_json, narrowed_fields_json, created_at, updated_at)
     VALUES ('assignment:1', 'session-1', 'run:1', 'binding:1', 'worker:1', 'agent:1',
             'migrate bounded fixture', 'output:1', 'active', '[]', '["src/file.ts"]',
             '["claim:1"]', '[]', '[]', '[]', ?, ?)`,
  ).run(occurredAt, occurredAt);
  db.prepare(
    `INSERT INTO ownership_claim
       (claim_id, session_id, assignment_id, owner_agent_id, scope_kind, scope_ref, mode,
        state, created_at, updated_at)
     VALUES ('claim:1', 'session-1', 'assignment:1', 'agent:1', 'path', 'src/file.ts',
             'exclusive', 'active', ?, ?)`,
  ).run(occurredAt, occurredAt);
  db.prepare(
    `INSERT INTO session_event
       (event_id, session_id, slice_ref, run_id, assignment_id, type, status,
        correlation_id, causation_id, payload_json, created_at)
     VALUES ('legacy-event-1', 'session-1', 'slice:1', 'run:1', 'assignment:1',
             'legacy_progress', 'completed', 'correlation:1', NULL, ?, ?)`,
  ).run(JSON.stringify({ summary: 'safe metadata is digested, not copied' }), occurredAt);
  db.prepare(
    `INSERT INTO run
       (run_id, session_id, kind, status, output_summary, created_at)
     VALUES ('run:1', 'session-1', 'orchestrator', 'completed',
             'legacy carrier metadata', ?)`,
  ).run(Date.parse(occurredAt));
  const carrierRef = (documentId: string, kind: string): string => {
    if (documentId === 'issue42.phase0r.composition-delivery') {
      if (kind === 'composition_snapshot') return 'composition:1';
      if (kind === 'agent_binding') return 'binding:1';
      if (kind === 'assignment') return 'assignment:1';
      if (kind === 'ownership_claim') return 'claim:1';
    }
    return `phase0r-carrier:${kind}:${documentId}`;
  };
  for (const identity of PHASE_0R_MANAGED_DOCUMENT_IDENTITIES) {
    const refs = identity.schema3CarrierKinds.map(kind => ({
      kind,
      ref: carrierRef(identity.documentId, kind),
    }));
    const runRef = refs.find(carrier => carrier.kind === 'run')?.ref ?? 'run:1';
    for (const carrier of refs) {
      switch (carrier.kind) {
        case 'run':
          db.prepare(
            `INSERT INTO run
               (run_id, session_id, kind, status, output_summary, created_at)
             VALUES (?, 'session-1', 'phase0r-document-carrier', 'completed', ?, ?)`,
          ).run(carrier.ref, identity.documentId, Date.parse(occurredAt));
          break;
        case 'trace_event':
          db.prepare(
            `INSERT INTO trace_event
               (trace_id, session_id, run_id, type, status, summary, detail_json, created_at)
             VALUES (?, 'session-1', ?, 'phase0r_document_fact', 'accepted', ?, '{}', ?)`,
          ).run(carrier.ref, runRef, identity.documentId, Date.parse(occurredAt));
          break;
        case 'manifest_snapshot':
          db.prepare(
            `INSERT INTO manifest_snapshot
               (manifest_snapshot_id, session_id, run_id, loaded_context_json, created_at)
             VALUES (?, 'session-1', ?, ?, ?)`,
          ).run(
            carrier.ref,
            runRef,
            JSON.stringify({ logicalDocumentId: identity.documentId }),
            Date.parse(occurredAt),
          );
          break;
        case 'decision_record':
          db.prepare(
            `INSERT INTO decision_record
               (decision_id, session_id, kind, authority, outcome, rationale,
                evidence_refs_json, created_at)
             VALUES (?, 'session-1', 'phase0r_document_carrier', 'orchestrator', 'accepted',
                     ?, '[]', ?)`,
          ).run(carrier.ref, identity.documentId, occurredAt);
          break;
        case 'session_event':
          db.prepare(
            `INSERT INTO session_event
               (event_id, session_id, slice_ref, run_id, type, status, correlation_id,
                causation_id, payload_json, created_at)
             VALUES (?, 'session-1', 'slice:1', ?, 'phase0r_document_carrier', 'accepted',
                     ?, 'root', ?, ?)`,
          ).run(
            carrier.ref,
            runRef,
            `correlation:${identity.documentId}`,
            JSON.stringify({ logicalDocumentId: identity.documentId }),
            occurredAt,
          );
          break;
        case 'assignment':
          if (carrier.ref === 'assignment:1') break;
          db.prepare(
            `INSERT INTO assignment
               (assignment_id, session_id, run_id, binding_id, worker_ref, agent_id, objective,
                output_contract, status, read_refs_json, write_scope_json,
                resource_claim_refs_json, validation_refs_json, stop_conditions_json,
                narrowed_fields_json, created_at, updated_at)
             VALUES (?, 'session-1', ?, 'binding:1', ?, 'agent:1', ?, 'output:phase0r',
                     'completed', '[]', '[]', '[]', '[]', '[]', '[]', ?, ?)`,
          ).run(carrier.ref, runRef, carrier.ref, identity.documentId, occurredAt, occurredAt);
          break;
        case 'composition_snapshot':
        case 'agent_binding':
        case 'ownership_claim':
          break;
      }
    }
  }
  const insertRegistration = db.prepare(
    `INSERT INTO trace_event
       (trace_id, session_id, run_id, type, status, summary, detail_json, created_at)
     VALUES (?, 'session-1', 'run:1', 'logical_document_registered',
             'projection_pending_schema_migration', ?, ?, ?)`,
  );
  for (const [index, identity] of PHASE_0R_MANAGED_DOCUMENT_IDENTITIES.entries()) {
    const carrierRefs = identity.schema3CarrierKinds.map(kind => ({
      kind,
      ref: carrierRef(identity.documentId, kind),
    }));
    const recordedContentDigest = sha256(
      stableJson({ documentId: identity.documentId, carrierRefs, source: 'schema3' }),
    );
    insertRegistration.run(
      identity.documentId,
      identity.role,
      JSON.stringify({
        documentId: identity.documentId,
        role: identity.role,
        schemaVersion: 3,
        canonicalCarrier: 'trace_event',
        projectionStatus: 'projection_pending_schema_migration',
        recordedContentDigest,
        carrierRefs,
      }),
      Date.parse(occurredAt) + index,
    );
  }
  db.close();
}

# Phase 3 Obsidian Transport Execution Contract

## Run Identity

- Run ID: `20260727-phase3-transport`
- Plan:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- Accepted predecessor:
  `../20260727-phase1-phase2/80-fan-in-report.md`
- Readiness evidence:
  `../20260727-phase1-phase2/30-phase3-obsidian-readiness.md`
- Execution mode: one tracked Orca writer with coordinator fan-in
- Date: `2026-07-27`

## Lane Ownership

| Lane                          | Task                | Dispatch           | Sole write scope                                                                                   |
| ----------------------------- | ------------------- | ------------------ | -------------------------------------------------------------------------------------------------- |
| Phase 3 transport writer      | `task_c65d3b74d5d5` | `ctx_7007afb13d7c` | the three Team Obsidian transport paths listed below                                               |
| Phase 4 readiness reviewer    | `task_28c9418a6d3f` | `ctx_ec52e5747087` | `30-phase4-readiness.md` only                                                                      |
| Fan-in, corrections, and gate | coordinator         | n/a                | this run directory and any explicitly authorized serial correction scope selected after inspection |

## Authorized Slice

The writer has sole write ownership of these paths:

- `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/obsidian-api-client.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/obsidian-vault-transport.ts`
- `apps/components/core-domain/team-collaboration/test/obsidian-vault-transport.test.ts`

No other source, test, configuration, root facade, generated output, or
documentation file belongs to the writer.

This run characterizes and implements only the transport capability required
before schema reconciliation. It does not authorize a live Vault connection.

## Required Protocol

1. Negotiate and fail closed against the explicitly characterized Obsidian
   Local REST API plugin version `5.0.2` and markdown-patch dialect `2`.
2. Fetch a document map with
   `Accept: application/vnd.olrapi.document-map+json` and retain its
   content-hash `version`.
3. Fetch content separately and return content plus its preceding document-map
   revision. A change between requests may cause a later safe conflict.
4. Perform conditional document-root replacement only through PATCH with:
   - `Markdown-Patch-Version: 2`
   - root target `null`
   - `Operation: replace`
   - `If-Match: <document-map-version>`
5. Never represent a full-file PUT as conditional.
6. Map `412` to a distinct structured conflict and preserve distinctions for
   not-found, unauthorized, read-only, unavailable, and invalid responses.
7. Limit DELETE to a uniquely owned, non-secret sentinel path. Treat `204` and
   verified absence after `404` as idempotent cleanup success.
8. Use `permanent=true`, verify post-delete absence, and return a terminal
   `cleanup_required` outcome if cleanup cannot be proven.
9. The sentinel test must write, read back exactly, and clean up in `finally`.
10. Avoid credentials, authorization headers, invitation codes, secret
    material, and Vault contents in errors or test snapshots.

## Test Boundary

Focused tests must use a local fake loopback HTTP server and cover:

- successful version negotiation for exactly `5.0.2`;
- fail-closed behavior for missing or unsupported version information;
- document-map revision followed by content read;
- exact conditional PATCH method, headers, and root-replace body;
- YAML parse-semantic equivalence after root PATCH;
- `412` conflict without a blind retry;
- distinct safe error classifications;
- unique sentinel path ownership;
- sentinel write, exact readback, permanent delete, repeated cleanup, and
  verified absence;
- cleanup failure reported as `cleanup_required`;
- request or response diagnostics redacting credentials and content.

Tests must not contact a real Obsidian process, use an operator Vault, or depend
on network access beyond the process-local loopback server.

## Coordinator Fan-In

The coordinator must inspect the full diff, run focused tests, package
typecheck and lint, component shape/dependency fitness, root typecheck, root
fitness, formatting, and `git diff --check`.

The coordinator may authorize the contingent Phase 3 reconciliation slice only
when:

- the transport tests establish the required protocol;
- no conditional guarantee is attributed to PUT or shared-file DELETE;
- all safe error and cleanup contracts remain explicit;
- no Team invitation, Admin control-plane, Workspace, Web, or composition
  boundary was changed.

## Stop Conditions

- Upstream behavior cannot be represented without accepting a version wider
  than the characterized `5.0.2`.
- PATCH dialect 2 cannot replace canonical YAML while preserving parse
  semantics.
- The implementation needs a live Vault or external network access to pass.
- Cleanup cannot be distinguished from success.
- The slice requires changing Team schema reconciliation, Admin composition,
  Workspace storage, public root exports, or runtime configuration.

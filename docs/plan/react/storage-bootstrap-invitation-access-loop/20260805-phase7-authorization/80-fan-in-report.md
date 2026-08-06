# Phase 7 Authorization Fan-In

## Decision

Phase 7 is accepted. The initial Admin, Board, and Web fan-in correctly stopped
on unsecured Chat and Reporting callers. Those caller slices were then
contract-locked, implemented, independently reviewed, corrected after a final
audit, and accepted in `75-final-security-acceptance.md`. No broad service,
Origin, browser-cookie, Dapr, or URL-prefix bypass was introduced.

## Execution Matrix

| Role                     | Artifact                                         | Task / dispatch                           | Scope                                                | Status                                          |
| ------------------------ | ------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| Admin writer             | `20-admin-authorization-implementation.md`       | `task_b8eec6221941` / `ctx_bca14202217c`  | `apps/components/generic-sub-domain/admin/**`        | completed through documented lifecycle recovery |
| Board writer             | `30-board-authorization-implementation.md`       | `task_03be272a69c3` / `ctx_f79022345a2e`  | `apps/components/generic-sub-domain/board/**`        | completed through documented lifecycle recovery |
| Web writer               | `40-web-authorization-ux.md`                     | `task_7bee56a86cf2` / `ctx_5da237aa3110`  | `apps/web/react/src/**`                              | completed through documented lifecycle recovery |
| Chat writer/auditor      | `../20260805-phase7-chat-gateway-authorization/` | bounded follow-up wave                    | session-bound socket, exact service/OBO, safe errors | accepted after F-07 correction                  |
| Reporting writer/auditor | `../20260805-phase7-reporting-authorization/`    | `task_67ef8c60c9b4` / `task_4627fff62b45` | Reporting and RSC/gRPC caller boundaries             | accepted after coordinator domain placement     |
| First final auditor      | `50-final-security-audit.md`                     | `task_91c736164e9f`                       | full Phase 7 re-audit                                | rejected three bounded fan-in gaps              |
| E2E transport writer     | `60-e2e-transport-correction.md`                 | `task_229ce5068867` / `ctx_bde01ae60cfc`  | `e2e/tests/authorization/**`                         | completed; 20 direct transport cases            |
| Final validator          | `75-final-security-acceptance.md`                | `task_55916a8d0e53` / `ctx_9a4614b91838`  | read-only corrected-state audit                      | ACCEPT                                          |
| Coordinator validator    | this report and `99-validation-report.md`        | coordinator terminal                      | E2E, cross-package checks, fan-in                    | completed                                       |

The initial Admin, Board, and Web workers each sent `worker_done` once, but
Orca rejected those three signals because the manually awakened terminals
lacked the hidden dispatch capability. Later bounded waves used valid dispatch
receipts. The fresh final validator's report also materialized correctly, but
its `worker_done` was rejected because its startup preamble omitted the
capability; the coordinator preserved that rejection, independently reran the
root gates, and repaired only the task status with the report and rejection
message IDs recorded.

## Accepted Findings

- Browser identity comes only from a current opaque normal session.
- Service capabilities and audiences come only from exact server-side
  configuration; OBO scope is re-read from an opaque user session.
- Team/project reads are scoped and missing/out-of-scope resources converge on
  the same not-found decision.
- Observer mutations are denied, while Team ownership and `storage:manage`
  remain independent.
- Browser mutations use exact trusted Origin rules and Board wildcard CORS is
  removed.
- Web visibility and mutation affordances project server capabilities and
  clear principal context after authoritative session change.
- The coordinator E2E matrix now materializes the shared Admin/Board actor,
  storage, service/OBO, non-enumeration, and safe-error invariants.

## Accepted Fail-Closed Residuals

1. Chat process-global run, inspection, approval, coordination, negotiation,
   cancellation, and search operations remain denied until durable
   principal/Team ownership exists.
2. Board Dapr callbacks remain unavailable until they receive an independently
   authenticated, audience-checked, Team-scoped envelope.
3. Provenance Reporting reads remain unavailable until an exact Reporting
   identity and request-local OBO contract exists.
4. The legacy Web plugin invalidation helper still emits an ignored `userId`
   on a report URL without selecting an actor or report.

These paths are denied rather than bypassed and do not block Phase 8. Live
Notion mutation remains separately unclaimed until an explicitly disposable,
confirmed parent is supplied to the serial live profile.

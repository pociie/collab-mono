# Phase 7 Chat Gateway Authorization Fan-In

## Decision

**ACCEPT WITH PROVENANCE QUALIFICATION**

The bounded Chat Gateway authorization implementation is accepted in the
current source state. The original independent auditor correctly rejected the
first writer result because `F-07` reflected arbitrary prompt failure text to
browser-visible outputs. The Root Coordinator then made the serial, scoped
safe-error correction recorded in `40-safe-error-correction.md`, and the later
Phase 7 final security acceptance plus the current package revalidation confirm
that the corrected path is bounded.

This decision does not rewrite `30-security-audit.md` from `REJECT` to
`ACCEPT`, and it does not invent a later Chat-specific auditor completion.
Instead, it preserves the rejection, identifies the serial correction and its
missing worker lifecycle, and relies on the later accepted full Phase 7 audit
as source evidence with its own lifecycle limitation disclosed below.

## Execution Matrix

| Role                         | Artifact                                                           | Run / task / dispatch                                                       | Authoritative lifecycle result                                                                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Chat writer                  | `20-implementation.md`                                             | `run_ad6dfe445657` / `task_d98171af6b40` / `ctx_3c732a63f599`               | Task and Dispatch completed from valid worker report `msg_1624031a5e6f`                                                                                                              |
| Independent Chat auditor     | `30-security-audit.md`                                             | `run_ad6dfe445657` / `task_b5ba0a51587a` / `ctx_c1205cf375e8`               | Task and Dispatch completed from valid worker report `msg_ad79c3bae719`; decision `REJECT`                                                                                           |
| Safe-error correction        | `40-safe-error-correction.md`                                      | Root Coordinator; no separate Task or Dispatch                              | Serial correction artifact and checks exist; no `worker_done` exists or is claimed                                                                                                   |
| Reporting follow-up          | `../20260805-phase7-reporting-authorization/`                      | `run_e6a795c1c990`; writer `task_67ef8c60c9b4`, auditor `task_4627fff62b45` | Both valid worker reports completed; independent Reporting decision `ACCEPT`                                                                                                         |
| Full Phase 7 final validator | `../20260805-phase7-authorization/75-final-security-acceptance.md` | `task_55916a8d0e53` / `ctx_9a4614b91838`                                    | Report decision `ACCEPT`; its `worker_done` was rejected for missing Dispatch capability, and the completed row is coordinator-recovered rather than a valid worker lifecycle result |

The two original Chat workers stayed within the frozen disjoint scopes: the
writer owned Chat source, tests, README, and `20-implementation.md`; the auditor
owned only `30-security-audit.md`. Fan-in and the safe-error correction were
coordinator-owned serial work under the contract in `00-shared-evidence.md`.

## Accepted Findings

- Socket admission accepts only the single bounded `collab_session` Cookie and
  an exact trusted Origin, resolves the session before registration, and
  re-resolves authority before every event.
- Caller actor fields are replaced by the verified principal. Team writes
  require a current writable membership, and unknown or out-of-scope targets
  converge on stable safe failures.
- Channel and execution operations use principal ownership. Operations backed
  only by unowned process-global run, approval, negotiation, coordination,
  routing, or search state remain explicitly unavailable.
- Protected Admin and Board reads use exact configured service identity,
  audience, least-privilege capability, and request-local OBO session headers.
  Concurrent and completed event chains do not leak authority.
- CLI and synthetic socket entrypoints do not inherit browser authority and
  stop with a stable unauthenticated result.
- `F-07` is closed in current source: unknown prompt failures map to the bounded
  `응답 생성 실패` message before socket, run output, final answer, or trace
  projection. Canary tests cover token-, path-, stack-, and provider-shaped
  input.
- `F-08` was outside the Chat writer scope and was closed by the separately
  accepted Reporting authorization packet; it is not credited to the Chat
  workers.

## Lifecycle Disclosure

There was no post-correction Chat-specific auditor Task, Dispatch, or valid
`worker_done`. The later full Phase 7 validator produced an `ACCEPT` report,
but Orca rejected its lifecycle signal because its preamble omitted the hidden
Dispatch capability. The coordinator recorded the report and recovered the
Task/Dispatch rows; this packet treats that report as materialized audit
evidence, not as a retroactively valid worker completion.

The closure files in this directory were materialized later by completion-audit
correction task `task_415ae45c9625` / `ctx_b0cf1cd9fede`. That task was still
`dispatched` when this report was written. Its eventual lifecycle result must be
read from Orca and must not be inferred from this file.

## Accepted Fail-Closed Residuals

1. Process-global run, inspection, cancellation, approval, coordination,
   negotiation, routing-settlement, and search functions remain denied until
   durable principal/Team ownership is introduced.
2. `submit_adjustment` remains denied until Board's Dapr callback has an
   independently authenticated, audience-checked, Team-scoped envelope.
3. Caller-selected filesystem, attachment, git, workspace, and global-run
   prompt context remains unavailable without a durable Team/workspace binding.
4. Deployment must install matching Chat, Admin, and Board service identity
   records. Missing or ambiguous configuration fails startup closed.
5. No authenticated originless non-browser transport contract exists.

These are unavailable functions and deployment obligations, not accepted
authorization bypasses or feature-parity claims.

# G3 Positive Workspace Authority Decision B Security Final Review

## Verdict

**RETURN — Decision B packet `133` is directionally bounded, but its bootstrap
provenance and final filesystem edge are not yet exact enough to authorize an
explicit user decision.**

The future Decision B record can truthfully serve as the one bounded user
settlement in principle. It is not a synthetic approval merely because its
SHA-256 is used as `settledApprovalRef`: the record would be created only after
an explicit user `yes` to the exact packet, and the owner-private session can
later bind that settlement to the real request, principal, root, run, subagent,
target, and content. The hash, however, is only an integrity reference. Packet
`133` does not yet define an independent trusted admission of that reference
and root, and its path-based final check cannot preserve root/target identity
through the existing `mkdir`/`writeFile` mutation.

This RETURN grants no Decision B record, source or test writer, bootstrap,
provider override, positive authority, filesystem mutation, combined fan-in,
live activation, G3/G3.5 result, Runtime relaxation, Track B, or P1-P4
selection. Production/default authority remains strict-unavailable.

## Review provenance

- `reviewed_at`: `2026-08-05`
- `execution_mode`: `codex_subagent`
- `reviewer_task`: `/root/g3_decision_b_security_review`
- `review_kind`: fresh independent security, lifecycle, and final-edge review
- `writer_separation`: this reviewer did not author packet `133`, readiness
  audit `130`, Decision A record `132`, the active plan, product source, or
  tests
- `repository_revision`: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- `files_written`: this report only
- `source_test_plan_packet_edits`: none
- `activation_or_external_actions`: none
- `workspace_note`: no clean-worktree assumption was used as evidence

The report's final SHA-256 is reported after formatting because embedding its
own digest would change that digest.

## Bound evidence and hashes

All hashes below were recomputed from current worktree bytes.

| Material                                 | SHA-256                                                            |
| ---------------------------------------- | ------------------------------------------------------------------ |
| Decision B packet `133`                  | `07261a1e9257f3d923ec933ac143c814b3a42c755d0d47b4bfbd2fea9aeb4953` |
| Decision B readiness audit `130`         | `622178b496c272ec10f3f0d916553834fb4aad20d21e5d40699f27970415e2ad` |
| Decision A record `132`                  | `8bf0dfc05ca1bae98872c63f51b6d0c9f09e2229ea116c7063fd1092912c40f7` |
| Current authority domain contract        | `0bde0241749257a914611030ad46e397cdda71ef0ce83729c1674059d37f8686` |
| Current strict authority resolver        | `37e2e606585f57e5f135d358d9112b3ed14487ec2ce6cb90466d1de7d3973f6f` |
| Current workspace approval workflow      | `256601ed8ac5e39ec7a03c4810cfa99f85c00f803fda0296fd07c5bacac16cc4` |
| Current local workspace applier          | `f93071acfa32662fe3fbe7fff544502d61bd58faf5ba1c82d124725e1d163846` |
| Current production workspace composition | `3dafeb015893065df1b07c499c9bef49c1c792f104b5a60ab40c42b8e8531dbc` |

The dispatched hashes for packet `133`, audit `130`, and record `132` match
exactly. Packet `133` also embeds the same `130` and `132` hashes. Current
production composition still binds only
`UnavailableWorkspaceWriteAuthoritySourceService`; the strict resolver still
discards every source result and projects frozen false/unavailable evidence.

## Findings requiring correction

### 1. Bootstrap admission does not yet prove the selected issuer provenance — RETURN

Packet `133:102-156` gives the child only two caller-controlled inputs: an
absolute path in an environment variable and a nonce in another environment
variable. The same caller creates the file, chooses the nonce, chooses the
claimed canonical root, and can copy the public Decision B record hash into the
file. Mode `0600`, a matching effective OS owner, the literal
`g3_track_a_project_owner`, and a digest of a nonce supplied by that same caller
prove file possession and internal consistency; they do not independently
prove that the admitted root came from the one selected evidence runner or
that the child verifier was pre-bound to the reviewed record.

The owner table says the settlement verifier is bound to the final record hash,
but the bootstrap contract does not name where the child's independently
expected hash, allowed root-creation fact, or trusted runner identity comes
from. If the expected hash and root are learned only from the bootstrap, an
arbitrary same-user test launch can self-seed another root while satisfying all
listed comparisons. That makes the private path/file/environment combination
the effective issuance authority, contrary to packet `133:92-94` and the STOP
condition at `133:368-369`.

The correction must select one exact non-circular admission mechanism and its
owner. At minimum it must define:

- the independent source of the child's expected final Decision B record hash
  and exact selected runner/campaign identity;
- a cryptographically secure 32-byte nonce source;
- the exact fresh-root creation proof, expected effective UID, root mode,
  bootstrap relative filename, and empty-root invariant;
- one owner-private handoff whose successful consumption constructs the same
  issuer/verifier instance used at prepare, bind, settlement, and consume; and
- rejection when the record hash, root fact, or runner identity is supplied
  only by the material being verified.

This need not create a public ingress or production secret store. It must,
however, make clear which already trusted test-harness boundary admits the one
capability and why a copied environment/file tuple cannot create a second
issuer.

### 2. Bootstrap consumption is not race-safe or replay-exact — RETURN

Packet `133:134-150` requires no-follow handling only “where supported” and
says the child reads and unlinks the file once. It does not require one
descriptor-bound sequence that opens with no-follow/exclusive semantics,
checks the opened descriptor's type/UID/mode/size/device/inode, reads from that
same descriptor, compares it with the path entry before unlink, and treats any
replacement or unlink failure as fatal. A pre-open `lstat` followed by a
path-based read can pass the stated checks and still consume swapped bytes.
This conflicts with required proof row `133:322-324`, which promises hostile
symlink/bootstrap-race rejection.

The corrected packet must require an exact supported primitive on the selected
test platform, not an optional fallback. It must also require both environment
entries to be snapshotted and deleted before parsing/listener readiness,
zeroization of mutable nonce bytes, closure of the opened descriptor on every
path, atomic one-time/replay registration, and fail-closed cleanup. If those
properties cannot be implemented on the selected platform, the bootstrap must
move to a different private carrier rather than weakening the proof.

### 3. The final-edge check has a root/target replacement TOCTOU — RETURN

Packet `133:231-249` checks `realpath`, target ancestry, symlinks, and root
replacement, then atomically changes only the in-memory authority state and
calls the existing applier. Current source does not preserve the checked
filesystem identity across that boundary:

- `WorkspaceApprovalWorkflowService` calls `applyPlan` with only a root string
  and plan (`workspace-approval-workflow.service.ts:100-104`).
- `LocalWorkspaceEditApplierService` recomputes string paths, then calls
  path-based `mkdir` and `writeFile`
  (`local-workspace-edit-applier.service.ts:60-70`).

The root or target can therefore be replaced after the verifier's last check
and before either mutation. A process-private `WeakMap` and atomic lifecycle
CAS prevent carrier replay but do not make the filesystem mutation refer to the
same inode that was verified. The packet cannot truthfully require root-
replacement and race proof (`133:328-329`) while limiting the final edge to a
decorator that hands the same path string to this applier (`133:294-297`).

The correction must select an exact identity-preserving mutation primitive and
source scope. The verified root/target handle or equivalent non-following
capability must remain authoritative through the first and only write, with
the consume linearization and mutation ordering defined. If that requires a
bounded change to the local applier/port, the packet must name it explicitly;
an earlier `realpath` recheck is insufficient.

### 4. Other filesystem effects and pre-edge effects are not bounded exactly — RETURN

The packet calls the proof file the only authorized mutation
(`133:251-254`), but its own runner also creates the `mkdtemp` root, writes and
unlinks a bootstrap file, and later removes the root (`133:102-113,343-355`).
Those harness-owned setup/cleanup mutations may be reasonable, but they must be
enumerated separately from the one application workspace-edit mutation. The
bootstrap filename and cleanup behavior are currently not exact.

Current approval workflow can also write MCP descriptor approval pins before
the workspace applier (`workspace-approval-workflow.service.ts:83-89`). Packet
`133` does not require that field to be absent/empty or place the authority
edge before that write. The exact Decision B evidence row must prohibit pins
or explicitly gate every pre-applier mutation; otherwise the claimed one-file
effect and final-edge ordering are incomplete.

### 5. “Zero upstream calls on any failure” is not truthful at the selected edge — RETURN

Packet `133:247-249` says any final-edge failure produces zero driver,
provider, tool, MCP, grant, network, or external calls. The final edge is after
the real orchestrator run, subagent run, plan creation, and settlement. Those
upstream calls may already have occurred before a late time/revision/root or
content mismatch is discovered. This absolute zero-call claim cannot be proven
for the integrated scenario.

The corrected contract must distinguish:

- startup/bootstrap rejection, which occurs before listener and owner calls;
- Runtime-veto evidence, which separately requires zero host calls; and
- final-edge authority rejection, which must cause zero filesystem mutation
  and zero new downstream capability/external calls after denial, without
  erasing truthful upstream history.

## Security properties that are already sufficiently bounded

The following packet properties are suitable to retain:

- production/default `WORKSPACE_PROVIDERS` remains byte-identical and omission
  of both bootstrap values remains strict-unavailable;
- the public routing projection carries no private reference, and exact object
  identity plus a process-private `WeakMap` rejects clone, spread,
  serialization, reconstruction, foreign-instance, and restart material;
- request, principal, operation, root, campaign, orchestrator run, subagent
  run, target, content, and settlement are all required bindings;
- `issuedAt <= observedAt < expiresAt`, one run binding, monotonic terminal
  lifecycle, one atomic consume winner, no reopening after write failure, and
  restart invalidation are correctly fail-closed at the authority-state level;
- Decision A and Decision B remain separate, and positive authority alone does
  not relax Conversation or Agent Runtime; and
- stable value-free reason codes and public/non-leak requirements remain
  bounded.

These properties do not close the filesystem and bootstrap findings above.

## Decision-record settlement assessment

**Conditionally truthful after correction, not approvable in packet `133` as
written.**

An explicit future Decision B `yes` record may be the one bounded user
settlement because the packet fixes the operation, principal, campaign,
request, ephemeral-root class, one relative target, exact content, TTL, and
single use, and because a later private verifier binds the actual run and
subagent before mutation. The record may therefore authorize this evidence
mutation without recreating the ordinary public approval flow.

The record hash alone is not approval proof and must never be accepted by
string equality against caller-supplied material. It becomes a truthful
`settledApprovalRef` only when an independently pre-bound verifier admits the
exact reviewed record into one owner-private session and every runtime binding
and final-edge identity remains intact. Correcting that distinction preserves
the packet's intended non-synthetic settlement model.

## Decision matrix

| Requirement                                     | Result | Conclusion                                                       |
| ----------------------------------------------- | ------ | ---------------------------------------------------------------- |
| Packet/readiness/Decision A hash continuity     | PASS   | Exact dispatched hashes                                          |
| Production/default unavailable boundary         | PASS   | Current binding and strict resolver unchanged                    |
| Explicit private bootstrap                      | RETURN | Admission trust and independent expected values unspecified      |
| Bootstrap file/symlink/replay lifecycle         | RETURN | Optional no-follow and path/read race remain                     |
| Issuer/verifier object provenance               | PASS   | WeakMap/session model is sound after trusted bootstrap           |
| Subject/request/root/run/subagent/plan binding  | PASS   | Required in private session and final checks                     |
| Settlement using future Decision B record       | RETURN | Truthful in principle; hash admission is not yet non-circular    |
| TTL/revocation/cancellation/terminal lifecycle  | PASS   | Fail-closed authority-state rules                                |
| Atomic single consumption                       | PASS   | One state winner; no reopen after write failure                  |
| Final filesystem identity                       | RETURN | Checked pathname is not bound through `mkdir`/`writeFile`        |
| One exact mutation boundary                     | RETURN | Bootstrap/setup/cleanup and optional MCP pin write unenumerated  |
| Failure call/effect claim                       | RETURN | Late rejection cannot erase prior orchestrator/provider calls    |
| Rollback/restart invalidation                   | PASS   | Process registry teardown is bounded; exact setup cleanup needed |
| Decision A/Runtime/public-production separation | PASS   | No cross-authorization selected                                  |

## Validation scope

This was a decision/security review, not an implementation validation. Fresh
checks recomputed the dispatched and source hashes and inspected current
authority domain, strict resolver, production composition, approval workflow,
and local filesystem applier. No source tests, typecheck, build, lint, fitness,
listener smoke, network action, or mutation proof was run because packet `133`
authorizes none of them and contains no implementation.

## Exact next allowed move

Keep Decision B undecided and G3 `not_started`. Correct packet `133` without
changing Decision A record `132` or production/default behavior, preserving
this RETURN as history. The corrected packet must close all five findings,
receive a fresh independent security review at its new SHA-256, and also
receive the separately required independent public/non-leak review.

Only after both reviews PASS may the user be asked for an explicit Decision B
`yes` or `no`. Do not infer that answer from the standing structural `yes`, and
do not create a Decision B record, combined readiness fan-in, implementation
task, bootstrap, provider override, source/test edit, or activation run before
the explicit answer.

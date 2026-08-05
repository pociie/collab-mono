# G3 Development-Open Activation Decision A Second Correction Final Review

## Verdict

**RETURN — packet `126` now closes the eligibility, public-projection,
follow-on lifecycle, and Gateway ledger-ownership defects from RETURN `128`,
but one exact ledger idempotency term remains unspecified.**

The cost debit has no selected `correlationId`. The packet requires every debit
to use `(campaignId, requestRef, kind, correlationId)` and rejects a missing or
empty correlation component, but it defines correlation IDs only for `worker`
and `retry`. A writer would have to invent the cost key while implementing the
decision. That is a bounded Decision A packet defect, so the standing
structural `yes` cannot yet be recorded.

This RETURN grants no source or test writer. G3 remains `not_started`; Decision
B remains separate and undecided; current G2 strict parity, false/unavailable
production workspace authority, the empty Agent Runtime relaxation allowlist,
and A1-A4 remain unchanged.

## Review provenance

- `reviewed_at`: `2026-08-05T19:59:12+09:00`
- `execution_mode`: `codex_subagent`
- `reviewer_task`: `/root/g3_decision_a_second_correction_review`
- `review_kind`: fresh independent read-only packet/source/projection review
  after RETURN reports `127` and `128`
- `writer_separation`: this reviewer did not author packet `126`, reports `127`
  or `128`, audit `125`, the plan, product source, or tests
- `files_written`: this report only
- `activation_or_external_actions`: none
- `source_test_plan_packet_edits`: none
- `workspace_note`: no clean-worktree assumption was used as evidence

The report's final SHA-256 is reported after formatting because embedding its
own digest would change that digest.

## Bound evidence and hashes

All hashes below were recomputed from current worktree bytes.

| Material                               | SHA-256                                                            |
| -------------------------------------- | ------------------------------------------------------------------ |
| Third Decision A packet `126`          | `d54ec7d16dc18e3614e8971a51ea0867668b34e6a06062a43718633be01fc31d` |
| Returning review `127`                 | `3dd76ce84cdd0df66b4680a8ec44a37c5295e901998c1b8c7af050e36d4f248f` |
| Returning review `128`                 | `18e78e4800d9fc2c286cfef55cdee97b0216decb116d4173fa4c9f9ae8e5f8e7` |
| Active implementation plan             | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| G2 replacement fan-in `124`            | `94d1661792a1ff5a7c88724072b9b85fec69c8a79634ae740326aa2d4d00b793` |
| G3 readiness audit `125`               | `cc7e6212a2b9549473a7ab2ff33cf6f1963e1eaa57a94d2eac8fda69bba4cda0` |
| Conversation posture owner             | `a0a789e0070fa797aa7a7f10232e8da3ffc833eb4c12bf0e9341b828209beb36` |
| Conversation route-contract owner      | `d656820d8b29ccee8b4741aaff4e2c9da4c15cdce6425abf0479ccf5e4fdc838` |
| Conversation public read model         | `52945b89aaa8e7ca0d509f19e14c360b53c354f1a9c02aa6d97af137918c866d` |
| Conversation control-plane owner       | `aa874c4ea652563444cb76e984224e9c35beee722d5cae64d642684a371c068b` |
| Gateway configuration parser           | `f1da531a0418aac039f4b7b5bb0195910aeeb781eb506fed9685d5d64e8874ad` |
| Gateway posture mapper                 | `bcff3a004dc17d00f91194bd52d378ed36718999e890e24c294c74f579871b7a` |
| Gateway Conversation wrapper           | `24f0f909acdd38c3be1128e3d4e7d2e39db443b08e608021464a55a6ac9da268` |
| Gateway route-workflow projection      | `a1efa98c45a00732c7dbb08e009131414f16a90b05bfff1816890d234d981887` |
| Gateway route trace publisher workflow | `76f859c4aa1fdf347517995e454258da52805179ee7cec2800785aab11ce644d` |
| Gateway Socket publisher               | `0869250b0e02258fc703c3bb779efbe611d12fd57894e596aec5494e61c3d004` |
| Gateway Runtime wrapper                | `f08970fbd0dc2fd92c6826069f17a19e1a1eb1c2108b1a92b71974731ff352de` |
| Agent Runtime posture owner            | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` |

The dispatched packet hash matches exactly. Its embedded active-plan, `124`,
`125`, `127`, `128`, Conversation-owner, Gateway-configuration, and mapper
fingerprints also match current bytes.

## RETURN `128` correction review

### Exact eligibility and owner result — PASS

Packet `126:73-93` now binds all facts required for the promised transition:
the exact workspace-edit route and approval kind, evaluated
`write_after_approval`, allowed governance, complete context, valid positive
authority, `edit_workspace`, medium risk, underlying
`orchestrator_worker`, `needsMoreContext=false`,
`needsHumanDecision=false`, and no hard-safety rule.

For that input, current Conversation ordering produces the strict
`needs_approval`/`human_interrupt` result. Recomputing from `write_granted`
produces `ready`, removes approval, enables workspace edits, and restores the
judgement's `orchestrator_worker` topology. Packet `126:98-141` requires that
complete owner-built result, two independent deeply immutable contracts, the
exact ordered two-row rule inventory, top-level
`require_approval -> allow`, and strict parity on every eligibility miss.

The Gateway can accept only the exact complete two-row result and must return
the owner's object without traversing or reconstructing route meaning. This
closes RETURN `128` category 1.

### Actual serialized public delta and bounded lifecycle — PASS

Current `PromptRunSubmissionWorkflow` publishes exactly one existing
`route_workflow_expectation` event with:

- root `summary`, `routeKind`, and `topology`;
- `routeWorkflowExpectation` from the Conversation read-model projection;
- the reduced `routeContract` routing snapshot; and
- `routeExecutionExpectation` from the effective owner contract.

Packet `126:171-235` now binds the fixed strict/effective scenario and lists
every changed serialized path in those actual projections. The listed values
agree with current derivation:

- topology changes at the event root, workflow expectation, reduced route
  snapshot, and execution expectation;
- the summary changes only because topology changes;
- workflow evidence changes from `needs_approval` plus its stop/action rows to
  `ready`, while trace/policy rows retain their order and values;
- `approval_requirement` is removed;
- coordination changes from approval plus human interrupt to multi-agent while
  `coordinationRequired` remains `true`; and
- execution expectation changes approval, governance status, optional stop,
  required actions, workspace-edit policy, and executable-without-human status.

The reduced public `routeContract` is correctly distinguished from the full
owner contract and is not allowed to acquire owner-only policy, governance, or
control-plane keys. Every unlisted value is fixed as unchanged, gate/private
evidence leakage is forbidden, and default, scope-miss, expired, clean-restart,
and explicit-enforced rows retain byte identity.

Packet `126:189-196` also selects a bounded existing lifecycle: publish that
single row, then use the existing unavailable-collaboration return before route
execution, with no later public coordination, approval, status, component,
reply, or trace event. Current submission sequencing supports this: when route
collaboration is unavailable, the workflow publishes its opening route row and
returns before execution. A separate private Runtime-veto proof emits no public
event. This closes RETURN `128` category 2 without inventing a public control
plane or evaluated/effective projection.

### Gateway ledger ownership and atomic debit events — PARTIAL RETURN

Packet `126:293-322` now names Chat Gateway application/composition as the sole
process-private ledger owner, places it behind an application port and in-memory
composition adapter, starts it empty on fresh composition/process restart, and
limits storage to bounded correlation keys, counters, and numeric debits. The
future DAG at `126:395-400` serializes the port, adapter, provider, smoke, and
rollback work with the Gateway consumer.

The atomic event contract is otherwise exact:

- each debit is compare-and-increment under a campaign/request bucket and an
  idempotency tuple;
- the first worker costs `1` immediately before admission;
- attempt 1 costs zero retry and each later attempt costs `1` immediately
  before that edge;
- deterministic request cost is the positive UTF-8 byte length of
  `request.content`, debited before Conversation or downstream use;
- same-key/same-value replay is a no-op; conflicting reuse, malformed keys, and
  budget overruns fail closed; and
- expiry and overrun placement preserve zero use at the rejected edge.

One exact term is still missing. Packet `126:300-301` makes
`(campaignId, requestRef, kind, correlationId)` the idempotency key for **each**
debit, and `126:315-317` rejects a missing or empty correlation component.
Worker and retry each receive a normative correlation ID at `126:303-308`.
The cost event at `126:309-313` defines its amount and timing but never selects
its `correlationId`.

The surrounding phrases “once at request opening” and “keyed by campaign ID
plus request ref” do not fill that field: the tuple already contains the
request ref, and a writer must still choose whether the additional component is
a literal opening code, a run ID that does not yet exist, a duplicated request
ref, or some other value. Those choices produce different replay and collision
semantics. Therefore review `128`'s requirement for exact
idempotency/correlation semantics is not fully closed.

Required bounded correction: define one non-empty stable cost correlation ID,
for example the literal `request_opening_utf8_content_v1`, for the single
request-opening debit. Bind its exact value in the ledger contract and proof
matrix; retain every accepted owner, timing, amount, replay, overrun, expiry,
restart, and privacy rule.

## Decision and safety boundaries

### Decision A/B separation — PASS

Decision A selects only the route semantic and bounded campaign. Packet
`126:363-381` leaves positive authority issuer/verifier, subject, root/request/
run binding, approval relationship, lifecycle/revocation, hostile-material
containment, final-edge consumption, and rollback to a separate Decision B
packet, review, and record. Neither decision implies the other, and combined
implementation readiness remains mandatory.

### Hard floors and later Runtime veto — PASS

Packet `126:324-361` keeps explicit denial; missing, false, stale, revoked,
malformed, or mismatched authority; context/path failure; disallowed governance;
high-risk and non-selected routes; A1-A4; and Agent Runtime policy, sandbox,
hook, guardrail, provider, MCP, host, and grant behavior strict. The Runtime
guardrail remains a later independent veto with zero driver/host calls and
cannot rewrite already-recorded Conversation evidence.

No nonempty Runtime relaxation, synthetic approval, provider/tool/MCP/shell/
credential/network/grant/host/external/deploy/A2A behavior, public schema or
export, G3/G3.5 PASS, Track B, or P1-P4 work is selected.

### No source authorization — PASS

Packet `126:12-16,377-408,475-477,509-517` explicitly grants no source writer,
positive authority, live activation, or G3 result. Source work may start only
after separate PASS reviews and hash-bound records for Decisions A and B plus a
combined implementation-readiness PASS. The implementation DAG is future-only.

### Standing structural `yes` — NOT YET APPLICABLE

The user's standing instruction can bind Decision A only after a corrected
packet receives a fresh independent PASS and a record binds the exact packet
and review hashes. It cannot bind this RETURN, cannot authorize its correction,
and cannot be reused for Decision B, combined readiness, G3/G3.5, Track B/P1-P4,
or an excluded capability.

## Decision matrix

| Requirement                                                   | Result | Conclusion                                                        |
| ------------------------------------------------------------- | ------ | ----------------------------------------------------------------- |
| Dispatch hash                                                 | PASS   | Exact `d54ec7...fc31d`                                            |
| Eligibility guarantees `allow`/`ready`/`orchestrator_worker`  | PASS   | Exact owner-available predicate and complete result               |
| Two-row/top-level owner decision and strict misses            | PASS   | Complete inventory, immutable snapshots, parity on misses         |
| Gateway pass-through/no semantic reconstruction               | PASS   | Exact owner object and envelope-only validation                   |
| Actual public serialized before/after paths                   | PASS   | Root, workflow, reduced route, and execution deltas enumerated    |
| No/bounded follow-on public lifecycle                         | PASS   | One trace row then unavailable return; private veto emits none    |
| Strict/scope-miss/expired/rollback byte parity and no leakage | PASS   | Explicitly retained                                               |
| Gateway ledger module/port/adapter/DAG ownership              | PASS   | Chat Gateway application/composition                              |
| Worker atomic debit/idempotency semantics                     | PASS   | First worker counts; stable run-plus-worker correlation           |
| Retry atomic debit/idempotency semantics                      | PASS   | Attempt 1 free; later attempts keyed by run/worker/attempt        |
| Cost amount, timing, overrun, and privacy                     | PASS   | UTF-8 bytes; pre-owner; zero use on overrun; numeric storage only |
| Cost idempotency correlation ID                               | RETURN | Required tuple member has no selected value                       |
| Decision A/B separation                                       | PASS   | Separate packet/review/record plus combined readiness             |
| Hard floors, Runtime veto, and A1-A4                          | PASS   | Preserved                                                         |
| No source/live/G3/G3.5/Track-B/P1-P4/capability authorization | PASS   | Future DAG remains unauthorized                                   |
| Standing structural `yes`                                     | RETURN | Requires a fresh PASS review first                                |

## Focused non-mutating validation

| Command/check                                     | Fresh result                                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Packet/prior-review SHA-256 continuity            | PASS                                                                                              |
| Conversation projection/owner focus               | PASS, `4 files / 52 tests`                                                                        |
| Gateway projection/submission/configuration focus | PASS, `5 files / 41 tests`                                                                        |
| Harness plan packet canonical strict check        | PASS, `0` issues / `0` warnings                                                                   |
| Loop architecture strict check                    | PASS, `0` issues / `0` warnings                                                                   |
| Selected plan loop-link strict check              | PASS, `0` issues / `0` warnings                                                                   |
| Packet plus prior-review Prettier check           | PASS                                                                                              |
| Explicit-enforced environment option-order probe  | PASS, exit `0`                                                                                    |
| Activation/loopback smoke                         | Not run; this decision grants no activation and known loopback `EPERM` remains non-green evidence |

Passing current-source tests prove the G2 baseline and current public
projection shape. They do not supply the missing future cost correlation ID.

## Exact next allowed move

Revise packet `126` only and preserve exact hash
`d54ec7d16dc18e3614e8971a51ea0867668b34e6a06062a43718633be01fc31d`
in this RETURN history. Add the one literal, stable, non-empty cost debit
`correlationId` to the request-opening rule and proof matrix without changing
its owner, metric, timing, scope, replay, expiry, overrun, restart, or privacy
semantics.

Then obtain a new independent review. Do not create a Decision A standing-yes
record, Decision B source, Decision A source, combined-readiness result,
activation, or G3 fan-in from this RETURN.

## Final disposition

**RETURN corrected packet `126` for the one bounded cost-correlation
specification above.**

Preserve G2 as `passed`, formal G0B as `conditional`, G3 as `not_started`, Track
B/P1-P4 as `not_selected`, production workspace authority as
false/unavailable, the Agent Runtime relaxation allowlist as empty, and every
public/provider/tool/MCP/grant/host/external/A2A boundary unchanged.

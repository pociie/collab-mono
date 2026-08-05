# G3 Development-Open Activation Decision A Third Correction Final Review

## Verdict

**PASS — packet `126` is complete, bounded, internally consistent, and ready
for an exact Decision A standing-yes record.**

The sole blocker from RETURN `129` is closed without changing any previously
accepted semantic, authority, public-projection, lifecycle, budget, or safety
boundary. This PASS approves only the decidability of Decision A. It grants no
source or test writer, positive workspace authority, live activation, G3 or
G3.5 result, Track B/P1-P4 selection, Runtime relaxation, or provider/tool/MCP/
grant/external behavior.

## Review provenance

- `reviewed_at`: `2026-08-05T20:03:40+09:00`
- `execution_mode`: `codex_subagent`
- `reviewer_task`: `/root/g3_decision_a_third_correction_review`
- `review_kind`: fresh independent final packet/source/projection review after
  RETURN reports `127`, `128`, and `129`
- `writer_separation`: this reviewer did not author packet `126`, reports
  `127`-`129`, audit `125`, the active plan, product source, or tests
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
| Final Decision A packet `126`          | `0ef80c4e79b4d6c5f4c31294acada0d46af2daad5762afb393011a2d6fcaebfc` |
| Returning review `127`                 | `3dd76ce84cdd0df66b4680a8ec44a37c5295e901998c1b8c7af050e36d4f248f` |
| Returning review `128`                 | `18e78e4800d9fc2c286cfef55cdee97b0216decb116d4173fa4c9f9ae8e5f8e7` |
| Returning review `129`                 | `1b2c0319be964e0a9b96a786407fef7936c863e782a6490334d612058a497cb5` |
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

The dispatched packet hash matches exactly. Its embedded plan, `124`, `125`,
RETURN-history, Conversation-owner, Gateway-configuration, and mapper hashes
also match current bytes. All source/projection hashes accepted by review `129`
remain unchanged.

## RETURN `129` correction review

### Cost debit correlation — PASS

Packet `126:303-318` now completely defines the cost debit's idempotency tuple:

```text
campaignId   = g3-track-a-development-open-evidence-v1
requestRef   = g3-track-a-activation-request-v1
kind         = cost
correlationId = request_open:g3-track-a-activation-request-v1
amount       = new TextEncoder().encode(request.content).byteLength
```

The general correlation form is exactly `request_open:<requestRefId>`. It is
stable, non-empty, available at request opening, scoped by the surrounding
campaign/request/kind tuple, and requires no invented run or authority value.
The debit remains placed before Conversation routing, orchestration, model,
driver, or host use. Same-key/same-value replay remains a no-op; conflicting
reuse, malformed keys, and overrun remain fail-closed. The fixed request must
have positive encoded length and its accumulated cost must not exceed `10000`.

Required proof-matrix item 8 binds the exact worker/retry/cost values and atomic
idempotent debit events to this normative ledger definition, so an implementer
or reviewer does not need to invent a cost key. No ledger owner, metric, timing,
scope, replay, expiry, overrun, restart, or privacy term changed. This closes
the only RETURN `129` blocker.

## Previously accepted boundaries retained

### Eligibility and owner result — PASS

The exact eligible workspace-edit scenario, positive-authority prerequisite,
complete owner recomputation from `write_granted`, two deeply immutable route
snapshots, exact ordered two-rule difference, top-level
`require_approval -> allow`, and strict parity for every miss remain intact.
Gateway remains limited to envelope validation and exact owner-object
pass-through; it may not infer authority or reconstruct route semantics.

### Public projection and bounded follow-on lifecycle — PASS

The fixed probe still enumerates every changed existing public value at the
event root, workflow expectation, reduced routing snapshot, and execution
expectation. Current read-model and publisher source still derive those fields
as reviewed in `129`. All unlisted values and strict/scope-miss/expired/
clean-restart/explicit-enforced rows remain unchanged, and no private campaign,
actor, gate, reason, recorder, or authority-provenance material may leak.

The matched path still publishes one existing `route_workflow_expectation`
row and returns on existing unavailable collaboration before execution. The
independent Runtime-veto proof remains private and must stop before driver/host
use without rewriting Conversation evidence.

### Campaign ledger and rollback — PASS

Chat Gateway application/composition remains the sole process-private ledger
owner behind an application port and in-memory composition adapter. Worker,
retry, and cost events retain exact debit placement, limits, idempotency,
expiry checks, zero-use overrun behavior, bounded private storage, and empty
state after fresh composition/restart. The fixed actor, child-configuration
`resolvedAt`, 30-minute maximum TTL, one worker, one retry, cost ceiling, and
three-variable restart rollback remain exact.

### Decision and safety separation — PASS

Decision B still separately owns positive workspace-authority provenance,
lifecycle, final-edge consumption, and rollback. Neither decision implies the
other. No source work may begin until Decision A and Decision B each have an
independent PASS plus exact record and the combined implementation-readiness
fan-in passes.

Explicit denial, invalid or absent authority, context/path failure, disallowed
governance, high-risk/non-selected routes, A1-A4, Agent Runtime policy and empty
relaxation allowlist, and all provider/tool/MCP/host/grant/external floors
remain strict. No source/live/G3/G3.5/Track-B/P1-P4 authorization is implied.

## Decision matrix

| Requirement                                                   | Result | Conclusion                                                       |
| ------------------------------------------------------------- | ------ | ---------------------------------------------------------------- |
| Dispatch hash                                                 | PASS   | Exact `0ef80c...ebfc`                                            |
| RETURN `129` cost correlation ID                              | PASS   | Exact fixed and general request-opening forms                    |
| Cost amount/timing/idempotency/overrun/privacy                | PASS   | UTF-8 bytes, pre-owner debit, fail-closed, private numeric state |
| Eligibility, two-row owner result, and strict misses          | PASS   | Complete owner-available predicate and immutable result          |
| Gateway pass-through/no semantic reconstruction               | PASS   | Exact owner object plus envelope-only validation                 |
| Public serialized delta and follow-on lifecycle               | PASS   | Exact existing-field delta; one row then unavailable return      |
| Campaign owner/budgets/TTL/restart                            | PASS   | Gateway-owned bounded ledger and clean rollback                  |
| Decision A/B separation                                       | PASS   | Separate packet, review, record, and combined readiness          |
| Hard floors, Runtime veto, A1-A4, and empty relaxation set    | PASS   | Preserved                                                        |
| No source/live/G3/G3.5/Track-B/P1-P4/capability authorization | PASS   | Decision-only boundary preserved                                 |
| Standing structural `yes` applicability                       | PASS   | May now be recorded for Decision A only                          |

## Focused non-mutating validation

| Check                                       | Fresh result                                                                      |
| ------------------------------------------- | --------------------------------------------------------------------------------- |
| Packet and RETURN-report SHA-256 continuity | PASS                                                                              |
| Accepted source/projection hash continuity  | PASS                                                                              |
| Packet and prior-review Prettier check      | PASS                                                                              |
| Packet diff whitespace check                | PASS                                                                              |
| Activation or loopback smoke                | Not run; this review grants no activation and loopback remains non-green evidence |

No broad regression suite was rerun because packet `126` changes no source or
test behavior and the dispatched correction is confined to the previously
missing cost correlation term. Passing current-source tests recorded by review
`129` remain evidence for the unchanged baseline, not evidence of future G3
activation.

## Exact next allowed move

Create one Decision A standing-yes record that binds exact packet hash
`0ef80c4e79b4d6c5f4c31294acada0d46af2daad5762afb393011a2d6fcaebfc`
and this formatted report's final SHA-256. That record selects only Decision A
under the user's standing structural-yes instruction.

Then proceed to the separate Decision B readiness/packet/review/record chain.
Do not start Decision A or Decision B source implementation, combined
readiness, live activation, G3/G3.5, Track B/P1-P4, or any excluded capability
before their own required prerequisites pass.

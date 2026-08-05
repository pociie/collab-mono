# G3 Development-Open Activation Decision A Correction Final Review

## Verdict

**RETURN — corrected packet `126` closes the rule-row inventory, cross-owner
sequencing, command, actor, and time defects from review `127`, but it is not
yet an exact executable Decision A contract.**

Three bounded defects remain:

1. the eligibility predicate does not guarantee the promised owner-built
   `ready`/non-interrupt effective result;
2. the activated matched-request public value delta is incomplete and names
   owner-contract paths that are not the paths serialized by the current public
   trace projection; and
3. the campaign budget ledger has no exact module owner or deterministic debit
   semantics in the future implementation DAG.

These are packet defects, not source-edit authorization. G3 remains
`not_started`; Decision B remains separate and undecided; current G2 strict
parity, false/unavailable production workspace authority, empty Agent Runtime
relaxation allowlist, and A1-A4 remain unchanged.

## Review provenance

- `reviewed_at`: `2026-08-05T19:45:44+09:00`
- `execution_mode`: `codex_subagent`
- `reviewer_task`: `/root/g3_decision_a_correction_review`
- `review_kind`: fresh independent read-only decision/source/test review after
  RETURN `127`
- `writer_separation`: this reviewer did not author packet `126`, audit `125`,
  review `127`, the plan, product source, or tests
- `files_written`: this report only
- `activation_or_external_actions`: none
- `source_test_plan_packet_edits`: none
- `workspace_note`: the shared worktree contains the accepted G0-G2 work; no
  clean-diff assumption was used as evidence

The artifact's final SHA-256 is intentionally reported in the reviewer handoff
after formatting and validation because embedding its own digest would change
the digest.

## Bound evidence and hashes

All hashes were recomputed from the current worktree.

| Material                               | SHA-256                                                            |
| -------------------------------------- | ------------------------------------------------------------------ |
| Corrected Decision A packet `126`      | `5e24db790e652192b4ad506b0a978989a0e1dd65d10c2309ae382483fec6448b` |
| Returning review `127`                 | `3dd76ce84cdd0df66b4680a8ec44a37c5295e901998c1b8c7af050e36d4f248f` |
| Readiness audit `125`                  | `cc7e6212a2b9549473a7ab2ff33cf6f1963e1eaa57a94d2eac8fda69bba4cda0` |
| Active implementation plan             | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| Conversation finding `10`              | `c889cde74043b49532d5bc3b1f18362f639f92bb081c2ea918adaa60761bb160` |
| Public owner-contract packet `90`      | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` |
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
| Agent Runtime preparation lifecycle    | `a6d9f2252295803014cbb6ff37d3ab41fa3eac2d5e7868273d7107ea4a6b4c19` |
| Private recorder port                  | `47993545a74ba5d429b8e4419cae6d7f7a60ce57e1bc8203f2bce16b65b57789` |
| Private recorder adapter               | `a54143e15ddcdf0ea06411dd161ab4e8ad47dd9c3a0c6679c4df2a7587998c8b` |
| Current developer-ready smoke          | `041da273c81b4ca1ad429c745f0eea864c43321877b404a76cc6dde800e42a02` |

The dispatched packet hash matches exactly. Its embedded plan, audit, prior
review, owner, parser, and mapper fingerprints also match the current bytes.

## Five RETURN-category review

### 1. Exact owner rule inventory and top-level transition — PARTIAL RETURN

Packet `126:109-132` now defines the complete eligible result as exactly two
ordered rule rows and no other rule ID:

1. `ordinary-workspace-edit-approval`:
   `require_approval -> allow`, `wouldBlock=true`, `hardSafety=false`, reason
   `development_open_ordinary_workspace_approval_bypassed`;
2. `route-approval-required`:
   `require_approval -> allow`, `wouldBlock=true`, `hardSafety=false`, reason
   `development_open_route_approval_outcome_bypassed`.

The top-level decision is the same `require_approval -> allow` transition with
`wouldBlock=true`. The first row is the selected semantic cause and the second
is the generic outcome projection. Eligibility misses preserve the current rule
inventory and exact evaluated/effective parity. Gateway acceptance is bounded
to the complete two-row result and cannot traverse or reconstruct the route
contract.

The rule-row inventory itself resolves RETURN category 2 from review `127` and
is consistent with the two strict approval-related rows in the current
Conversation owner.

The surrounding eligibility contract does not yet guarantee that exact result.
Current owner recomputation derives governance status in this order: disallowed,
missing context or `judgement.needsMoreContext`, approval required,
`judgement.needsHumanDecision` or an interrupt/review route, then `ready`.
Effective topology also remains `human_interrupt` when the underlying judgement
selects that topology, even after authority becomes `write_granted`.

Packet `126:71-85` requires complete context, empty `missingKinds`, and non-high
risk, but it does not normatively require
`governedDecision.judgement.needsHumanDecision=false`,
`governedDecision.judgement.needsMoreContext=false`, or bind the exact allowed
non-interrupt effective topology. A structurally supplied workspace-edit
judgement can therefore satisfy the listed predicate yet recompute to
`review_required`/`human_interrupt`, contradicting packet `126:99-107`'s
`ready` and non-interrupt result and the promised top-level `allow` row.

Required bounded correction: add those exact judgement predicates, bind the
single fixed scenario's evaluated/effective topology, and require the owner to
reject the selected difference unless recomputation produces the complete
promised `allow`/`ready` result. This does not authorize Gateway reconstruction.

### 2. Later Runtime veto sequencing and zero host calls — PASS

The Conversation eligibility predicate now contains only facts available at
the Conversation owner boundary. Packet `126:288-292,367-369` places the Agent
Runtime effective guardrail later, at the existing Runtime/final-edge boundary.
It expressly forbids retroactive rewriting or invalidation of the already
recorded Conversation decision and requires an eligible route transition
followed by a Runtime hard block with zero driver/host calls.

No new Runtime-to-Conversation carrier or Runtime-first route ordering is
implied. Agent Runtime policy, sandbox, guardrail, provider, MCP, host, grant,
and its empty relaxation allowlist remain strict.

This resolves RETURN category 3 from review `127`.

### 3. Truthful public existing-field delta and strict byte parity — RETURN

Packet `126:162-191` correctly abandons impossible byte identity for the
activated matched request and retains byte identity for default, scope-miss,
expired, clean-restart, and explicit-enforced rows. It also forbids actor,
campaign, gate evaluation, stable reason, private-recorder, and authority
provenance leakage. Those corrections are accepted.

The matched-request delta is still not exact against the current projection:

- `PromptRunSubmissionWorkflow` serializes one `route_workflow_expectation`
  event containing root `summary`, `routeKind`, and `topology`, plus
  `routeWorkflowExpectation`, a reduced `routeContract` routing snapshot, and
  `routeExecutionExpectation`.
- The serialized `routeContract` contains only `id`, `routeKind`, `topology`,
  `classifier`, `confidence`, `evidenceRefs`, and `policyRuleIds`. It does not
  contain `approvalPolicy`, `toolPolicy`, or `governanceOutcome`. Packet
  `126:166-175` therefore names owner-contract paths as public changes without
  identifying the actual public projection path.
- The selected authority transition necessarily changes strict
  `human_interrupt` topology to the owner-built non-interrupt topology. That
  changes the event summary and root topology, as well as topology in
  `routeWorkflowExpectation`, reduced `routeContract`, and
  `routeExecutionExpectation`. These existing public field paths are not in the
  packet's exact delta list.
- `projectConversationRouteWorkflowExpectation` derives
  `coordinationRequired`, `coordinationKinds`, `requiredEvidenceKinds`, and
  `outputContractKinds` from topology, approval, governance status, stop
  condition, and required actions. The selected transition changes some or all
  of these values depending on the fixed route topology. Packet `126` does not
  bind the exact fixed topology or enumerate these serialized deltas.
- The actual approval/governance/tool values appear under
  `routeExecutionExpectation`. The packet lists four derived expectation
  changes but omits its topology and does not state that this is the public path
  for the approval/governance/tool delta.
- The complete owner-built effective control plane replaces the strict approval
  surface with existing workspace-edit visibility carrying
  `resume_without_approval`. Any resulting coordination, status, component, or
  trace lifecycle difference must be expressly enumerated or expressly proven
  absent. The phrase “existing control-plane approval/visibility values” is not
  an exact public projection contract.

Consequently, a writer could change public values not listed in the packet, or
could attempt to expose full owner-contract fields that are not currently in the
public trace, while claiming conformance. That fails review `127`'s requirement
for exact schema/key compatibility and exact permitted existing-field value
deltas.

Required bounded correction:

1. Bind one exact matched scenario and its evaluated and effective topology,
   consistent with the corrected owner eligibility predicate.
2. Enumerate the allowed before/after values at their actual serialized paths:
   event root, `routeWorkflowExpectation`, reduced `routeContract`, and
   `routeExecutionExpectation`.
3. Decide and enumerate any follow-on public coordination/status/component
   lifecycle delta caused by the effective control plane, or require exact proof
   that none is emitted.
4. Keep event names, schemas, keys, enum domains, and every non-enumerated value
   unchanged; retain exact strict bytes for default/scope-miss/expired/rollback
   rows and the existing no-gate-leak rule.

This is a bounded correction to RETURN category 1 from review `127`; it does
not authorize a new public field or schema.

### 4. Executable explicit-enforced command — PASS

Packet `126:393-400` now places `env -u
COLLAB_GATE_DEVELOPMENT_CAMPAIGN` before environment assignments. A fresh
non-activating syntax probe verified:

```sh
env -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  COLLAB_GATE_ENFORCEMENT_MODE=enforced \
  COLLAB_GATE_ENVIRONMENT=test \
  sh -c '<assert the two values and absent campaign>'
```

The probe exited `0`. The packet's clean rollback command also preserves valid
option ordering. The commands remain future contracts; neither activation nor
the known loopback-limited smoke was run.

This resolves RETURN category 4 from review `127`.

### 5. Actor, resolved time, TTL, and budget ownership — PARTIAL RETURN

Accepted corrections:

- The exact private actor and reviewed campaign owner are both the literal
  `g3_track_a_project_owner`.
- Child Gateway configuration `resolvedAt` is the sole activation timestamp and
  maps to Agent Runtime `activatedAt`.
- `expiresAt > resolvedAt` and
  `expiresAt - resolvedAt <= 1_800_000` are exact; there is no invented
  not-before rule without `startsAt`.
- Owner handoffs recheck observed time; expiry maps both owners to enforced and
  permits no differing route.
- The first campaign requires `workerBudget === 1`, `retryBudget === 1`, and a
  present positive `tokenOrCostBudget <= 10000`.

The consumption contract is still under-owned and under-specified:

- Packet `126:249-253` says only “a process-private campaign budget ledger.” It
  does not name Conversation, Agent Runtime, or Chat Gateway as its owner.
- The future implementation DAG assigns Gateway configuration, mapper, recorder,
  smoke, and rollback work, but assigns no ledger implementation boundary,
  port, adapter, or serialized owner step.
- “next worker,” “retry,” and “deterministic token/cost debit” do not define the
  atomic debit events. In particular, the packet does not decide whether the
  initial worker consumes the worker budget, when a retry is charged, what
  deterministic quantity consumes the token/cost budget, or how duplicate
  handoffs avoid double debit.
- “positive and at most `10000`” constrains one evidence-run debit but is not a
  deterministic accounting rule. A constant debit of `1` and a measured debit
  of `10000` would both satisfy the prose while proving different budget
  semantics.

The ledger therefore cannot yet be implemented or independently validated from
the packet without inventing material policy. Required bounded correction:

1. Name Chat Gateway composition/application as the process-private ledger
   owner and add it to the serialized future DAG, or select another existing
   owner with an exact boundary rationale.
2. Define the atomic worker, retry, and cost debit events, including initial
   admission, retry counting, idempotency/correlation, and the exact
   deterministic test-runtime cost metric.
3. Require fail-closed debit before the relevant run opening,
   orchestration/model/driver edge and zero owner/host use on an overrun.
4. Bind fresh composition/restart to an empty ledger and retain campaign plus
   request correlation without public or sensitive material.

This keeps the accepted literal actor and time/TTL corrections while returning
the unresolved ownership portion of category 5 from review `127`.

## Decision-boundary review

### Decision A and Decision B separation — PASS

Decision A selects route semantics and the bounded campaign only. Decision B
separately owns issuer/verifier, subject, canonical root and request/run
binding, approval relationship, lifecycle/revocation, hostile-material
containment, final-edge consumption, and authority rollback. Neither implies
the other; packet, review, record, implementation, and fan-in remain separate.

### No source before Decision B and combined readiness — PASS

Packet `126:12-16,308-337,436-444` grants no source writer, authority, live run,
or activation permission. Both decisions need independent PASS reviews and
exact records, followed by combined readiness, before the serialized source DAG
may start. Current product hashes remain the G2 evidence reviewed above; this
review made no source or test change.

### Parser vocabulary and environment containment — PASS

Every selected module, capability, denial, scope kind, environment, and campaign
key is accepted by the current exact-key Track-A parser. `development_open` is
limited to explicit local/test configuration. Production, malformed, unknown,
extra-key, contradictory, expired, wrong-request, wrong-root, and scope-miss
material remains fail-closed.

The exact first-campaign owner and tighter TTL/budget values require later
implementation at the already selected Gateway boundary; no new parser field or
enum is implied.

### Hard floors and exclusions — PASS

Explicit denial; absent, false, stale, revoked, malformed, or mismatched
authority; missing path/context; `allowed=false`; high risk; agent
configuration; review/recovery/workflow management; non-workspace approvals;
A1-A4; Runtime policy/sandbox/hook/guardrail; empty provider/MCP allowlists; and
default/production behavior all remain strict.

The packet does not authorize G3 or G3.5 PASS, Track B/P1-P4, a public schema or
export change, positive authority, synthetic approval, nonempty Runtime
relaxation, provider/tool/MCP/shell/credential/network/grant/host/external/deploy
behavior, or distributed A2A execution.

### Standing structural `yes` — PASS only after a later PASS review

The user's standing structural instruction is applicable to Decision A only
after a corrected packet receives a fresh independent PASS and an exact record
binds that packet and review hashes. It cannot bind this RETURN result and
cannot be reused for Decision B, combined implementation readiness, G3/G3.5,
Track B/P1-P4, a public change, or any excluded capability.

## Decision matrix

| Requirement                                                  | Result | Conclusion                                                             |
| ------------------------------------------------------------ | ------ | ---------------------------------------------------------------------- |
| Dispatch hash                                                | PASS   | Exact `5e24db...448b`                                                  |
| Exact two-row rule inventory and top-level transition        | PASS   | Complete ordered owner result and parity misses                        |
| Eligibility guarantees promised owner `allow`/`ready` result | RETURN | Missing exact judgement/context/topology predicates                    |
| Gateway owner pass-through/no route traversal                | PASS   | Exact owner object required                                            |
| Later Runtime veto/no retroactive rewrite/zero host calls    | PASS   | Correct owner sequencing and proof row                                 |
| Matched public existing-field value delta                    | RETURN | Actual serialized topology/workflow paths are incomplete               |
| Strict/default/scope-miss/expired/rollback byte parity       | PASS   | Explicitly retained                                                    |
| Public gate/actor/campaign/reason/authority leakage          | PASS   | Explicitly forbidden                                                   |
| Explicit-enforced command syntax                             | PASS   | Option-before-assignment probe exited `0`                              |
| Literal actor                                                | PASS   | Exact `g3_track_a_project_owner`                                       |
| `resolvedAt`/`activatedAt` and 30-minute maximum TTL         | PASS   | Exact reference and inequality                                         |
| Budget envelope values                                       | PASS   | Exact worker/retry and bounded required cost values                    |
| Budget ledger ownership and deterministic debit semantics    | RETURN | No named DAG owner or exact debit events/metric                        |
| Decision A/B separation                                      | PASS   | Independent packet/review/record/fan-in                                |
| No source authorization before B plus combined readiness     | PASS   | Semantic/campaign decision only                                        |
| Parser vocabulary and production/scope failure               | PASS   | Current exact-key Track-A parser accepts the envelope and fails closed |
| Hard floors and A1-A4                                        | PASS   | Preserved                                                              |
| No G3/G3.5/Track B/P1-P4/public schema/Runtime capability    | PASS   | Explicit non-goals and `not_started`/`not_selected` states remain      |
| Standing structural `yes` applicability                      | PASS   | Only after a later independent PASS and hash-bound Decision A record   |

## Focused validation

| Command/check                                     | Fresh result                                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Conversation owner focus                          | PASS, `2 files / 40 tests`                                                                        |
| Gateway parser/mapper/envelope/trace/socket focus | PASS, `5 files / 44 tests`                                                                        |
| Conversation package typecheck                    | PASS                                                                                              |
| Chat Gateway package typecheck                    | PASS                                                                                              |
| Harness plan packet strict check                  | PASS, `0` issues / `0` warnings                                                                   |
| Loop architecture check                           | PASS, `0` issues / `0` warnings                                                                   |
| Loop link check                                   | PASS, `0` issues / `0` warnings                                                                   |
| Packet/plan/prior-review Prettier check           | PASS                                                                                              |
| Focused diff check                                | PASS                                                                                              |
| Explicit-enforced environment syntax probe        | PASS, exit `0`                                                                                    |
| Packet and source hash continuity                 | PASS for every fingerprint listed above                                                           |
| Activation/loopback smoke                         | Not run; Decision A does not authorize it and the known `listen EPERM 127.0.0.1` evidence remains |

The passing tests prove the current G2 strict implementation and projection
shape. They do not fill in the three missing future Decision A semantics.

## Exact next allowed move

Revise packet `126` only, preserving hash
`5e24db790e652192b4ad506b0a978989a0e1dd65d10c2309ae382483fec6448b`
in this RETURN history. The next packet correction must:

1. make owner eligibility guarantee the exact `allow`/`ready` non-interrupt
   result and bind the exact matched scenario/topology;
2. enumerate all actual serialized existing-field deltas plus any follow-on
   public lifecycle delta;
3. name the budget ledger owner and define atomic deterministic debit semantics;
4. retain the accepted two-row rule contract, later Runtime veto, command order,
   actor, `resolvedAt`/TTL, strict byte-parity rows, no-leak boundary, hard floors,
   Decision A/B separation, no-source-before-B rule, and every exclusion; and
5. obtain a new independent review before any standing-yes record is created.

Do not create the Decision A record from this review. Do not start Decision A
source work, Decision B source work, activation, or G3 fan-in. Decision B packet
materialization may proceed only as a separate decision workflow and must not
absorb these corrections.

## Final disposition

**RETURN corrected packet `126` for the three bounded corrections above.**

Preserve G2 as `passed`, formal G0B as `conditional`, G3 as `not_started`,
Track B/P1-P4 as `not_selected`, production workspace authority as
false/unavailable, the Agent Runtime relaxation allowlist as empty, and all
public/provider/tool/MCP/grant/host/external/A2A surfaces unchanged.

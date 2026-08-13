# Instruction Ingress Provenance Hardening: Solution

## Current Status

- Overall status: `plan-revision-2-pending-independent-validation`
- Plan revision: `2`
- Selected plan:
  [Instruction Ingress Provenance Hardening Roadmap](../../plan/agent-operation/instruction-ingress-provenance-hardening/00-roadmap.md)
- Problem report: [problem.md](problem.md)
- Selected base: `0ea01a5c2facf02db00a4d0696e52d34a42b0d29`
- Selected base tree: `6325f75a63b68fe47d955720c52272c9e9c69675`
- Recovery checkpoint: `checkpoint:phase10-authority-scope-fork-r1`
- Recovery branch: `judangs/instruction-ingress-provenance-hardening-r1`
- Rejected plan commit: `265cc7e90c1c30ad6384613a6918272f62d756ff`
- Rejected plan tree: `c3eee4310f49be3a3ad601cc03d2bff17f8bfd5d`
- Candidate status: `not-created`
- Independent validation: `not-started`
- Delivery status: `not-started`
- Runtime promotion: `not-authorized`
- Control strength: `report_only`

The implemented boundary has not changed in this Phase 10 plan correction. The
current v1 checker remains the repository behavior at the selected base. Plan
revision 2 corrects the user-authority projection while preserving all phase,
assignment, admission, validation, settlement, and provider gates. It does not
accept a source candidate or activate runtime enforcement.

## Selected Solution

Adopt an additive provenance-aware admission revision inside the existing
instruction execution admission package. It will carry a content-free typed
ingress chain and require admission to evaluate origin, purpose, channel,
authority, causality, lifecycle/objective revision, disposition, and privacy in
addition to the existing target/plan/assignment/completion/settlement evidence.

The solution uses four boundaries:

1. **Ingress provenance:** describe how an instruction entered the active
   objective without storing its content.
2. **Admission:** deterministically compare provenance with mode, target,
   authority, phase, completion, and settlement facts.
3. **Lifecycle/recovery:** bind pause/resume, handoff, HITL, objective change,
   checkpoint, rollback, replay, and stale Run as distinct causal events.
4. **Promotion:** retain `authorityEffect: none` and
   `acceptedAsEvidence: false`; runtime enforcement needs a separate adapter,
   evidence set, decision, migration, and rollback.

## Provenance Envelope Decision

The Phase 10 decision will freeze exact schema names, but the required semantic
shape is:

| Field family | Required meaning                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| identity     | synthetic envelope/instruction refs, revision, content digest, correlation, causation, sequence                                   |
| actor        | opaque actor ref plus closed actor kind: human requester, coordinator, worker, validator, runtime adapter, provider adapter       |
| purpose      | objective select/change, assignment, pause, resume, handoff, validator finding, HITL decision, rollback request, delivery request |
| channel      | direct user, supervised dispatch, orchestration message, sealed handoff, validator report, decision gate, runtime replay          |
| authority    | requested classes, separately evidenced granted classes, exact scope/freshness, explicit denial/non-authority                     |
| lifecycle    | objective/session/recovery revisions, current/superseded/rejected/replay-only disposition, handoff/change/checkpoint refs         |
| privacy      | content-free payload policy, classification, managed-content status, bounded evidence refs                                        |

Authority classes remain independent: intent, coordination, source write,
validation, acceptance, session control, integration, external effect, and
promotion. An actor kind, purpose, channel, or transport cannot grant a class.

## Lifecycle Semantics

### Fresh HITL and rejected history

`decision:successor-bounded-delivery-2026-08-14` is a new causal root selecting
one successor and authorizing its bounded plan/report, package-local
implementation/correction/tests/docs, commits, independent validation, branch
push, and one stacked Draft PR create/update targeting PR #88. The narrower
docs-only Phase 0 assignment did not shrink this user decision. Later effects
still need exact phase, assignment, admission, settlement, and provider
evidence, but need no second user decision while scope remains unchanged.

The rejected source commits, rejected plan commit, and
`run:rejected-series-stale` remain historical inputs. Replaying their
instruction or validator evidence yields `replay_only`, stale, or
provenance-unverified results and never current authority. The current decision
does not authorize merge, retarget, runtime enforcement/promotion, destructive
recovery, stale-Run mutation, fenced paths, old-candidate acceptance, or PR
#88/#89/#90 mutation.

### Pause and resume

Pause records reason, reversibility, resume condition, current objective,
checkpoint, claims, and authority. Resume is a new instruction envelope and
requires a fresh heartbeat/claim audit, exact Task Root/HEAD/tree, current
objective/session/recovery revisions, refreshed authority, and admission.

### Coordinator handoff

Use `checkpoint -> seal -> offer -> accept -> transfer -> revalidate -> resume`.
The handoff channel carries coordination evidence only. Handoff publication,
acceptance, ownership transfer, source release, target reacquisition, and resume
are separate receipts; missing transfer keeps source mutation fenced.

### Validator finding and correction

A validator envelope has purpose `validator_finding` and validation authority.
It may reject a candidate and identify one changed fingerprint. It cannot edit
the candidate, authorize correction, accept its own fix, or grant integration.
Within the already authorized bounded scope, correction requires a fresh exact
phase-owner writer assignment and admission, not another user decision. A fresh
user decision is required for material scope change or the stated rejection
threshold.

### Objective change, checkpoint, and rollback

A material objective-change envelope binds Active Work Change Impact, affected
owner acknowledgements, fresh HITL, successor revision, and invalidated
evidence. Mutation pauses until all dependent owners converge. Recovery begins
from a safety checkpoint and selects only resume, digest-bound owned-path
restore, or checkpoint fork; it preserves causal history and starts a new
recovery epoch.

## Privacy Design

The schema makes portable content-free behavior primary and keeps pattern
scanning as defense in depth. Arbitrary narrative fields are excluded; opaque
refs are length/shape bounded; classification and payload policy are required;
managed content is referenced with availability/digest/access policy rather
than inlined.

Synthetic adversarial fixtures cover:

- prompt or transcript fragments hidden in permitted strings;
- encoded or fragmented secret-shaped content;
- unrecognized provider/runtime identifier families;
- aliased sensitive keys;
- unclassified or replayable managed-content refs;
- high-cardinality free text in identifier-like fields.

The checker will claim coverage only for named deterministic classes. It will
not claim universal secret detection. Unknown classification or payload policy
fails closed or requires context.

## Compatibility And Migration

- Preserve the three rejected commits without amend, squash, rebase, or drop.
- Prefer an additive provenance-aware input/report version.
- Preserve v1 parsing/checker behavior as legacy report-only evidence while
  marking its ingress provenance explicitly unverified.
- Do not silently reinterpret a v1 positive result as provenance-complete.
- Do not depend on or modify PR #89 task-assignment or PR #90 prompt-engineering
  contracts; consume them only as separately owned compatibility context.
- Runtime adoption requires versioned storage/API changes, migration/rebuild,
  shadow parity, positive/negative fixtures, rollback, and explicit owner HITL.

## Alternatives Not Selected

| Alternative                                     | Reason not selected                                                                                 |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Treat content digest as sufficient provenance   | does not identify actor, purpose, channel, authority, or causal freshness                           |
| Add more evidence roles only                    | roles correlate evidence but do not model instruction ingress/lifecycle purpose                     |
| Put raw prompts/transcripts in the packet       | violates privacy, context, retention, and replayable-authority boundaries                           |
| Infer authority from coordinator/validator role | violates least privilege and self-acceptance separation                                             |
| Rewrite v1 in place                             | risks silent compatibility change and retroactive reinterpretation                                  |
| Resume the stale Run                            | conflates immutable Git continuity with runtime ownership/authority continuity                      |
| Edit PR #89/#90 shared contracts/indexes        | creates ownership/path conflicts and duplicates separately owned responsibilities                   |
| Promote the checker directly to a runtime gate  | lacks adapter parity, accepted false-positive/negative evidence, migration, rollback, and authority |

## Phase And Change Ledger

| Date       | Change                                                              | Result                                                 |
| ---------- | ------------------------------------------------------------------- | ------------------------------------------------------ |
| 2026-08-13 | `candidate:rejected-01` created                                     | rejected; preserved                                    |
| 2026-08-13 | `candidate:rejected-02` created                                     | rejected; preserved                                    |
| 2026-08-13 | `candidate:rejected-03` created                                     | rejected; preserved as immutable successor base        |
| 2026-08-14 | fresh user HITL selected one successor plan                         | non-retroactive plan authority recorded                |
| 2026-08-14 | roadmap, four phase contracts, and problem/solution reports created | Phase 10 selected; source implementation not started   |
| 2026-08-14 | revision-1 plan independently reviewed at `265cc7e9` / `c3eee431`   | rejected as `P0-AUTH-SCOPE-001`; history preserved     |
| 2026-08-14 | two revision-1 validator resources stopped but remained retained    | original Task Root kept read-only; no release inferred |
| 2026-08-14 | forked `checkpoint:phase10-authority-scope-fork-r1` for revision 2  | forward correction on recovery branch                  |
| 2026-08-14 | separated direct-user authority from docs-only writer assignment    | bounded implementation/delivery scope restored         |

Future implementation, validation, correction, delivery, and settlement entries
must name exact candidate commit/tree, commands/results, failure fingerprint,
authority, and residual risk. Do not overwrite earlier rows.

## Problem Traceability

| Problem   | Selected control                                                   | Validation                                             | Current state |
| --------- | ------------------------------------------------------------------ | ------------------------------------------------------ | ------------- |
| P-IIP-001 | typed causal ingress chain                                         | fresh/stale/replay fixture matrix                      | planned       |
| P-IIP-002 | closed actor/purpose/channel/authority types and non-inheritance   | authority precedence tests                             | planned       |
| P-IIP-003 | causal pause/resume and sealed handoff binding                     | valid/stale/incomplete lifecycle replay                | planned       |
| P-IIP-004 | purpose-safe validator/HITL envelopes and separate grants          | finding-without-grant and HITL freshness tests         | planned       |
| P-IIP-005 | change-impact/checkpoint/recovery bindings                         | objective-change, invalidation, restore/fork scenarios | planned       |
| P-IIP-006 | stale Run `replay_only` plus fresh Run/epoch                       | old-to-new replay rejection                            | planned       |
| P-IIP-007 | content-free schema, privacy policy, named false-negative fixtures | adversarial privacy suite                              | planned       |
| P-IIP-008 | PR #88 stack and refreshed PR #89/#90 path fences                  | ancestry/path/provider delivery checks                 | planned       |
| P-IIP-009 | explicit report-only output and separate promotion gate            | no-effect assertions and boundary review               | planned       |

## Validation Ledger

No implementation validation is claimed yet. Phase 0 documentation validation
on 2026-08-14 produced:

| Check                                                               | Result                                           |
| ------------------------------------------------------------------- | ------------------------------------------------ |
| repository Prettier configuration over the seven new Markdown files | passed; all files matched                        |
| `check_loop_links.py` over the new plan directory with `--strict`   | passed; zero issues/warnings                     |
| `check_loop_links.py` over the new report directory with `--strict` | passed; zero issues/warnings                     |
| `check_phase_plan_documents.py` over the selected plan              | passed; four phases, one selected, zero findings |
| `git diff --check`                                                  | passed                                           |

Independent read-only review of exact revision-1 plan commit
`265cc7e90c1c30ad6384613a6918272f62d756ff` and tree
`c3eee4310f49be3a3ad601cc03d2bff17f8bfd5d` rejected that plan with
`P0-AUTH-SCOPE-001`. The review found that the direct user's bounded
implementation, validation, push, and stacked Draft PR authority had been
incorrectly reduced to the docs-only Phase 0 writer assignment. The rejection
did not accept or mutate any source candidate.

Revision-2 writer checks and the exact correction commit/tree are recorded
after the forward correction. Independent validation of that new exact tree is
still required; writer checks are not acceptance.

The isolated worktree did not contain local dependencies, so the repository
formatter wrapper could not find its worktree-local Prettier binary. The same
repository-managed Prettier version from the settled primary checkout was run
with this checkout's configuration and ignore file. No dependencies or
generated outputs were installed into the Task Root. Typecheck and full fitness
were not run because this slice adds only new Markdown plan/report files and
crosses no source or architecture boundary.

The exact documentation commit/tree is recorded in the dispatch completion
receipt after the validated files are committed. Later phases run:

1. phase-plan, Markdown, relative-link, and diff checks;
2. focused admission schema/checker/test suite;
3. six-mode and loop checks;
4. synthetic shadow replay;
5. independent exact-tree validation;
6. applicable repository fitness;
7. branch/provider delivery and settlement checks.

A pass on a different tree, writer self-review, or `report_only_candidate`
decision is not acceptance.

## Normal, Rejection, And Unknown Behavior

| Path                                                   | Expected report-only behavior                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| fresh complete provenance and separate authority       | evaluate remaining admission evidence; positive result is still not effect authority |
| missing provenance or authority source                 | `require_context` before effect; deny post-effect/transition claims                  |
| contradictory actor/purpose/channel/authority          | `not_admitted`                                                                       |
| stale, superseded, revoked, or replay-only instruction | `not_admitted` for current effect                                                    |
| v1 input                                               | legacy/provenance-unverified; no v2 provenance claim                                 |
| privacy classification/payload policy absent           | fail closed or require context according to stage                                    |
| named sensitive portable payload                       | structural/privacy finding                                                           |
| unknown provider/runtime state                         | preserve unknown and reread; never infer success                                     |

## Delivery And Path Fence

The final candidate on
`judangs/instruction-ingress-provenance-hardening-r1` remains stacked over Draft
PR #88. Delivery initially targets `agent/ai-execution-mode-operation` under the
current bounded user decision. Retargeting to `integration` is not authorized;
it requires a separate future decision after PR #88 merge/read-back.

All PR #89 and PR #90 changed paths are fenced. The implementation target is
package-local under
`artifacts/loop-architecture/package/instruction-execution-admission-contract/**`.
Shared indexes, `AGENTS.md`, root governance fitness, prompt-engineering,
task-assignment, knowledge/reference, and `docs/report/README.md` remain
read-only. Heads, bases, path digests, and intersections are refreshed before
each material writer/validator/delivery phase.

## Rollback And Stop Conditions

Checkpoint before mutation, validation, delivery, pause, handoff, or recovery.
Rollback uses resume, digest-bound owned-path restore, or checkpoint fork and
always preserves the rejected commits and stale Run evidence. Published history
uses forward correction.

Stop for authority ambiguity, provenance gaps, sensitive portable content,
privacy false negatives, stale replay, unaccepted objective change, wrong-tree
validation, path overlap, provider/base drift, unsettled resources, repeated
fingerprints, or any ungranted runtime/integration/external/destructive effect.

## Residual Risks And Promotion Boundary

- Finite privacy fixtures cannot prove absence of all sensitive content.
- Provider and runtime adapters may expose provenance differently or not at all.
- Legacy v1 evidence remains weaker and must not be used as v2 proof.
- PR #89/#90 may drift and invalidate the package-local assumption.
- Two stopped revision-1 validator resources remain truthfully retained on the
  read-only predecessor root until their recorded owner/wake settlement occurs.
- Report-only adoption depends on consumers honoring the result.

Runtime promotion requires representative shadow runs, accepted false-positive
and false-negative review, adapter parity, schema migration/rebuild, timeout and
error semantics, idempotency, observability, rollback, and a fresh authority
decision. Until then the honest status is
`pending-runtime-adoption`, never `resolved` end to end.

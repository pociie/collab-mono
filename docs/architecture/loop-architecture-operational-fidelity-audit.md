# Loop Architecture Operational Fidelity Audit

## Audit Boundary

This audit compares the current worktree with the latest fetched remote main:

- remote: `origin/main`
- commit: `f3b99b29a2947370e37b25a26c73bb6d40012edd`
- commit date: `2026-08-25T17:07:38+09:00`
- remote Loop Architecture tree: 1,021 files, including 63 package contract
  directories and legacy `core`, `hooks`, `lifecycle`, `registry`, `scripts`,
  and `skill` surfaces
- current native Loop Architecture tree: Components, Composition, generated
  inventory, and framework specifications; legacy package ownership is absent

The remote tree is a functional-intent baseline, not a target directory shape.
The current refactor may preserve a requirement under a native Loop, Workflow,
Agent, Gate, Checker, Knowledge, External, Pattern, Component, or Composition.

## Audit Method

One requirement family receives one of these dispositions:

- `owned`: a current semantic owner and checked direct reference exist;
- `partial`: a static owner exists but composition, consumer, runtime, or user-
  journey evidence is missing;
- `require_context`: current evidence cannot establish parity;
- `retired`: removal satisfies every removal-admission criterion;
- `invalid_claim`: a completion claim conflicts with current repository facts.

File presence and generated inventory membership do not prove functional or
runtime parity.

## Remote Functional-Intent Ledger

| Remote contract family                                                                  | Current semantic owners                                                                   | Static disposition | Missing operational evidence                                                                      |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| six-mode routing, execution mode composition/transition, follow-up routing              | `components/execution-routing`, execution-preparation Workflow, mode-aware and HITL Loops | `partial`          | deterministic minimum-question plan, continuity situation binding, runtime reassessment           |
| prompt engineering, How-context, user-understanding projection, instruction admission   | prompt-assistance, prompt-how-context and mode-aware assistance Loops; prompt knowledge   | `partial`          | prompt-driven continuity journey and accept/decline/cancel presentation evidence                  |
| Agent capability, dynamic Agent, review Architecture, authority and reviewer competence | `artifacts/agents/**`, assurance and agent-review Loops                                   | `owned`            | runtime identity, capability, independence, delivery, and settlement receipts                     |
| Agent coordination, distributed collaboration, adaptive Architecture transition         | coordination and adaptive Components, Agent Architecture and Agent Swarm specs            | `partial`          | fairness/backpressure/deadlock, latency/capacity, live topology transition evidence               |
| Workflow Pattern registry and Loop scope/hierarchy                                      | native Pattern units, Workflow spec, Loop spec                                            | `owned`            | generated discovery still reports every scope unresolved                                          |
| operation order/lifecycle, phase, work binding/objective change, successor activation   | Workflow spec; work, supervision, reconciliation, and successor Loops                     | `partial`          | one composable engineering-continuity Workflow and end-to-end convergence evidence                |
| workspace memory operation and runtime Artifact bundle                                  | working-memory, session-handoff, runtime memory knowledge, runtime-artifact governance    | `partial`          | same-worktree successor-session and cross-worktree accepted handoff composition                   |
| reusable Artifact assessment/discovery/lifecycle/package migration                      | reusable-artifact lifecycle Loop, reuse Component, generated inventory                    | `partial`          | lifecycle Loop is not composable by Workflow v2; 245 inventory members remain unresolved          |
| tool adapter and external capability                                                    | external Artifact family, tool-capability Loop, reusable lifecycle Loop                   | `partial`          | provider adapter invocation/read-back/runtime capability evidence                                 |
| knowledge context/graph/store/offline evaluation/progressive acquisition                | knowledge Artifacts and research/knowledge Loops                                          | `owned`            | current knowledge freshness and runtime retrieval acceptance remain consumer-owned                |
| engineering gate/evaluation/calibration/optimization/rubric algorithms                  | assessment/improvement Loops, Gate family, interoperability rubric                        | `partial`          | Loop Architecture Component breadth/narrowness profile and user-journey operability criteria      |
| human decision, HITL feedback, assurance/control transition                             | human-decision and HITL Loops, assurance Gates                                            | `owned`            | interaction adapter and real decline/cancel/resume evidence                                       |
| documentation surface, semantic rule/reconciliation, GitHub/team admission              | document, work, management, and project-management owners                                 | `owned`            | external effects and consumer acceptance remain outside Loop Architecture                         |
| operational observability and harness engineering                                       | execution-supervision Loop and harness-engineering support boundary                       | `partial`          | supervision Loop is not in a high-level continuity Workflow; progress UX not evaluated end to end |

## Current Facts That Invalidate Broad Completion Claims

1. `workflow-composition/v2` composes `agent-loop/v2` Loops, but the operational
   Loops required by the requested user journeys are still `harness-loop/v1`:
   runtime-context discovery, session handoff/resume, shared-worktree
   coordination, execution supervision, and reusable-Artifact lifecycle.
2. The only default high-level Workflow covers execution preparation. It does
   not represent execution continuity, handoff, shared-worktree settlement,
   Artifact reuse, supervision, or cancellation.
3. The generated inventory reports 288 stable units but 245 unresolved members
   and assigns all 288 units to unresolved scope. It is navigation evidence,
   not consumer closure or owner acceptance.
4. Existing Components are deterministic and report-only, but there is no
   Component that maps normalized session/worktree/memory/reuse/user-presence
   facts to required operating Loops and interaction obligations.
5. Static schema/checker success cannot prove provider delivery, durable resume,
   real user interaction, worktree claim settlement, runtime enforcement, or
   accepted outcomes.

Therefore the target-completion table in
`loop-architecture-artifact-composition.md` is accurate for the bounded native
foundation it names, but its broad words `complete`, `active consumers`, and
`runtime` cannot be read as operational parity for the requested engineering
journeys. The appropriate current disposition is `partial` or
`require_context` until the ten-cycle evidence closes it.

## User-Experience Acceptance Surface

| Journey                            | Required Loop owners                                       | Workflow responsibility                          | User-visible evidence                                              |
| ---------------------------------- | ---------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------ |
| one prompt, one session            | routing, context, memory, tool capability                  | preparation then admitted work                   | acknowledgement, selected mode/Workflow, missing facts             |
| successor session in same worktree | runtime context, working memory, handoff/resume            | bind accepted capsule before work                | source session, cursor, stale/conflicting facts, resume result     |
| simultaneous child worktrees       | runtime context, shared-worktree coordination, supervision | claims before writes; fan-in after settlement    | owner, HEAD, writer claim, conflict, per-resource settlement       |
| memory divergence                  | working memory and handoff/resume                          | preserve source namespaces before selection      | conflicting variants, selection/hold, no implicit merge            |
| reusable Artifact demand           | reusable lifecycle and reuse resolution                    | discover/admit before external/build fallback    | selected/rejected candidates, residual gap, evidence freshness     |
| long/background work               | execution supervision                                      | progress checkpoints and terminal reconciliation | acknowledgement, progress cursor, wake condition, cancel/resume    |
| no progress or unchanged blocker   | execution supervision and change-impact                    | hold/replan branch                               | stable fingerprint, cause, next trigger; no duplicate work         |
| cancel or decline                  | human decision and supervision                             | distinct branch then settlement                  | recorded outcome, effects stopped where authorized, residual state |

## Responsibility-Cohesion Rubric

Apply the shared component-interoperability rubric rather than a separate
architecture-only score.

### Split

Split when a unit owns two independently changing decisions or lifecycle clocks,
requires unrelated inputs, has different authority/effect boundaries, or cannot
name one terminal output. A Component that both selects a Workflow and performs
worktree settlement must be split: selection is a report-only Component;
settlement is a Loop/runtime-owner concern.

### Compose

Compose when independent units must be ordered, branched, joined, or converged.
Workflow owns the relationship; it does not absorb the units' semantics.

### Merge or reference

Merge or reference when a candidate has no independently testable typed port,
differs only by names/provider vocabulary, or always changes with another unit.
Provider facts remain External/Knowledge references rather than creating a
provider-specific Loop Architecture Component.

### Keep

Keep an independent Component only when it owns one high-level deterministic
decision, has normalized typed inputs and report-only output, preserves
unknown/conflicting facts, has source-grounded rules, exact counterexamples,
and can be replaced without changing Loop lifecycle or Workflow order.

## Ten-Cycle Trace

| Cycle | Finding addressed                        | Target artifact/evidence                   | Initial status |
| ----- | ---------------------------------------- | ------------------------------------------ | -------------- |
| 01    | remote intent not explicitly mapped      | this parity ledger                         | complete       |
| 02    | broad/narrow Component decision implicit | shared interoperability rubric             | in progress    |
| 03    | same-worktree session gap                | composable runtime-context/handoff ports   | pending        |
| 04    | child-worktree coordination gap          | composable worktree ports and fixtures     | pending        |
| 05    | memory/reuse disconnected                | composable memory/reuse ports and fixtures | pending        |
| 06    | progress/cancel UX implicit              | supervision interaction obligations        | pending        |
| 07    | no situation-aware selector              | operational-continuity Component           | pending        |
| 08    | no continuity Workflow                   | `artifacts/workflows/**` composition       | pending        |
| 09    | no representative end-to-end eval        | journey fixtures and repeatability         | pending        |
| 10    | broad completion wording                 | final parity and remaining-risk audit      | pending        |

## Non-Authority Boundary

This audit does not activate a Workflow, resume a session, claim a worktree,
read peer memory contents, dispatch an Agent or Swarm, authorize an effect,
accept output, or declare runtime parity.

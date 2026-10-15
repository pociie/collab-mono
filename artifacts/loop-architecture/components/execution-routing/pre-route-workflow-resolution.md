# Pre-Route Workflow Resolution

## Purpose

This document is the stable framework entrypoint for resolving one request
before execution architecture is selected. It routes each part of the decision
to its native Component, Composition, or functional artifact owner; it does not
duplicate their policy, schemas, algorithms, runtime operation, or evidence.

Pre-route resolution is report-only. It grants no phase, capability,
instruction-admission, ownership, effect, acceptance, or settlement authority.

## Required Resolution

For every request:

1. bind the exact request revision and determine whether it starts, continues,
   explains, inspects, validates, corrects, constrains, replaces, delegates, or
   controls an existing objective;
2. preserve one outer objective while its requirement owner decomposes a
   compound instruction into bounded scopes and explicit dependencies; do not
   create a blended mode;
3. when it is a follow-up, build a sanitized continuity projection from the
   relevant chronology: coverage, same-session or cross-session boundary,
   prior primary mode, outer obligation, and completion-evidence disposition;
4. when a selected phase is active, classify each added requirement through the
   in-flight requirement-scope contract before editing the current, plan-wide,
   successor, or separate-workstream document owner;
5. for each bounded scope, preserve missing or conflicting facts and use the
   [Execution Routing Component](./component.json)
   to select one candidate mode plus its effective primary/segment disposition,
   or return `require_context`;
6. before any filesystem-producing action, bind output content class, purpose,
   retention, target root, and repository-relative target path through Runtime
   Artifact Governance; missing, unknown, conflicting, retired, or
   path-inconsistent disposition returns `require_context` before the write;
7. for an in-flight change, invoke Context Resolution to reuse or recompose the
   exact consumer Projection, preserving protected and new requirement claims,
   conflicts, unknowns, example dispositions, budget, and invalidation evidence;
8. use the
   [Default AI Execution Control Composition](../../compositions/default-ai-execution-control/composition.json)
   to determine which later Components are eligible for that mode;
9. for `loop` or `orchestration`, admit the exact selected roadmap, current
   executable phase document, readiness review, request revision, and content
   digests before material execution; a missing, stale, blocked, or rescope-
   required binding returns `hold`, while every other mode records explicit
   `not_required`;
10. apply Work Pattern Context Resolution's injected rubric at the last
    responsible stages, preserving task-domain facts, unknowns, conflicts,
    contribution/dependency/ownership requirements, current reusable coverage,
    and any bounded task-local hypothesis;
11. for `loop` or `orchestration`, bind every plan-phase domain question to a
    material contribution, dependency, expected artifact kind, capability-
    evidenced expert owner, independent validator when required, aggregation
    owner, non-responsibilities, and source freshness/conflict evidence;
12. resolve reusable artifacts, Workflow pattern, Agent Architecture, Agent
    Swarm, and coordination only through the activated Components; an observed
    domain term, selected mode, baseline pattern, expert title, or worker count
    never selects or promotes a pattern;
13. bind the exact effective-primary or segment scope to the selected Subject
    topology, while marking coverage, ambient orchestration, and Controller
    topology as non-Subject scopes;
14. bind the exact route, mode-state revision, and validated context Projection
    to a separate mode-reasoning Meta Loop envelope for the effective primary,
    each bounded segment, and each sequential successor;
15. when `orchestration` is selected, require both a qualified Agent
    Architecture and matching Agent Swarm, then require actual acknowledged
    members, plan/phase-bound contribution artifacts, inter-Agent delivery and
    acknowledgement receipts, independent validation, aggregation, dissent
    disposition, and settlement evidence before emitting a ready Swarm-
    operation receipt; selection metadata alone never proves operation;
16. make separate ownership, phase, capability, instruction-admission, effect,
    acceptance, and settlement decisions before material execution; and
17. invoke material-change reassessment on a successor revision when a governed
    fact changes.

Use the smallest eligible mode. Missing ownership, capability, lifecycle
readiness, effect admission, or instruction admission is non-compensatory and
cannot be offset by a score, preference, or larger architecture.

### Chronology projection

Chronological inspection may use local runtime session records, but tracked
artifacts retain only the sanitized projection and portable evidence refs. Do
not store raw prompts, full transcripts, private reasoning, local session file
paths, or replayable provider handles.

The current sentence does not automatically define a new objective. If an
active `loop` receives an explanation, inspection, or bounded edit request for
the same objective, route that work as a lower `communication`,
`investigation`, or `single_task` segment while preserving `loop` as the
effective primary mode. A final response or worker completion is not completion
evidence for the parent obligation. A user correction invalidates a prior
settlement claim until the native completion evidence is reconciled.

Execution surface is also not contribution shape. One delegated writer can
still produce one material contribution. Select `orchestration` only when more
than one material contribution must be coordinated; do not infer it from the
presence of a subagent, terminal, worker, or coordinator alone. The mode label
does not select fan-out/fan-in. Workflow-pattern qualification, Agent
Architecture and Agent Swarm selection, and pattern-specific coordination stay
with the downstream Components named below.

`loop` always executes against an admitted plan and executable phase document,
but retains the simplest viable single-owner shape unless the evidence requires
more. `orchestration` always executes against an admitted plan and phase and
requires both an Agent Architecture and an Agent Swarm. The concrete Workflow
pattern remains evidence-selected: pipeline, fan-out/fan-in, expert pool,
generator-validator, supervisor, and hierarchical delegation are all eligible
only when their native activation evidence is present and no disqualifier is.

## Native Owners

| Concern                                                                                                                                 | Canonical owner                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| normalized routing facts, request continuity, six-mode eligibility, blockers, and route decision                                        | [Execution Routing](./README.md)                                                                                                                 |
| exact Loop/Orchestration roadmap, phase, readiness, revision, digest, and downstream evidence admission                                 | [Execution Plan Admission](../execution-plan-admission/README.md)                                                                                |
| prompt request and reusable-candidate input envelopes                                                                                   | [Default AI Execution Control schemas](../../compositions/default-ai-execution-control/README.md)                                                |
| output content, purpose, retention, filesystem root, scoped path, and publication eligibility                                           | [Runtime Artifact Governance](../../spec/runtime-artifact-governance.md)                                                                         |
| reusable artifact coverage and explicit capability gaps                                                                                 | [Artifact Reuse Resolution](../artifact-reuse-resolution/README.md)                                                                              |
| rubric-bounded domain questions, material contributions, expert-role/output coverage, existing coverage, and residual hypotheses        | [Work Pattern Context Resolution](../work-pattern-context-resolution/README.md)                                                                  |
| Workflow-pattern qualification and simplest compatible pattern selection                                                                | [Agentic Architecture](../agentic-architecture/README.md)                                                                                        |
| Agent Architecture and Agent Swarm candidate qualification and selection                                                                | [Agent Execution Topology Selection](../agent-execution-topology-selection/README.md)                                                            |
| primary/segment Subject-operation binding and coverage/ambient/Controller exclusion                                                     | [Agent Execution Topology Selection](../agent-execution-topology-selection/README.md)                                                            |
| selected topology, expert-role context, pattern-specific coordination, actual Swarm-operation evidence, and coordination-policy closure | [Agent Architecture Coordination](../agent-architecture-coordination/README.md)                                                                  |
| immutable Workflow graph frontier, holds, and convergence disposition                                                                   | [Workflow Execution Coordination](../workflow-execution-coordination/README.md)                                                                  |
| stage order, port connections, mode activation, injected artifacts, and exposed outputs                                                 | [Default AI Execution Control Composition](../../compositions/default-ai-execution-control/README.md)                                            |
| material-change comparison, compatible successor topology, and bounded work reallocation                                                | [Adaptive Execution Control](../adaptive-execution-control/README.md)                                                                            |
| coverage-gap normalization, explicit-hold route, native-owner resume, and post-settlement RSI signal                                    | [Adaptive Execution Control hold resolution](../adaptive-execution-control/algorithms/hold-resolution-routing/algorithm.json)                    |
| finite Artifact RSI candidate automation and standing-authority source-promotion admission                                              | [Adaptive Execution Control RSI automation admission](../adaptive-execution-control/algorithms/artifact-rsi-automation-admission/algorithm.json) |
| actual reusable-source write, read-back, validation, rollback, and settlement                                                           | exact lifecycle/effect owner and runtime adapter; not routing or the report-only admission algorithm                                             |
| bounded user-owned decision, no-answer hold, semantic acknowledgement, and decision receipt                                             | [Human Decision Loop](../../../agent-loop/work/human-decision/contract.md)                                                                       |
| actual Workflow-pattern lifecycle and output evidence                                                                                   | [Workflow Pattern Execution Loop](../../../agent-loop/work/workflow-pattern-execution/loop.yaml)                                                 |
| delivery, acknowledgement, reconciliation, and final reporting                                                                          | [Session Slice Delivery Loop](../../../agent-loop/work/session-slice-delivery/loop.yaml)                                                         |
| completion and successor selection                                                                                                      | [Successor Activation Contract](../../../agent-loop/work/successor-activation/contract.md)                                                       |
| multi-turn mode containment and transition evidence                                                                                     | [Mode Composition Contract](../../../agent-loop/meta/mode-aware-prompt-assistance/mode-composition/contract.md)                                  |
| active-phase requirement document scope and reassessment obligation                                                                     | [In-Flight Requirement Scope Contract](../../../agent-loop/document/plan-execution-readiness/inflight-requirement-scope/contract.md)             |
| consumer-specific in-flight Projection reuse/recomposition, examples, omissions, conflict and budget                                    | [Context Resolution](../../../agent-loop/execution-preparation/context-resolution/governance.md)                                                 |
| exact primary/segment route-to-reasoning envelope lifecycle                                                                             | [Mode Reasoning Control](../mode-reasoning-control/README.md)                                                                                    |
| observations and cost/outcome joins                                                                                                     | [Operational Observability Contract](../../../agent-loop/observation/execution-supervision/operational-observability/contract.md)                |

Components own cohesive report-only decisions. The Composition owns their
order, mode-conditioned activation, connections, injections, and outputs.
Functional Agent Loops own operation, retry, recovery, convergence, delivery,
acceptance ordering, and settlement. A Skill may guide a bounded procedure but
does not replace any of these semantic owners.

## Resolution Evidence

Retain at least:

- the exact request and routing-policy revisions;
- sanitized request relation, chronology coverage, session boundary, prior
  primary mode, outer obligation, completion disposition, and projection ref;
- normalized facts plus missing and conflicting fact paths;
- output content class, purpose, retention class, target root, scoped relative
  path, and any privacy/filesystem blocker;
- candidate, effective primary, segment, eligible, and rejected modes with blockers;
- activated Component ids and exact input/output artifact refs;
- exact selected plan and executable phase refs/digests, readiness-review
  evidence, plan-admission status, and downstream evidence obligations;
- applied rubric stage and criterion ids, task-domain evidence refs,
  work-pattern requirements, existing-structure coverage, unknowns, conflicts,
  and any task-local hypothesis expiry;
- selected and rejected Workflow-pattern and topology candidates;
- phase-domain questions, source/freshness/conflict evidence, material
  contribution/dependency/output bindings, capability evidence, expert roles,
  validators, aggregation owner, and uncovered gaps;
- for required Swarm operation, acknowledged member identities, attributed
  contribution artifacts, delivery/acknowledgement receipts, validation and
  dissent records, aggregation artifact, resource settlement evidence, and the
  exact operation-receipt digest;
- the exact primary/segment Subject-operation scope binding and explicit
  non-Subject dispositions for coverage, ambient, and Controller topology;
- reassessment triggers, current revision, and failure fingerprint; and
- unresolved ownership, capability, authority, effect, acceptance, or
  settlement decisions.

Component and Composition output is selection evidence only. It is not proof
that a Workflow, Agent, Swarm, Hook, tool, delivery adapter, or runtime effect
was activated. Runtime claims require the native operation records and exact
output, acknowledgement, validation, and settlement evidence.

The one exception in wording is the report-only Swarm-operation decision: it
may report that supplied native runtime evidence is complete and emit a
content-bound operation receipt. It still does not perform the operation,
grant authority, prove user acceptance, or settle any resource by itself.

## Material Change And Stop Conditions

Reassess from the earliest affected Component when requirement scope, active
phase contract, validated context Projection, request relation, chronology
coverage, prior completion evidence, outer obligation, objective, effect,
dependency, contribution shape, capability, lifecycle readiness, risk,
reversibility, validation boundary, work-pattern requirement, current reusable
coverage, material source conflict, or session action
changes. A changed execution surface restarts routing only when it changes
semantic contribution, dependency, capability, lifecycle, or session-control
facts. Preserve the accepted predecessor and emit at most one successor revision
for the changed fingerprint. Do not retry an unchanged blocker.

Stop with `require_context` or `hold` when the required facts, compatible
artifact candidates, plan/phase binding, domain-question coverage, capability-
evidenced expert ownership, validation, aggregation, actual required Swarm
operation, lifecycle, settlement, or recovery boundary cannot be resolved. Do
not expand the architecture merely to avoid a stop. A rubric total, worker
count, schema pass, or architecture selection cannot compensate for a failed
non-compensatory condition.

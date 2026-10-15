# Adaptive Execution Control

## Responsibility

Compare immutable prior and current evidence, classify material changes,
request reassessment at the earliest affected component, and resolve a
successor-topology plus bounded work-reallocation candidate without mutating
the accepted predecessor. For a propagated work change, first understand the
changed work against the current work-item state, derive evidence-bound
dispositions and affected Components, and only then derive any required
structure view and portable runtime operation.
After settled outcomes, it may also admit finite Artifact RSI candidate work
and, under exact standing authority, emit one provider-neutral source-
promotion operation candidate. It still does not perform the source effect.

## Owned Capability

- `component.json`: evidence and reassessment ports;
- `compliance/requirements.json`: successor-only and no-equivalent-retry rules;
- `research/material-change-reassessment.research.json`: change-governance
  evidence mapped to implementation and cases;
- `research/topology-transition-and-work-reallocation.research.json`:
  transition, matching, and ownership-safety evidence;
- `research/item-scoped-structure-intervention.research.json`: bounded
  Controller intervention, role acknowledgement, and failure-scope evidence;
- `research/work-change-propagation-resolution.research.json`: concern-view,
  change-scenario, provenance, semantic handoff, and propagation evidence;
- `research/propagation-continuation-resolution.research.json`: continuation
  identity, replay safety, retry budget, and fast-failure evidence;
- `research/hold-resolution-routing.research.json`: coverage-gap ownership,
  HITL eligibility, native-owner resume, and post-settlement RSI evidence;
- `research/artifact-rsi-automation-admission.research.json`: bounded
  candidate automation, lifecycle promotion, source-effect reconciliation,
  and promoted-outcome feedback evidence;
- `algorithms/material-change-reassessment/`: pure Python comparator and local
  verification surface;
- `algorithms/execution-shape-transition/`: six-mode plus no-topology,
  Architecture-only, and Architecture-plus-Swarm successor-shape resolution;
- `algorithms/topology-transition-and-work-reallocation/`: deterministic
  compatibility validation and maximum-coverage work matching after a complete
  Architecture-plus-Swarm successor shape is ready.
- `algorithms/item-scoped-structure-intervention/`: deterministic separation of
  finite provider retry from run-private context, routing, Artifact, Workflow,
  Architecture, Swarm, coordination, reward, and settlement amendments.
- `algorithms/work-change-propagation-resolution/`: deterministic comparison of
  propagated work with current work state across objective, outcome,
  requirement, concern, Bounded Context, responsibility, dependency, contract,
  capability, effect, acceptance, structure, lifecycle-state, and evidence;
  it derives per-work-item dispositions, the affected Component closure, a
  conditional current-structure view, and one provider-neutral next operation.
- `algorithms/propagation-continuation-resolution/`: deterministic receiver-
  alignment, algorithm/input-closure, bounded retry, refresh, fallback,
  effect-reconciliation, fast-failure, and receipt-reentry resolution.
- `algorithms/hold-resolution-routing/`: deterministic separation of local
  discovery, external evidence, bounded Human Decision, task-local support,
  native-owner reassessment, and post-settlement Artifact RSI observation.
- `algorithms/artifact-rsi-automation-admission/`: deterministic admission of
  finite candidate generation and validation plus conditionally automatic
  source-promotion invocation through a separate effect owner.

## Coverage Gap, Hold, HITL, And RSI

These terms are related but are not aliases:

- a **coverage gap** is evidence that a required fact, responsibility,
  capability, owner, candidate, or accepted-outcome join is absent or
  conflicting;
- a **hold** is the exact source decision's control state for one revision and
  fingerprint;
- **HITL** is eligible only when the unresolved information is user-owned and
  cannot be recovered from local, runtime, external, safety, or authority
  owners;
- **RSI** is a later Artifact evaluation boundary after the originating work
  has settled and an accepted-outcome disposition is explicitly joined.

The hold-resolution request therefore carries the source decision digest, gap
fingerprint, owner and discoverability, material impact, prior question
fingerprint, optional Human Decision receipt, earliest affected Component,
settlement/outcome state, and privacy declaration. The Rubric evaluates these
in mandatory stages. A lower human burden or attractive reusable candidate
cannot compensate for a missing owner, unsafe effect, stale receipt, or absent
settlement join.

For an eligible Human Decision, the output is only a request candidate for the
`loop_architecture_hold_resolution` consumer. It includes source-access,
limitation, and verification references so the person can understand the
decision boundary. Raw question and answer bodies remain runtime-private. A
resolved receipt still leaves the hold in place and directs fresh assessment
to `resumeComponentId`; only that native owner may emit a successor decision.

When the same gap is observed after settlement, the output may carry a
sanitized RSI observation. `create` requires representative recurrence; every
observation sets `automaticPromotion` to false. A one-off successful workaround
remains task-local.

## Automatic RSI And Source Promotion

The hold resolver deliberately emits every RSI observation with
`automaticPromotion: false`. That field means the observation itself cannot
write or promote anything. A separate `artifact-rsi-automation-admission`
request selects one of three explicit modes:

- `observe_only` records no automation action;
- `candidate_and_validation` may generate an immutable sandbox candidate,
  run deterministic and independent validation, and request a distinct
  decision, owner acceptance, and lifecycle transition, but stops before a
  source write;
- `promotion_under_standing_authority` may additionally mark one exact
  provider-neutral source-promotion operation as automatically invocable.

The third mode is not a shortcut around ownership. It requires a finite cycle
budget, allowed operation and target roots, six distinct author/validator/
decision/acceptance/effect roles, exact baseline and candidate digests,
consumer closure, migration and rollback plans, a recommendation, owner
acceptance, a separate lifecycle transition, current standing authorization
covering every target, worktree settlement, exact source pre-read, and an
effect capability. Missing or stale evidence remains held.

The action candidate carries the authorization, acceptance, transition,
pre-read, validation, and settlement references that an effect owner must
consume. Application is not completion: exact candidate read-back,
post-effect validation, and settlement are required before a promoted outcome
can seed another RSI cycle. An unknown or partial effect is reconciled without
automatic replay, and an unchanged fingerprint or exhausted cycle budget
stops the loop.

## Work Change Propagation

The propagation input contains two different facts that must not be collapsed:

1. `propagatedWork` describes what changed and why at the successor revision;
2. `currentWorkState.items` describes the work actually planned, active, held,
   settled, failed, or superseded in the receiving environment.

Exact reference overlap and explicit relations (`depends_on`, `blocks`,
`invalidates`, `supersedes`, `conflicts`, `unknown`, or `unaffected`) produce a
decision for every current work item. The available dispositions are
`continue`, `rebind_context`, `replan`, `require_admission`, `revalidate`,
`supersede`, and `hold`. A Component closure is then derived from the earliest
prior resume owner or newly affected work owner. This makes the Component view
an output of work understanding, not a caller-supplied relocation table.

Structure is a conditional concern view. It is resolved only when an affected
work relation includes structure or the receiving environment reports a
structure revision change. The structure receipt binds exact current structure
refs of affected work items; unrelated work is not rebound merely because the
environment changed.

The final `runtime-operation-request/v1` is transport-neutral. A runtime adapter
may use an in-process call, Workflow engine, queue, mailbox, or another
mechanism, but transport evidence cannot satisfy owner acceptance, application,
verification, or accepted-outcome join. The rubric selected by the decision is
stage-specific and non-compensatory, so a later average score cannot hide a
missing current-work fact or unresolved semantic relation.

Before that operation is invoked, propagation continuation consumes the exact
receiver-understanding alignment decision. It then checks that a candidate
algorithm supports the operation, has complete required inputs, and carries
validation evidence. Availability or a matching name is insufficient.

If an attempt fails, retry is one possible disposition rather than the default.
It requires a declared retryable failure, replay-safe semantics, remaining
attempt and retry budgets, a bounded unchanged-failure fingerprint, a backoff
policy, and one retry-layer owner. Semantic/contract/authorization failures
fail fast. Unknown, non-repeatable, or partially applied effects go to effect
reconciliation before any replay. A successful invocation re-enters the
work-change propagation receipt chain; it does not imply verification,
accepted outcome, or settlement.

`component.json` exposes the execution-shape request and the subsequent
topology-transition/work-reallocation request as different input ports. A
runtime owner may therefore retain an Architecture-only successor without
inventing Swarm work, or pass a qualified Architecture-plus-Swarm successor
and its pending or explicitly releasable work through the reallocation port.
Quality-obligation refs travel with the work item; this Component never edits
their meaning or treats a Controller message as an obligation.

A ready topology-bearing successor is not established by `qualified: true`
alone. The request binds the same request revision to exact Architecture and,
when selected, Swarm descriptor digests, qualification-receipt digests, and at
least one operation-capability evidence digest. Missing, malformed, or stale
evidence holds or rejects the transition before any matching is computed.

An observed item gap may be handled before a full successor topology is
needed. The item-scoped intervention port reduces an unproven lane or
population failure to the exact claim, admits only a changed and independently
validated run-private candidate, and waits for every affected Subject role to
acknowledge it. Its `resume` result preserves the current claim identity and
queue revision; it neither rewrites the admitted baseline nor promotes the
candidate into reusable source. Provider-transient failures use a separate,
finite retry action so runtime recovery is not mistaken for an architecture
improvement.

## Does Not Own

Transition execution, assignment release or dispatch, prior-revision mutation,
automatic retry execution, authority, acceptance, provider observation, or
runtime state storage. It does not issue standing authorization or directly
write, promote, publish, integrate, or roll back reusable source. This
Component also does not send messages, wake a
worker, create a coordination topology, or interpret transport delivery as
work acceptance. The runtime owner must execute a reported retry or
run-private amendment, settle or explicitly retain the predecessor, activate
an accepted successor, and verify resulting work.

# Active Work Change Impact Contract

## Purpose

This contract governs a new requirement that arrives while repository work is
already active. It connects current-work discovery, semantic impact analysis,
owner consultation, optional multi-contribution synthesis, human approval,
plan revision, work rebinding and renewed readiness without treating filesystem
access, worker completion or transport delivery as authority.

It complements the Shared Worktree Coordination Contract, Runtime Work Session
Governance and Plan Readiness Review. It does not replace their ownership,
isolation, lifecycle, validation or safety gates.

## Operating Invariants

1. Capture one immutable baseline before asking agents for impact.
2. Discover tracked and untracked active sessions; missing orchestration
   provenance is evidence, not permission to ignore a writer.
3. Resolve propagated work against every current work item through the
   Loop Architecture Work Change Propagation algorithm before choosing a
   direct, structured, or HITL operation path.
4. Each affected current owner accepts one bounded propagation identity and
   successor revision only after the receiver-produced interpretation aligns
   on statement meaning, Bounded Context, excluded meanings, and next action.
   Multiple independent contributions require one selected
   synthesis owner; a direct one-owner change does not manufacture a
   coordination topology.
5. A material plan delta requires a fresh human decision bound to the fan-in
   packet digest.
6. Approval changes user intent only inside its declared scope. It does not
   grant source, commit, integration, security, migration, destructive or
   production authority.
7. Existing commits and dirty work are preserved. Replanning fences,
   supersedes, revalidates or transfers them through explicit lifecycle facts;
   it does not rewrite their history.

## Evidence Model

```ts
type ActiveWorkImpactDecision =
  | 'allow_successor'
  | 'allow_approved_replan'
  | 'hold_current_plan'
  | 'require_impact_acknowledgement'
  | 'require_ownership_resolution'
  | 'require_hitl_replan'
  | 'require_revalidation'
  | 'block_safety';

type AssignmentTracking = 'tracked' | 'untracked';
type AssignmentAccess = 'read_only' | 'writer';

interface ActiveWorkChangeReview {
  readonly changeRequest: {
    readonly id: string;
    readonly digest: string;
    readonly summary: string;
  };
  readonly baseline: {
    readonly repositoryId: string;
    readonly integrationTargetRef: string;
    readonly expectedTargetHead: string;
    readonly observedTargetHead: string;
    readonly dirtyStateDigest: string;
    readonly assignmentSetDigest: string;
    readonly governingContractDigest: string;
  };
  readonly planDelta: {
    readonly affectedAssignmentIds: readonly string[];
    readonly scopeChanged: boolean;
    readonly ownerChanged: boolean;
    readonly dependencyChanged: boolean;
    readonly acceptanceChanged: boolean;
    readonly contractChanged: boolean;
    readonly contributionValidityChanged: boolean;
  };
  readonly activeAssignments: readonly ActiveAssignmentImpactTarget[];
  readonly impactReports: readonly AssignmentImpactReport[];
  readonly safety: {
    readonly blockingReasonCodes: readonly string[];
  };
}
```

The canonical impact packet digest is the SHA-256 digest of the normalized
`review` object. The assignment-set digest is separately derived from every
active-assignment field after sorting assignments by `id` and sorting each
assignment's `writePaths` and `conflictDomains`; list order alone is not a
change, while an owner claim, path, domain or lifecycle-field change is. The
checker compares that derived digest with the captured baseline before trusting
owner acknowledgements. A human decision references the packet digest, request
digest, target HEAD, assignment-set digest and governing-contract digest.

## Impact Classes

| Class                 | Meaning                                                  | Default route                             |
| --------------------- | -------------------------------------------------------- | ----------------------------------------- |
| `informational`       | read-only context; active contract unchanged             | continue                                  |
| `successor_only`      | independent work after current slice                     | append successor                          |
| `schedule_impact`     | dependency or ordering changes                           | coordinator synthesis; HITL when material |
| `ownership_impact`    | owner or exclusive claim changes                         | HITL and ownership transfer               |
| `contract_impact`     | acceptance, schema, public or governing contract changes | HITL and guarded readiness                |
| `contribution_impact` | existing contribution validity changes                   | fence and revalidate/rework               |
| `safety_impact`       | non-overridable safety invariant is present              | block                                     |

## Materiality

A delta is material when it changes any of:

- active-slice scope or non-scope;
- owner, integration owner or exclusive-write claim;
- dependency, predecessor or declared successor;
- acceptance criteria or validation contract;
- governing schema, API, authority or other shared contract;
- the validity or disposition of an existing contribution.

An independent successor with no changed active assignment may use minimal
phase entry. A coordinator recommendation, model output, metric or checker
result never supplies the human decision.

## Current-Owner Consultation

The selected runtime path presents the same digest-bound evidence capsule to
each affected owner. Each response records:

- assignment and owner refs;
- request and assignment-set digests;
- path, semantic-domain, dependency, contract and validation overlaps;
- safe checkpoint or pause condition;
- preserved output or contribution refs;
- invalidated evidence refs;
- recommended disposition;
- acknowledgement ref and observation time.

An owner reports impact for its own work target. It cannot approve the global
replan, change another target, transfer a claim, or mutate the Task DAG. A
mailbox receipt or delivery observation does not constitute this acceptance.

## HITL Decision

Allowed decisions are:

- `approve_as_successor`;
- `approve_pause_and_replan`;
- `approve_owner_transfer`;
- `defer`;
- `reject`.

The decision is fresh only when all reviewed digests and the observed target
still match. `defer` and `reject` preserve the current plan and return
`hold_current_plan`. `approve_as_successor` authorizes only an independent
successor with no material active-slice delta; it cannot approve changed active
scope, ownership, dependencies, acceptance, contracts or contribution
validity. `approve_pause_and_replan` and `approve_owner_transfer` remain the
explicit material-replan choices. Approval does not override a non-empty safety
blocker set.

## Plan And Assignment Effects

After approval, and only within the approved delta:

1. request safe checkpoints from affected writers;
2. fence dependent successor dispatches;
3. preserve commits and dirty-resource digests;
4. apply Worktree Settlement to choose scoped current-checkout writing,
   shared-effect serialization, an isolated child, recovery, or preserved
   abandonment for each affected lane;
5. release or transfer claims through the existing handoff protocol;
6. increment plan generation and retain the previous plan digest;
7. record invalidated validation and readiness refs;
8. run minimal or guarded readiness as selected by materiality;
9. rebind Task dependencies and assignments;
10. resume isolated execution from the accepted baseline.

Before steps 9 and 10, operate the accepted objective and plan revision through
the Work Objective Change Contract. Owner acceptance is not application;
application is not verification; verification is not accepted-outcome join.
Receiver projection is not alignment, and message delivery is neither.
Dependent continuation remains fenced until every required target has a current
receipt chain and the selected lifecycle disposition is proven.

Requirement-driven pause or supersession is not a worker failure. Contract
drift does not consume the correction retry budget.

## Untracked Sessions

An active writer without a resolvable Task/Dispatch, owner or write scope is
`untracked`. It is not retroactively described as orchestrated. Until its owner
and claims are resolved, a proposed overlapping writer receives
`require_ownership_resolution`.

## Report-Only Boundary

The first checker implementation may validate evidence and return one decision.
It must not:

- send or acknowledge orchestration messages;
- pause, stop, release or replace a worker;
- create, update or resolve a Task or decision gate;
- edit a plan or transfer ownership;
- mutate Git, worktrees, files or external systems.

Promotion requires stable fixtures, successful real report-only runs, no known
ownership false negative, rollback guidance and explicit governance approval.

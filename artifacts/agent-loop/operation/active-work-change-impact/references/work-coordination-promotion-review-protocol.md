# Work Coordination Promotion Review Protocol

## Candidate Binding

Freeze one candidate commit, tree, graph contract digest, adapter report digest,
algorithm revision and promotion packet digest. Reviews and governance decisions
for another candidate are stale and cannot be copied forward.

An uncommitted working tree may run implementation-owner tests, but it cannot
satisfy independent review or governance acceptance.

## Shadow Label Review

Use sanitized historical or reviewed synthetic cases. Each label must be
`reviewed` or explicitly `unknown`. Record predicted and observed conflict pairs
with canonical endpoint order and predicted/observed completion.

The checker derives:

- conflict false negatives: observed pair absent from predicted pairs;
- false completion: predicted complete while observed incomplete;
- conservative false positives: predicted pair absent from observations;
- unknown label count.

Any false negative or false completion requires candidate revision. Unknown
labels require more evidence. Never rewrite an observed label merely to match the
implementation.

## Independent Review Lenses

### Safety

Review fail-closed collection, unknowns, overflow, authority, privacy, retry,
false completion, contribution preservation, recovery and operator misuse.

### Architecture

Review domain responsibility, anti-corruption/adapter boundaries, edge semantics,
compatibility, determinism, completeness claims, maintainability, performance
limits and observability.

Reviewers must be distinct from the implementation owner and from each other.
Each review binds the exact commit/tree, lists finding ids and returns
`accepted`, `accepted_with_limitations`, `revise`, `rejected` or `pending`.

Before consuming that decision, validate a separate reviewer-eligibility record
through the Assurance And Control Transition Contract. It binds a distinct
eligibility issuer, current authority source, competence, authorship/mutation,
organization/authority/interest relations and model/prompt/source/harness/data
correlations. The v1 `relationship: independent` field is replay metadata and
cannot establish corrected eligibility.

## Governance Decision

After both lenses accept, present one bounded packet containing:

- requested control strength and prohibited effects;
- exact candidate and all contract/schema/algorithm/adapter revisions;
- snapshot completeness and overflow evidence;
- shadow counts and labeled population;
- recovery drill coverage;
- independent review decisions and limitations;
- rollback triggers, expiry/review triggers and next owner.

The governance owner records an explicit decision and permitted profile
envelope. Enforcement, evidence exposure and failure behavior remain separate.
`pending`, silence, test success, merge, terminal state or generic approval is not
acceptance. The checker validates the decision but cannot activate it.

## Legacy Control-Strength Guidance

The table below explains v1 history only. It mixes enforcement and exposure and
must not be used for a new promotion decision.

| Strength             | Permitted use                                 | Still forbidden without another effect contract                              |
| -------------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| `report_only`        | offline/synthetic reports                     | operator or runtime action                                                   |
| `shadow_observation` | live read-only comparison and metrics         | decision influence or mutation                                               |
| `operator_advisory`  | explain recommendation to an operator         | automatic gate or mutation                                                   |
| `cooperative_gate`   | named precondition in a cooperative workflow  | destructive or provider effect outside owner contract                        |
| `hard_gate`          | enforced admission only within accepted scope | assignment, Git, plan, acceptance or effect authority not explicitly granted |

Prefer the weakest strength that produces the requested engineering value.

New decisions use:

- enforcement: `report_only`, `warning`, `strict_local_gate`,
  `hard_workflow_gate`;
- exposure: `synthetic`, `historical_replay`, `shadow`, `canary`, `full`;
- failure behavior: `fail_open`, `defer_to_human`, `fail_closed`.

Governance accepts an envelope. Activation separately records desired,
installed and observed profiles plus rollback evidence. Acceptance never implies
operational convergence.

## Review Output

Return exact candidate refs, shadow hard failures, recovery coverage, review
independence/binding findings, governance decision, requested/accepted strength,
limitations, report digest, `authorityEffect: none` and
`acceptedAsEvidence: false`.

## Stop Conditions

Stop on candidate drift, unknown labels, recovery gaps, false negatives, false
completion, privacy leakage, reviewer non-independence, lower-than-requested
acceptance, expired evidence or any attempt to treat the report as activation.

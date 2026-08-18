# Review Operation Protocol

## Execution And Review Mode Selection

Resolve the canonical six-mode execution mode before selecting a review mode.
The review mode below describes validation topology only and grants no execution
or effect authority. Every common pattern must be compatible with the selected
execution mode in the routing policy catalog.

Use this decision order:

1. `deterministic_gate` when closed checks fully decide the criterion.
2. `single_independent_reviewer` when one bounded semantic rubric remains.
3. `multi_lens_review` when at least two concerns need distinct evidence and
   outputs.
4. `evaluator_optimizer` when feedback can measurably improve a new revision
   under clear criteria and bounded attempts.
5. `qualified_assurance_chain` when a protected authority or control decision
   requires competence, eligibility, safety/architecture review, governance,
   and activation separation.

Use `panel_quorum` only from an explicit owner policy defining quorum, veto,
abstention, dissent, correlation, tie, and human-decision behavior. Do not add
reviewers only to increase confidence by count.

Represent a panel as `fan_out_fan_in` with quorum aggregation. Use
`expert_pool` only when one reviewer is selected from multiple capability
candidates before review; bind the selection evidence and do not count
unselected candidates as reviewers. `supervisor` and
`hierarchical_delegation` are execution wrappers, not review verdict patterns.

## Entry Packet

Freeze:

- objective and phase revision;
- candidate owner, ref, commit/tree or content digest;
- exact candidate, policy, evidence-bundle, rubric-set and governing-contract
  digests;
- risk and impact signals;
- deterministic baseline coverage;
- profile or dynamic-blueprint candidates;
- runtime capability and worktree preflight;
- prompt, independence, per-reviewer correlation evidence, shared correlation
  matrix, queue/concurrency, fan-in timeout, context-request, cost, privacy and
  settlement boundaries;
- worker-backed execution-surface capability probe or explicit local-only
  execution declaration.

Any changed field invalidates activation.

## Assignment Packet

Each assignment records one lens, runtime identity, Task/Dispatch or equivalent
provenance, profile source chain, authority intersection, read-only claim,
prompt contract, Knowledge Projection, evidence allowlist, rubric, output,
independence, material correlations, expiry, invalidation, stop, and settlement
owner.

Output artifact refs are unique per assignment. Output contract types may
repeat when several panel members emit the same vote schema.

A reusable profile is configuration. It is not the assignment or proof that
the runtime performed the review.

## Finding Packet

One immutable lens output records:

- architecture, candidate, policy, evidence and rubric digests;
- assignment and output-contract refs;
- coverage and unavailable evidence;
- findings by stable id, severity, criterion, evidence and disposition request;
- for every actionable finding, bounded reproduction, observed and expected
  results, causal evidence, root-cause confidence and unknowns;
- affected scope, multiple feasible solution options and tradeoffs, one
  recommendation, acceptance tests, residual risks, and solution owner;
- recommendation, abstention, limitations and invalidation triggers;
- validation refs and completion receipt;
- no raw prompt, transcript, credential, provider handle, or private reasoning.

Use `review-investigation-resolution/v1` when the output requests rework,
clarification, risk acceptance, or an explicit no-change decision. The packet
must bind the exact candidate identity and preserve review-content completion
separately from worker lifecycle and resource settlement.

The correction fingerprint equals the subject fingerprint. Every actionable
finding has at least two options. Candidate/correction form one writer group;
writer, reviewer, solution-decision, revalidation, acceptance, and integration
groups remain pairwise distinct. A justified-retention disposition names its
owner, reason, wake condition, and evidence. Status and next action must match
the complete v1 state/action matrix.

The reviewer may investigate, reproduce, compare primary evidence, explain a
probable cause, and recommend an option. It may not select the option on behalf
of the owner, mutate the candidate, claim worker completion without its
receipt, approve the result, advance the phase, integrate, or settle resources.

## Fan-In Gate

Fan-in records all required input ids and received digests, missing or stale
inputs, aggregation rule, conflict policy, abstention, dissent, limitations,
stable finding deduplication, and synthesis owner. Similar findings may share a
classification; their source identities and differing evidence remain intact.

`all_inputs_required` cannot complete from a majority. `quorum` cannot hide a
veto, abstention, correlation limitation, or dissent. Synthesis emits a
recommendation only.

Quorum records eligible reviewer count, minimum participation, approval
threshold, veto lenses, abstention denominator policy, missing-input behavior,
tie behavior and the human decision owner. Missing or inconsistent policy
stops activation.

## Correction Gate

The solution-decision owner chooses, rejects, defers, or escalates a proposed
option. The candidate owner alone publishes any revised candidate. A revision
gets a new immutable candidate identity and a distinct independent revalidator
reruns every invalidated lens and declared acceptance test. Preserve the prior
review, alternatives, decision, and finding disposition. Stop when:

- two correction rounds complete;
- the rejected occurrence count, including the current packet, reaches the
  declared same-fingerprint limit;
- criteria or owner authority change;
- a material blocker digest does not change;
- human or governance policy requires escalation.

## Observation And Settlement

Record selection, activation, completion, validation, acceptance and
convergence separately. Emit common metrics only with their required
dimensions and source refs. Require the canonical
`taskAcceptance -> acceptanceContribution -> contributionDelivery ->
deliverySettlement` chain; collapsed join aliases are not evidence. Keep local
calibration mapped to accepted labels and state unknown denominators as unknown.
Justified retention remains non-terminal and requires separate disposition
evidence, owner, reason, wake condition, and later settlement reconciliation.

Convergence requires exact candidate acceptance state, integration disposition,
external-outcome reconciliation, immutable artifact materialization,
assignment/claim/terminal release or justified retention, worktree settlement,
and consistent lifecycle projections.

## Recovery

On interruption, preserve the architecture record, candidate, received finding
packets, pending inputs, retry fingerprint, external-effect state and resource
inventory. Resume only after freshness, ownership, capability, correlation and
settlement preflight. Do not infer completion from terminal absence or worker
status.

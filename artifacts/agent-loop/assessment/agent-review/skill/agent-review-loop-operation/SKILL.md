---
name: agent-review-loop-operation
description: Use when a loop or plan needs a reusable agent-backed review architecture selected, executed read-only, aggregated without acceptance, observed, invalidated, and settled.
---

# Agent Review Loop Operation

Select and operate one bounded report-only review architecture.

## Required Inputs

- exact candidate owner, phase, candidate, policy, evidence bundle, rubric,
  and governing-contract revisions or digests;
- risk and impact signals plus deterministic criterion coverage;
- available reusable reviewer profiles and any validated dynamic coverage gap;
- reviewer competence, authority, independence and material-correlation
  evidence required by the selected risk boundary;
- prompt-engineering contract for every model-backed review consumer;
- review queue, context, cost, correction, fan-in, acceptance, integration,
  invalidation, privacy and settlement policies;
- exact candidate, policy, evidence-bundle and rubric-set digests;
- execution surface, capability probe when worker-backed, queue/concurrency,
  fan-in timeout, bounded context requests and partial-completion policy.

Stop when subject identity, reviewer ownership, protected authority, or runtime
settlement cannot be resolved.

## Workflow

1. Run deterministic checks and record the simplest viable baseline.
2. Select the smallest architecture mode whose signals are evidenced.
3. Build, digest and validate one `agent-review-architecture/v1` record.
4. Resolve registered profiles first. Use a validated dynamic reviewer only for
   a proven output or responsibility coverage gap.
5. Materialize exact read-only reviewer assignments under the runtime memory
   owner. Bind candidate, rubric, evidence, prompt contract, independence,
   correlation, output, expiry and settlement.
6. Execute each reviewer against the same immutable candidate identity and its
   bounded lens evidence. For an actionable finding, require reproducible
   evidence, causal analysis with explicit unknowns, affected scope, solution
   alternatives, one recommendation, acceptance tests, and residual risks in a
   `review-investigation-resolution/v1` packet.
7. Aggregate only after all required packets or explicit quorum/veto evidence
   arrives. Express a panel as `fan_out_fan_in`; use `expert_pool` only for an
   evidenced one-specialist selection. Preserve missing inputs, dissent,
   abstention and limitations.
8. Route the packet to the solution-decision owner. Return a selected
   correction to the exact candidate owner, require a new immutable revision,
   and assign a distinct independent revalidator. Stop on the bounded round or
   repeated-fingerprint limit.
9. Hand the independently revalidated recommendation to separate acceptance
   and integration owners.
10. Record workflow-pattern and operational observations, calibration refs,
    join quality, cost, invalidation and per-resource settlement.

## Fail Closed

- Do not treat a profile, model, prompt, tool, worker completion, reviewer
  count, agreement, or checker pass as authority or correctness.
- Do not let a reviewer mutate, stage, commit, integrate, or accept the
  candidate it reviews.
- Do not dispatch correction from a finding that lacks reproducible evidence,
  causal evidence or explicit unknowns, at least two solution alternatives, one owner-bound
  recommendation, acceptance tests, and residual risks.
- Do not let the finding reviewer select or apply its own recommendation, and
  do not let the candidate writer independently revalidate that correction.
- Do not accept a correction fingerprint that differs from the exact subject,
  alias writer/decision/revalidation/acceptance/integration owner groups, use a
  contradictory status/action pair, or claim justified retention without an
  owner, reason, wake condition, and separate evidence.
- Do not use multiple reviewers without distinct lenses, evidence, outputs, or
  an explicit quorum policy.
- Do not represent a voting panel as `expert_pool`; its common meaning selects
  one specialist while a panel executes multiple review lanes.
- Do not claim multi-reviewer independence without per-reviewer correlation
  evidence and one shared correlation matrix.
- Do not run evaluator correction without clear criteria, a new candidate
  revision, a candidate-owner return edge, and at most two rounds.
- Do not claim independence from different ids or model names. Bind assignment,
  relationship, and material-correlation evidence.
- Do not use qualified assurance without competence, eligibility, distinct
  safety/architecture review, governance, and activation boundaries.
- Do not discard dissent, limitations, unavailable evidence, partial joins, or
  rejected findings during synthesis.
- Do not store raw prompts, transcripts, private reasoning, credentials,
  provider handles, or high-cardinality identities in tracked artifacts or
  metrics.
- Do not mark review convergence while acceptance, integration, external
  outcome, lifecycle projection, or settlement is unknown.

## Output

Return the architecture record and digest, subject binding, selected and
rejected patterns, resolved reviewer assignments, immutable lens outputs,
validated investigation-and-resolution packets, lossless synthesis,
solution-owner decision, correction fingerprint, distinct revalidation,
separate acceptance/integration refs, workflow-pattern observation, common
metric and calibration refs, invalidation state, settlement, and residual risk.

Read [Review Operation Protocol](references/review-operation-protocol.md) for
mode selection, phase gates, evidence fields, and recovery decisions.

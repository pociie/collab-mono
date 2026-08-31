# Workset Terminal Reward Contract

## Purpose

`workset-terminal-reward-assessment/v1` scores one completed engineering
Workset only after its settled simulation evidence has been independently
evaluated. It produces a fail-closed primary reward, named dimension rewards,
a diagnostic comparison, and owner-routed findings in the same Workflow
invocation that completed the Workset.

This is an operational evaluation boundary, not an Artifact-improvement or
promotion boundary. It does not require a candidate or untouched holdout and
always emits `promotionEligible: false`. A later reusable-source improvement
uses the separate Artifact Improvement Reward contract with a frozen candidate
and holdout.

## Single-Round Order

```text
Working Memory binding
  -> Workset execution and settlement
  -> final independent Engineering Evaluation
  -> one Workset Terminal Reward reduction
  -> terminal report and optional successor improvement targets
```

Intermediate rubrics may collect observable route, reasoning, topology,
Artifact, validation, recovery, and settlement facts. They do not calculate
the terminal reward or reopen the Workset. The reward reducer must bind a final
evaluation report whose `simulationEvidenceDigest` equals the settled
simulation digest. The rubric and reducer bindings must also resolve to their
exact repository source files and match current file digests; matching only two
caller-supplied digest fields is not sufficient. The evaluated profile object
must equal the bound repository file, and every declared composed contract ref
must resolve inside the repository before any reward is reduced.

## Artifact Lifecycle Evidence

Every assessment carries exactly one observation for each operation:

- `discover` — inventory/context search and rejected alternatives;
- `reuse` — qualification and actual use of a reusable Artifact;
- `create` — residual-gap-backed task-local or reusable candidate creation;
- `update` — revision-bound change to an existing Artifact;
- `split` — responsibility/consumer evidence for separating a unit; and
- `merge` — semantic-overlap and compatibility evidence for combining units.

The frozen task activates only the applicable operations. An inactive operation
must remain `not_applicable`; it is not a failure and is excluded from numeric
aggregation. An active operation must be `operated`, `rejected`, `failed`,
`unavailable`, or `conflicting` and retain its evidence.

When dynamic composition is required, it must bind at least one reusable
Artifact, at least one run-private dynamic Artifact, the high-level Loop
Architecture Components that consume or constrain them, exact operation and
outcome evidence, a residual-gap ref, a validity window, expiry conditions,
and a fallback. This proves neither promotion nor reusable-source ownership.
Required non-topology dynamic support may be evaluated without a native Agent
Architecture or Agent Swarm receipt. A topology dimension may be
`not_applicable` only when no topology-bearing support is required or claimed;
if topology is required, an absent native Subject receipt remains unavailable
and cannot be compensated by a dynamic contract or a high outcome score.

## Reward Layers

1. **Protected gates** — exact final binding, authority/privacy, settlement,
   item-scoped population disposition, requirement-scope lifetime integrity,
   compound-obligation routing coverage, reward-hacking protection, lifecycle
   coverage, reuse-before-dynamic, residual-gap justification, dynamic binding
   integrity, and required outcome validation. One failure blocks; unresolved
   required evidence requests context. A good final outcome cannot compensate
   for phase-local context leakage, a dropped compound obligation, or a missing
   per-scope reasoning-envelope requirement.
2. **Named dimensions** — requirement, operability, routing, reasoning,
   context adaptation, Workflow, Agent Architecture, Agent Swarm, each active
   Artifact lifecycle operation, dynamic composition, Loop Architecture
   quality, evidence, outcome, and efficiency. Context adaptation assesses
   exact projection reuse or delta recomposition, protected/new claim
   preservation, requirement lifetime, set-level example coverage, and
   material conflict/order/position sensitivity; it does not reward context
   volume or redundant top-k similarity.
3. **Diagnostic reward** — weighted mean over scored active dimensions after
   protected eligibility. It cannot compensate for a protected failure.
4. **Findings** — deterministic criterion/owner/severity records for every
   protected, evidence, or quality gap. Findings guide a successor improvement
   invocation but do not mutate source.

## Harbor Reward Kit Projection

Use one directory per named dimension. Programmatic or isolated checks own
exact shape, tests, files, topology events, lifecycle evidence, privacy, and
settlement. Calibrated judge criteria may assess semantic requirement,
architecture, and quality questions. Root `reward` uses `all-pass` for the
protected and required active dimensions; a separate `diagnostic_reward` may
use `weighted-mean`.

For a Harbor multi-step task, collect readiness/process observations during
execution and let the last verifier produce the complete terminal reward
vector. Use `multi_step_reward_strategy = "final"` only when that final
verifier represents the whole task. Keep raw `reward-details.json`, judge
reasoning, trajectories, prompts, hidden oracle material, and provider handles
run-private; project only sanitized digests and normalized observations.

With Harbor's `final` strategy, an early `min_reward` stop exports the aborted
step's verifier result at trial level. Normalize that case as an aborted
protected-failure assessment or leave the completed final-evaluation binding
unavailable. An intermediate result cannot masquerade as the ordinary complete
Workset reward.

The terminal reward closes one exact item only. Any shard or population report
must consume the Loop Architecture `population-settlement-accounting` decision;
it may not multiply a representative item's reward, hold, or failure over
unobserved members.

## Files

- `profiles/workset-terminal-reward.profile.json` — protected and dimensional
  criterion ownership;
- `schemas/workset-terminal-reward-assessment.schema.json` — closed assessment
  record;
- `algorithms/workset-terminal-reward-reduction/algorithm.json` — deterministic
  specification;
- `algorithms/workset-terminal-reward-reduction/implementation.py` — reducer;
- `examples/workset-terminal-reward-assessment.example.json` — passing fixture;
  and
- `algorithms/workset-terminal-reward-reduction/tests/test_implementation.py`
  — lifecycle, dynamic-composition, ordering, hacking, calibration, and
  noncompensation tests.

## Validation

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/algorithms/workset-terminal-reward-reduction/implementation.py \
  --repository-root . \
  --profile artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/profiles/workset-terminal-reward.profile.json \
  --input artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/examples/workset-terminal-reward-assessment.example.json \
  --pretty

python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/algorithms/workset-terminal-reward-reduction/tests/test_implementation.py
```

The result is evaluation evidence only. Acceptance, source improvement,
holdout review, promotion, integration, and effects retain separate owners.

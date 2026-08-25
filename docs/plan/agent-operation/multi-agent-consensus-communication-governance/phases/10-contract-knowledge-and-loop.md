# Phase 10: Coordination Contract, Knowledge, And Reusable Loop

- Phase ID: `phase-10-coordination-contract-knowledge-and-loop`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `1`
- Predecessor phase: `none`
- Successor phase: `none`
- Authority effect: `none`

## Purpose

Produce a report-only coordination policy contract, research-backed knowledge,
core governance routing and a reusable policy-construction loop while keeping
runtime activation and authority outside the phase.

## Entry Gate

- current repository AGENTS instructions and six-mode routing are resolved;
- the workflow-pattern, review, prompt, context, worktree and observability
  owner contracts are current enough to compose;
- one isolated writer owns the exact paths when a shared integration worktree
  is dirty;
- external primary-source research is attributable and its limitations are
  preserved;
- there is no claim of runtime delivery capability or accepted outcome.

## Owned Scope

- `artifacts/loop-architecture/core/distributed-work-coordination-governance.md`;
- `artifacts/loop-architecture/package/agent-coordination-policy-contract/**`;
- `artifacts/agent-loop/operation/agent-coordination-policy/**` and its index;
- `artifacts/knowledge/operations/agent-consensus-communication-and-coordination.md`
  and the knowledge index;
- this plan package.

## Non-Scope

No runtime module, provider adapter, active phase state, `.collab/memory`
inspection/publication, worker spawn, source integration, external message,
pull request, acceptance, promotion or effect.

## Execution Contract

1. Freeze existing workflow, review, coordination, context and authority
   responsibilities; record overlaps and the exact missing generic policy.
2. Research A2A message/task/artifact separation, FIPA contract net, manager
   and handoff orchestration, debate evaluation, replicated-state consensus,
   long-context behavior, compression and prompt caching from primary sources.
3. Normalize external terminology without adding workflow kernels or claiming
   wire compatibility.
4. Define eight communication topologies and eight agreement mechanisms with
   applicability, risks and non-authority constraints.
5. Define the closed `agent-coordination-policy/v1` schema for participants,
   channels, delivery, agreement, deadlock/escalation, context economics,
   privacy and integrity.
6. Implement semantic checks for participant resolution, topology delivery,
   idempotency, hierarchy, contract-net exchange, quorum, dissent, independent
   adjudication, human gates, bounded rounds, role capsules and authority.
7. Add a canonical example and adversarial tests that prove unsafe mutations
   fail closed.
8. Add one reusable report-only operation Loop/Skill that inventories and
   composes existing responsibility profiles rather than creating a universal
   consensus agent.
9. Route core governance and indexes to the new surfaces.
10. Run focused validation, strict loop checks and repository fitness on the
    exact candidate; settle the isolated worktree separately from integration.

## Optimization Contract

- Require per-role context capsules and forbid full-context fan-out.
- Require immutable artifact-reference handoffs for critical outputs.
- Separate actual input, cached input, output and message/artifact volume.
- Bind common static context by exact prefix digest and put variable material
  after it; never claim cache hits reduce actual input volume.
- Cap message bytes, context units, evidence artifacts and agreement rounds.
- Require exact accepted-outcome joins before any efficiency conclusion.
- Compare multi-agent candidates to the smallest viable coordinator-only or
  deterministic baseline.
- Preserve semantics and full/delta equivalence across compression.

## Completion Contract

- schema, vocabulary, README, example, checker and tests are mutually
  consistent;
- every topology and mechanism has a documented use/avoid boundary;
- agreement cannot widen `authorityEffect: none`;
- at-least-once, handoff and mailbox delivery cannot pass without required
  duplicate/acknowledgement safeguards;
- evidence adjudication has a distinct decision owner and durable evidence;
- quorum cannot pass with an undersized eligible set or unsafe tie policy;
- every non-human participant has one digest-bound context capsule;
- the plan, knowledge and operation indexes resolve to current files;
- validation results distinguish focused candidate success from integration or
  runtime adoption.

## Validation

```sh
node artifacts/loop-architecture/package/agent-coordination-policy-contract/scripts/check_agent_coordination_policy.cjs
node --test artifacts/loop-architecture/package/agent-coordination-policy-contract/scripts/test_check_agent_coordination_policy.cjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
npm run fitness
```

Run any existing documentation formatter/link checker that covers the touched
paths. Do not autoformat unrelated dirty files.

## Retry And Replan

Correct one new validation fingerprint once. If the same schema, semantic,
source, worktree, or external blocker repeats unchanged, stop equivalent work
and route to replan or the exact owner. Do not add more agents or debate rounds
as a generic retry.

## Evidence And Settlement

Retain exact candidate commit/tree, source observations, checker/test results,
limitations and per-resource settlement in authorized runtime artifacts. Keep
mutable selection/assignment state outside `docs/plan/**`. Completion of this
phase candidate does not imply integration, runtime adoption or promotion.

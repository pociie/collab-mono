# Multi-Agent Prompting Hardening Roadmap

- Plan ID: `loop-architecture-multi-agent-prompting-hardening`
- Plan status: `completed`
- Plan selection: `selected_by_request`
- Objective owner: `loop-multi-agent-prompting-owner`
- Active slice: `none`
- Canonical state namespace: `.collab/memory/loop-multi-agent-prompting/`
- Bound source commit: `36aa275e1dc3b895be739cec3a302725f727eadd`
- Bound source tree: `d2acfd711d5827dc7e15f4207549c2c4b6d31d6b`
- Execution mode: `loop`
- Contribution shape: `one_owner`
- Authority effect: `none`

## Objective

Make prompt-driven multi-agent work expressible and testable without allowing a
request, worker count, execution preference, or the `orchestration` mode to
force one Workflow Pattern, Agent Architecture, or Agent Swarm. Preserve exact
selection lineage, expose Swarm participation in the selected decision, and
provide reference-only examples for all six Workflow Patterns.

## Reusable-Artifact Operation Binding

- Native owners:
  - `loop-architecture-component:execution-routing` owns six-mode routing;
  - `loop-architecture-component:work-pattern-context-resolution` owns typed
    contribution and dependency facts;
  - `loop-architecture-component:agentic-architecture` owns Workflow Pattern
    qualification;
  - `loop-architecture-component:agent-execution-topology-selection` owns Agent
    Architecture and optional Agent Swarm selection;
  - `loop-architecture-component:agent-architecture-coordination` owns
    role-context, agreement, aggregation, and closure;
  - native descriptors under `artifacts/agents/**` and
    `artifacts/agent-swarms/**` retain their own semantics.
- Requested outcome: deterministic contracts, examples, selectors, and checks
  that preserve those ownership boundaries.
- Success evidence: focused schema and semantic tests, all Component algorithm
  evaluations, Composition conformance, link/format checks, and repository
  fitness classified against the bound source.
- Bounded discovery surface: the owners above, the default AI execution-control
  Composition, prompt-design references, and directly referenced descriptors.
- Material-change signals: routing dimensions, contribution/dependency shape,
  candidate cost or compatibility, Swarm binding, shared mutable ownership,
  validation independence, membership bounds, aggregation ownership, final
  response ownership, or runtime qualification changes.
- Stop conditions: a change would require application/runtime source, raw
  prompt retention, invented Agent/Swarm semantics, authority widening, or a
  generated fan-in registry edit.

## Allowed Scope

- `artifacts/**` when the changed fact is owned by that Artifact family;
- generated current-state evidence and registry projections only when refreshed
  by their native deterministic generators after the owned Artifact changes;
- `docs/**` for the selected plan, authoring guidance, and validation evidence.

## Non-Scope

- application code, runtime adapters, provider integration, or product logic;
- activating workers, selecting a live provider, or storing prompt bodies;
- inventing a missing Agent Swarm solely to make every pattern selectable;
- acceptance, integration, publication, or settlement claims;
- manual edits to fan-in-only generated registries or unrelated generated
  projections.

## Completion Criteria

1. Every routing predicate value is valid against its declared dimension, and
   a deterministic checker rejects drift.
2. Equal-cost Workflow Pattern or topology candidates hold for context instead
   of being selected by lexical artifact identity.
3. Topology decisions state whether the selected Workflow Pattern is primary
   or nested and whether an exact Swarm pattern binding was selected.
4. Every injected Swarm references an injected Architecture; six Workflow
   Patterns are visible; uncovered Swarm patterns are explicit holds rather
   than silent fallback.
5. Reference-only prompt facts cover pipeline, fan-out/fan-in, expert pool,
   generator-validator, supervisor, and hierarchical delegation, including
   negative cases for worker-count inference, shared writes, missing
   aggregation, unbounded membership, mutable validation criteria, and missing
   Swarm coverage.
6. The authoring guide provides requester and per-role prompt templates,
   selection examples, anti-patterns, final-response ownership, recovery, and
   settlement rules without storing prompt bodies.

## Ordered Phase Contracts

1. [Phase 10 — Facts And Evaluation Contract](phases/10-facts-and-evaluation-contract.md)
2. [Phase 20 — Deterministic Selection Hardening](phases/20-deterministic-selection-hardening.md)
3. [Phase 30 — Candidate Coverage And Prompt Guidance](phases/30-candidate-coverage-and-prompt-guidance.md)
4. [Phase 40 — Validation And Handoff](phases/40-validation-and-handoff.md)

The documents define ordered execution contracts. They do not store mutable
phase state or grant a transition, effect, acceptance, or integration.

## Validation Ladder

1. Parse and schema-check changed JSON.
2. Run routing-policy, multi-agent prompt, and candidate-coverage mutation
   tests.
3. Run focused Workflow Pattern, topology, and Composition operability tests.
4. Run all Loop Architecture Component algorithm evaluations and Composition
   conformance.
5. Run scoped formatting, links, `git diff --check`, and repository fitness;
   preserve unrelated baseline failures separately.

## Rollback

The candidate is divisible by native owner: routing policy/checker, pattern
selector, topology selector, candidate snapshot, and authoring/evaluation
surface can each be reverted as one owner-aligned unit. Do not roll back native
Agent or Swarm descriptors that were only referenced and not changed.

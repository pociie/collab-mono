# Multi-Agent Agreement And Communication Governance Roadmap

- Plan ID: `multi-agent-consensus-communication-governance`
- Plan status: `candidate`
- Selected phase: `none`
- Owner: `agent-operation and loop-architecture governance owners`
- Authority effect: `none`
- Canonical mutable state namespace:
  `.collab/memory/multi-agent-consensus-communication-governance/`

## Objective

Add a provider-neutral, reusable and mechanically reviewable policy layer for
agent communication, operational agreement, conflict/deadlock handling, and
input-context economics. Preserve the existing six workflow-pattern kernels
and authority boundaries rather than creating new pattern aliases or treating
agent agreement as truth, acceptance, or execution authority.

This roadmap is ordering and scope context only. It stores no current
assignment, runtime handle, approval, phase transition, or execution result.

## Problem Statement

The repository already models workflow patterns, agent review, work graphs,
objective-change propagation, lifecycle, prompt engineering and observability.
It did not have one exact generic contract that answers all of the following:

- which participant may send which payload to whom;
- whether delivery is transient, acknowledged, ordered and duplicate-safe;
- whether an operational agreement is needed and how dissent/missing input is
  preserved;
- how deadlock, timeout, repeated disagreement and human escalation behave;
- how role-specific context, stable prefixes, artifact refs and token budgets
  prevent full-context fan-out and transcript amplification;
- how the result remains report-only and separate from review, acceptance,
  integration and effects.

Without that layer, project-specific plans can invent inconsistent meanings
for consensus, handoff, debate, supervisor, shared memory, or cache
optimization. Prose-only requirements also cannot reject missing participants,
unsafe silence-as-consent, duplicate-unsafe delivery, authority widening, or
unbounded context replication.

## Selected Architecture

Use the existing six-mode pre-route decision and canonical workflow pattern as
the primary execution architecture. Add one orthogonal
`agent-coordination-policy/v1` record for communication and agreement. Provide
one report-only reusable operation loop that inventories existing profiles,
constructs the policy and validates it. Do not add a universal “consensus
agent”; reuse coordinator, context curator, bounded producer, independent
validator, provenance reviewer and integration owner profiles by exact need.

## Executable Phase

| Order | Phase                                             | Contract                                                                      | Initial plan state |
| ----: | ------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------ |
|    10 | report-only contract, knowledge and reusable loop | [10-contract-knowledge-and-loop.md](phases/10-contract-knowledge-and-loop.md) | planned            |

The one executable phase may be selected only by a digest-bound transition in
the mutable namespace after ownership, worktree, capability and instruction
admission are current. This document does not claim that transition.

## Plan-Wide Invariants

1. Six-mode routing precedes workflow and coordination architecture selection.
2. Workflow, communication, agreement, review, authority and effect are
   independent axes.
3. The six workflow-pattern kernels remain unchanged.
4. `not_required` is the default when no multi-party decision exists.
5. Silence, timeout, missing input and abstention never count as consent or
   approval.
6. Majority, quorum, consent, debate, negotiation, acknowledgement and worker
   completion do not create truth, confidence, competence, authority,
   acceptance, integration or convergence.
7. Material dissent, counterevidence, limitations and unknowns are retained.
8. At-least-once delivery is idempotent; unknown delivery fences dependent
   fan-in; critical results have durable artifact state.
9. Every model participant receives one role/stage context capsule. Full-
   context fan-out and raw transcript retention are forbidden.
10. Cache savings, input-token reduction and accepted-outcome efficiency are
    different observations.
11. Compression cannot omit non-compensatory authority, privacy, semantic,
    cross-domain, conflict, unknown, dissent or stop rules.
12. Prompt bodies, private reasoning, transcripts, secrets, absolute local
    paths and runtime handles stay outside tracked artifacts.
13. A checker and a report-only policy never activate a runtime or advance a
    phase.

## Success Criteria

- one closed JSON schema and vocabulary distinguish topology and agreement;
- topology-specific delivery and agreement-specific safeguards fail closed;
- one canonical example and adversarial tests pass deterministically;
- the core distributed-coordination document routes to the new contract;
- one reusable Loop/Skill composes existing agents without fixed activation;
- research knowledge records primary-source claims, transformations,
  limitations, refresh triggers and non-authority boundaries;
- operation and knowledge indexes expose the new surfaces;
- focused checks and repository architecture fitness pass for the exact
  candidate.

## Non-Scope And Follow-Up Boundary

This plan does not modify a runtime orchestrator, add provider messaging,
activate A2A, spawn agents, migrate existing live plans, set token thresholds
from vendor observations, or promote report-only checks to enforcement. A
future runtime-adoption plan must identify exact consumer modules, adapter
capabilities, rollout/rollback, representative cohorts, independent review and
owner acceptance before stronger control.

## Validation Strategy

Run the package example checker and Node negative tests, link/format checks for
touched documentation, the strict loop-architecture checker, and central
repository fitness. Any failure caused by pre-existing unrelated work is
reported separately with the candidate's focused results.

## Rollback

Remove routing to the new report-only package, loop and knowledge page while
preserving source research and validation evidence in the authorized runtime
evidence root. No runtime behavior requires rollback because this plan grants
no activation effect.

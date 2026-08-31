# Loop Scope Hierarchy Governance

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:loop-scope-hierarchy`
- Knowledge type: `decision-context`
- Status: `current`
- Scope: `classification of reusable framework, team, personal-template, and runtime Loop scopes`
- Owners: `knowledge architecture and Loop Architecture maintainers`
- Tags: `loop-scope, framework, team, personal-template, inheritance, runtime-boundary`
- Last reviewed: `2026-08-26`
- Review cadence: `180 days or on Loop scope, ownership, memory, or promotion-contract change`
- Content revision: `native Knowledge extraction 2026-08-26`
- Reuse role: `portable scope-classification decision context`

## Summary

This page explains how to classify reusable Loop policy as framework, team, or
identity-free personal-template knowledge and how to keep every reusable layer
separate from one mutable runtime instance. It supplies decision context; the
machine-readable Loop scope contract remains the semantic owner.

## Scope And Applicability

Apply this decision context after six-mode routing and before selecting runtime
agents, skills, tools, MCPs, context, or memory. It does not choose the
execution mode, Workflow topology, current team assignment, capability grant,
acceptance owner, or runtime state location on behalf of those owners.

## Knowledge Claims

| Claim ID                                 | Kind | Statement                                                                                                                       | Confidence | Source refs                                                         |
| ---------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `claim:loop-scope:orthogonal-axis`       | fact | Reusable Loop scope is independent of six-mode routing, Workflow topology, Agent composition, and capability authority.         | high       | `source:local:scope-contract`, `source:local:pre-route`             |
| `claim:loop-scope:narrowing-inheritance` | fact | A child scope may specialize or narrow its parent but cannot widen authority, privacy, retention, or protected Gate boundaries. | high       | `source:local:scope-contract`, `source:local:responsibility-spec`   |
| `claim:loop-scope:runtime-separation`    | fact | Mutable execution state and personal selections remain runtime-owned and do not become reusable source through repeated use.    | high       | `source:local:scope-contract`, `source:local:runtime-artifact-spec` |

## Sources And Provenance

| Source ID                            | Authority      | Locator                                                                                                                              | Revision or observation                          | Supports                                                                                                            | Limitations                                                                 |
| ------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `source:local:scope-contract`        | owner-document | [Loop Scope Hierarchy Contract](../../agent-loop/spec/loop-scope-hierarchy/contract.md)                                              | current repository revision, reviewed 2026-08-26 | `claim:loop-scope:orthogonal-axis`, `claim:loop-scope:narrowing-inheritance`, `claim:loop-scope:runtime-separation` | Machine contract owns semantics; this page owns interpretation and routing. |
| `source:local:pre-route`             | owner-document | [Pre-Route Workflow Resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)               | current repository revision, reviewed 2026-08-26 | `claim:loop-scope:orthogonal-axis`                                                                                  | Report-only routing does not activate a scope or runtime.                   |
| `source:local:responsibility-spec`   | owner-document | [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md) | current repository revision, reviewed 2026-08-26 | `claim:loop-scope:narrowing-inheritance`                                                                            | Does not bind a durable team or current assignment.                         |
| `source:local:runtime-artifact-spec` | owner-document | [Runtime Artifact Governance](../../loop-architecture/spec/runtime-artifact-governance.md)                                           | current repository revision, reviewed 2026-08-26 | `claim:loop-scope:runtime-separation`                                                                               | Does not install a runtime adapter or publish an artifact.                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge architecture reviewer`
- Method: `scope-contract comparison, inheritance-boundary review, runtime-source separation review, and link validation`
- Residual uncertainty: `actual team ownership and personal selection must be refreshed from their runtime owners`

## Purpose

This governance separates reusable framework, team, and personal loops from
one runtime instance so workflows can inherit policy, specialize components,
escalate, and learn without widening authority or publishing personal state.

The machine-readable owner is the
[Loop Scope Hierarchy Contract](../../agent-loop/spec/loop-scope-hierarchy/contract.md).
This document owns the operating decision order, not a second vocabulary.

## Canonical Scope Decision

Resolve loop scope after the six-mode structural decision and before runtime
agent, skill, tool, MCP, context, or memory selection:

```text
request facts
  -> six-mode structural decision
  -> reusable loop inventory
  -> framework scope
  -> optional team scope
  -> optional personal template
  -> runtime assignment and state
```

Scope answers where reusable policy and specialization belong. Six-mode
routing answers how AI participates. Workflow patterns answer how
contributions are ordered or aggregated. Agent composition answers who owns
which bounded outcome. Capability policy answers whether an exact tool effect
is permitted. Do not infer one axis from another.

## Framework Loop

Use framework scope when a loop owns common vocabulary, contracts,
compatibility, lifecycle, promotion, retirement, or cross-package mechanics.
Framework loops may publish defaults and bounded catalogs. They must not embed
team work queues, user identity, provider credentials, live assignments, or
current execution state.

Framework feedback is aggregate architecture evidence. One child result, use
count, or favorable metric cannot change a framework default automatically.

## Team Loop

Use team scope when one durable team or context owns the recurring workstream,
local agent composition, quality gates, tool allowlist, MCP trust and approval
policy, escalation, or domain-specific workflow. Resolve the durable owner
through `docs/human-resources/**`; keep current work assignment elsewhere.

A team loop inherits one exact framework parent. It may narrow patterns,
agents, skills, tools, budgets, retry, retention, or validation. It cannot
widen parent authority, bypass a human gate, or claim a child result as team
acceptance without the separate acceptance evidence.

## Personal Loop

Use personal scope only for an identity-free reusable template selected by a
user. Source-managed templates may describe task sequencing, context budget,
checkpoint frequency, explanation preference, narrowed tool/model choice, and
feedback collection. Actual preferences and selection remain under
`.collab/memory/configuration/**`.

Personal scope normally inherits a team scope. When no team context is
selected, it may inherit framework scope only with the typed
`no_team_context_selected` exception. That exception preserves missing context;
it does not grant broader authority.

Never track user identity, raw prompts, private reasoning, transcripts,
credentials, live handles, replayable approvals, or mutable personal memory in
a personal loop package. A personal loop does not grant write, commit,
integration, review, or acceptance authority.

## Runtime Instance Boundary

One execution materializes the selected source chain as runtime assignments,
claims, checkpoints, capability decisions, and state under `.collab/memory/**`.
Sanitized immutable blueprints, results, validation, settlement, and
improvement reviews may be stored under `.collab/artifacts/**`.

Runtime state is evidence for later review, not reusable source. Promotion
requires extraction governance, representative accepted evidence, independent
validation, owner acceptance, versioning, migration, rollback, and retirement.

## Hierarchical Exchange

Downward exchange may contain versioned defaults, ceilings, compatibility,
gates, and required evidence. Upward exchange may contain only sanitized,
digest-bound observations such as reuse evidence, failure/recovery patterns,
coordination cost, capability drift, and unresolved gaps.

The following are forbidden:

- a child widening authority, tool effects, budget, privacy, or retention;
- a parent claiming child completion, validation, or acceptance;
- a team publishing raw personal observations;
- a personal loop bypassing team or framework gates;
- a metric or composition review mutating reusable source automatically; and
- a runtime path becoming source merely because several runs reference it.

## Component Resolution

Resolve components in this order:

1. registered workflow-pattern kernel and reusable loop coverage;
2. agent architecture and responsibility profiles;
3. bounded skills and hooks;
4. tool capability knowledge and exact tool adapter;
5. MCP server trust, capability allowlist, approval, disclosure, and read-back;
6. consumer-specific context projection;
7. workspace-memory namespace, retention, sharing, and deletion policy; and
8. validated dynamic blueprint only for the residual gap.

Every selected component records an exact ref, reuse disposition, validation,
failure/recovery behavior, version/compatibility, and authority non-effect.

## Observation And Improvement

Observe structure, reuse, accepted outcome, quality, coordination, recovery,
cost, and developer experience as separate families. Use bounded scope and
component dimensions; exclude person, user, agent, prompt, transcript, Task,
Run, worker, worktree, branch, and commit identities from metric dimensions.

After validation and settlement, apply the composition improvement review.
Prefer `reuse_as_is` or `compose_existing` when responsibility and lifecycle
fit. Use `improve_existing` for a stable gap in an existing owner. Keep a new
component `report_only_candidate` until representative evidence and promotion
requirements are met. Retire components whose coordination and maintenance
cost exceeds accepted reuse value.

## Lifecycle And Control Strength

New scope bindings and registry classifications begin report-only. Promote
only after:

- owners and parents are resolved;
- existing manifests have a migration route;
- representative framework, team, and personal-safe cases are evaluated;
- negative and attempted-widening cases pass;
- runtime projections implement the same versioned semantics;
- false-positive and privacy review is accepted; and
- rollback and retirement are available.

Classification, validation, metrics, and promotion remain separate decisions.
Every output in this governance has `authorityEffect: none`.

## Relationships

- Interprets the machine-readable
  [Loop Scope Hierarchy Contract](../../agent-loop/spec/loop-scope-hierarchy/contract.md).
- Follows the
  [Pre-Route Workflow Resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
  and precedes runtime component selection.
- Uses [Runtime Artifact Governance](../../loop-architecture/spec/runtime-artifact-governance.md)
  for the reusable-source/runtime boundary.

## Retrieval Cues

Retrieve this page for framework Loop, team Loop, personal Loop template,
scope inheritance, `no_team_context_selected`, upward/downward exchange,
runtime-instance separation, or scope promotion questions.

## Unknowns And Conflicts

- Durable team ownership and current assignment are discovered facts rather
  than content embedded in this reusable page.
- A missing team context is preserved as unknown unless the typed
  `no_team_context_selected` exception applies.
- Runtime adapter parity and representative evidence remain prerequisites for
  stronger control activation.

## Invalidation And Refresh

Refresh when the Loop scope contract, team ownership model, personal-memory
boundary, runtime artifact locations, inheritance rules, or promotion policy
changes. Reassess applicability whenever a request gains a materially different
team, identity, privacy, authority, or retention context.

## Non-Authority Boundary

This page has `authorityEffect: none`. A scope classification does not create a
team, select a personal preference, grant capability or effect permission,
activate a Loop, accept output, or promote runtime evidence into reusable
source.

## Change History

- `2026-08-26`: moved from the Loop Architecture `core` compatibility surface
  into reusable architecture Knowledge while retaining the machine contract as
  semantic owner.

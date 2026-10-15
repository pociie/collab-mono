# Orca Orchestration Execution Adoption

## Knowledge Identity

- Knowledge ID: `knowledge:operation:orca-orchestration-execution-adoption`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `materializing an admitted Collab engineering DAG on Orca-managed workers`
- Owners: `owner:work-orchestration-coordinator`, with assignment, effect,
  validation, acceptance, source-control and settlement owners retaining their
  separate decisions
- Tags: `Orca, orchestration, DAG, Run, Task, Dispatch, Codex, worktree, adapter, capability-probe, settlement`
- Last reviewed: `2026-08-20`
- Review cadence: `on Orca guide/version, orchestration contract, admission contract, or project-policy change`
- Content revision: `orca-orchestration-execution-adoption/v1-candidate`

## Summary

Orca can host a deterministic execution DAG only after project architecture
has already selected a finite logical graph and admitted its assignments. The
adapter maps that graph into one Run, Tasks, dependencies and Dispatches;
event-driven supervision then observes acknowledgements, output, completion
and release. Orca state never supplies Git policy, assignment authority,
validation, acceptance or settlement by implication.

## Scope And Applicability

Use this procedure after six-mode routing when a finite project workflow needs
named dependencies, durable worker lifecycle observations and explicit
resource disposition on Orca. It covers consumer-side materialization,
supervision and capability qualification. It does not implement the Orca
product runtime, grant permissions, select a team, choose Git targets, publish
source or accept results.

## Four Graphs, Four Owners

| Graph                     | Nodes and edges                                            | Owns                                           | Must not be inferred from it                                                    |
| ------------------------- | ---------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------- |
| logical workflow DAG      | phases/components/assignments and semantic dependencies    | intended work, outputs, validation and fan-in  | provider resources or current worker capacity                                   |
| Orca runtime DAG          | Run, Task, dependency and Dispatch identities              | placement, delivery and lifecycle observations | Git base, task authority, validation or acceptance                              |
| model-directed agent tree | manager and bounded subagent calls chosen during inference | opportunistic independent reasoning            | fixed dependency order, shared mutable-state coordination or durable settlement |
| worktree topology         | repository/worktree/branch relationships                   | isolated filesystem and Git observations       | Orca Run ancestry, PR target, assignment ownership or completion                |

A mapping may link exact identities across graphs, but cannot merge their
semantics. In particular, a child worktree is not a Task, an Orca terminal is
not an accepted assignment, and a Codex subagent result is not an Orca
`worker_done` receipt.

## Knowledge Claims

| Claim ID                         | Origin           | Kind       | Statement                                                                                                                 | Confidence | Source/input refs                                                          |
| -------------------------------- | ---------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------- |
| `claim:orca-dag:four-graphs`     | derived          | constraint | Logical, Orca runtime, model-agent and worktree graphs keep distinct identities and authority boundaries.                 | high       | `source:loop-contracts`, `source:orca-guides`, `source:openai-multi-agent` |
| `claim:orca-dag:materialization` | project          | interface  | An admitted assignment maps to one Task and one exact Dispatch attempt inside one bounded Run.                            | high       | `source:phase-candidate`, `source:execution-provenance`                    |
| `claim:orca-dag:worker-done`     | project          | constraint | `worker_done` settles one Dispatch signal and proves neither validation, acceptance nor release.                          | high       | `source:admission-contract`, `source:runtime-convergence`                  |
| `claim:orca-dag:first-probe`     | derived          | procedure  | A first exact capability probe is a separately gated bootstrap experiment, not already-admitted production orchestration. | high       | `source:admission-contract`                                                |
| `claim:orca-dag:owner-guide`     | provider/project | procedure  | Exact commands are refreshed from installed version-matched guides while project gates remain separately owned.           | high       | `source:orca-guides`, `source:tool-governance`                             |

## Sources And Provenance

| Source ID                     | Authority        | Locator                                                                                                                                             | Revision/observation                    | Supports                                                   | Limitations                                     |
| ----------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| `source:loop-contracts`       | owner-contract   | `artifacts/loop-architecture/**`                                                                                                                    | current candidate base                  | graph, authority and evidence boundaries                   | report-only; no live provider truth             |
| `source:phase-candidate`      | owner-contract   | [Phase Workflow Composition Contract](../../../artifacts/workflows/spec/phase-workflow-composition/contract.md)                                     | v1                                      | ref-based phase Workflow composition and owner boundaries  | no concrete provider resources                  |
| `source:execution-provenance` | owner-contract   | [Execution Provenance Governance](../../../artifacts/agent-loop/observation/execution-supervision/execution-provenance-governance.md)               | current candidate base                  | Task/Dispatch and worker lifecycle evidence                | cannot authenticate provider claims             |
| `source:admission-contract`   | owner-contract   | [Instruction Execution Admission](../../../artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)            | v2                                      | six-stage capability probe and pre/post admission boundary | report-only                                     |
| `source:runtime-convergence`  | owner-contract   | [Runtime Operation Convergence](../../../artifacts/agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md) | v2                                      | Dispatch, terminal and resource convergence                | post-execution evidence only                    |
| `source:orca-guides`          | primary-external | installed version-matched `orca-cli` and `orchestration` guides                                                                                     | Orca app `1.4.185`, observed 2026-08-20 | exact public CLI schema and lifecycle procedure            | mutable local observation; no project authority |
| `source:openai-multi-agent`   | primary-external | [OpenAI multi-agent guidance](https://developers.openai.com/api/docs/guides/responses-multi-agent)                                                  | observed 2026-08-20                     | fit and limits of model-directed subagents                 | provider-specific and changeable                |
| `source:tool-governance`      | owner-document   | [Tool Capability Resolution Governance](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/governance.md)               | current candidate base                  | common/adapter/owner-guide/effect separation               | provider-neutral                                |

## Required Input

Before materialization, freeze:

1. the six-mode routing record and selected logical DAG;
2. exact nodes, dependency edges, bounded concurrency, output contracts,
   validator/fan-in owner, retry and stop fingerprints;
3. current phase projection and separate ownership/capability/effect decisions;
4. exact worktree, HEAD/tree, allowed write paths and settlement result;
5. a current external-tool context, pilot adapter fingerprint and installed
   Orca owner-guide observations;
6. instruction content digest, assignment owner, intended worker, input
   transport and worker-side acknowledgement requirements.

The execution candidate should compose the existing
`phase-workflow-composition/v1`, bounded-lane plan,
`instruction-execution-admission/v2`, execution provenance and runtime
convergence contracts. Do not create a second generic DAG schema when those
contracts already describe the required facts.

## Materialization Mapping

| Logical fact                   | Orca projection                                     | Required readback/evidence                              |
| ------------------------------ | --------------------------------------------------- | ------------------------------------------------------- |
| one bounded execution instance | one Run                                             | exact Run context after creation or binding             |
| executable assignment          | one Task                                            | stable Task ref and current pending state               |
| semantic predecessor           | Task dependency                                     | acyclic edge and readiness after predecessor settlement |
| admitted worker attempt        | one Dispatch                                        | intended worker placement and exact instruction digest  |
| assignment acknowledgement     | worker-side Task acknowledgement                    | separate from input transport acceptance                |
| result contract                | runtime-private or approved artifact output         | deterministic output-delivery validation                |
| completion signal              | one `worker_done` for one Dispatch                  | Dispatch terminal observation; no acceptance effect     |
| fan-in validation              | dependent validator Task or named integration owner | validation receipt separate from worker completion      |
| terminal/resource policy       | release or explicit retained disposition            | per-terminal and per-resource settlement evidence       |

Create the Run and complete Task/dependency inventory before placing workers.
Place only ready Tasks. The coordinator waits on Orca lifecycle events, handles
questions through the exact message/reply flow, and resolves terminal/resource
disposition before the next blocking wait.

## Ordered State Model

Use distinct transitions:

```text
selected -> admitted -> activated -> completed -> validated
          -> accepted -> integrated -> settled -> converged
```

Some transitions may end as rejected, failed, unknown or retained. Later state
never repairs missing earlier evidence. `worker_done` proves only the provider
completion signal for one Dispatch. A completed Dispatch may still have
unvalidated output, an unaccepted candidate, an unintegrated branch or an
unreleased terminal.

## Capability Bootstrap

`instruction-execution-admission/v2` requires a fresh exact adapter capability
probe for orchestration. A first probe therefore runs as a separately bounded
capability experiment under explicit pilot gates; it is not described as an
already admitted production orchestration.

The probe independently records:

- placement;
- worker Task acknowledgement;
- output delivery;
- `worker_done`;
- Dispatch closure;
- terminal and resource disposition.

These six consumer-facing probes are projected through the finer
`tool-adapter-qualification/v1` lifecycle: process start, session report,
protocol initialization, capability negotiation, agent readiness, input
acceptance, Task acknowledgement, execution, output verification, completion
observation, Dispatch closure, evidence archive and resource release. Every
stage is `verified`, `failed`, `unknown` or `not_applicable`. The resulting
evidence is reusable only while adapter fingerprint, installed guide/version,
target class and required capability set remain applicable. It grants no
future effect.

Use the private `apps/tools/tool-surface-doctor` CLI and its generic skill to
evaluate this record. Its Orca/Codex inspection profile is read-only and proves
only sanitized version, availability, advertised capability and configured-MCP
inventory observations. It cannot prove a live provider session, readiness,
acknowledgement, output, completion, archive or release.

## Orca Owner Surface

The current installed Orca app observation is `1.4.185` on `2026-08-20` and
advertises `orchestration.contract.v1`. Exact commands and result fields are
owned by the version-matched guides returned by the public CLI:

- `orca skills get orca-cli`
- `orca skills get orchestration`
- `orca agent-context --json`
- `orca status --json`

These locators are discovery instructions, not a copied provider manual. Read
both guides again immediately before building mutation commands and stop on
capability or schema drift. Store Run/Task/Dispatch/terminal identifiers,
instructions, messages and raw responses only in the local execution envelope.

Codex MCP configuration meaning comes from current official OpenAI
documentation. Configuration presence, server startup, tool inventory and a
successful tool call are separate observations. Startup and tool-call timeout
settings likewise apply to different boundaries. See the official
[Codex MCP documentation](https://developers.openai.com/codex/extend/mcp/)
before interpreting installed configuration.

## Codex Agent Architecture Boundary

Official OpenAI guidance describes model-directed subagents as useful for
independent, bounded work, but notes that they are a poor fit for shared
mutable state or deterministic fixed graphs. All such agents also see the
configured tool surface, so capability minimization and explicit tool policy
remain necessary. See [Multi-agent](https://developers.openai.com/api/docs/guides/responses-multi-agent)
and [model guidance](https://developers.openai.com/api/docs/guides/latest-model).

Use a Codex subagent tree for bounded internal analysis when its nondeterminism
is acceptable. Use the Orca runtime DAG when project requirements demand named
dependencies, durable worker lifecycle observations and explicit release.
Neither surface creates project authority.

## Git And Worktree Boundary

Before parallel source writing, run shared-worktree preflight. Conflict-free
scoped writers may share a verified worktree; serialize Git index/ref,
integration, workspace-global, and provider-shared effects, and use isolated
worktrees only for a closed reason. Before reuse, integration, abandonment or
retirement, run worktree settlement. Resolve accepted Git base, push remote and
PR target through branch governance; never infer them from Orca lineage or a
remote name. An ordinary post-activation work branch starts from the accepted
remote `integration` commit and targets `integration`.

## Failure And Stop Rules

Fail closed on:

- missing/conflicting routing, ownership, phase, capability, effect or
  instruction-admission evidence;
- stale owner guide, adapter fingerprint or provider schema;
- missing Task acknowledgement, output, fan-in or exact target;
- dependency cycles, duplicate assignment/Task/Dispatch identities or
  unresolved write overlap;
- repeated rejected fingerprints or unchanged external blockers;
- uncertain provider outcome, unclosed Dispatch, or terminal/resource without
  release or explicit retained ownership.

Do not substitute terminal keystrokes, raw Git worktrees, hosted subagents or
polling loops for the owner-defined Orca orchestration lifecycle.

## Storage And Evidence

| Location                  | Allowed content                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| tracked architecture/docs | provider-neutral contracts, policy, mappings, fake-safe examples and sanitized summaries                                  |
| `.collab/memory/**`       | mutable Run/Task/Dispatch/terminal handles, exact instructions, messages, raw observations and current coordination state |
| `.collab/artifacts/**`    | sanitized, portable, immutable probe or validation evidence with source namespace and no replayable authority             |

No location may convert a report-only result into acceptance or phase state.

## Validation And Promotion

Validate adapter manifests, skill metadata, prompt contracts, admission
packets, runtime convergence and repository fitness independently. Promotion
from `pilot` to `active` requires representative normal, stale, rejection,
timeout and release cases, runtime parity, rollback evidence and an independent
owner decision. A successful smoke is necessary evidence, not sufficient
activation authority.

## Relationships

- `knowledge:operation:agent-engineering-external-tool-surfaces`
- `knowledge:operation:ai-execution-mode-runtime`
- `knowledge:operation:event-driven-orchestration-runtime`
- `knowledge:operation:bounded-parallel-lane-planning`
- `knowledge:operation:tool-adapter-qualification`
- [Execution Provenance Governance](../../../artifacts/agent-loop/observation/execution-supervision/execution-provenance-governance.md)
- [Instruction Execution Admission](../../../artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)
- [Runtime Operation Convergence](../../../artifacts/agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)

## Retrieval Cues

`Orca DAG`, `Run Task Dispatch`, `worker_done`, `Orca orchestration`, `Codex
subagent versus DAG`, `worktree topology`, `capability probe`, `Task
acknowledgement`, `resource release`, `runtime convergence`, `external tool
adapter`.

## Unknowns And Conflicts

- The installed owner guide and actual provider behavior can drift after the
  dated observation.
- A successful bounded smoke does not establish representative runtime parity
  or future permission.
- Provider transport acknowledgement and worker-side Task acknowledgement may
  be observable through different surfaces and must not be collapsed.
- The first 2026-08-20 probe was coordinator-stopped after bounded waits. Its
  root cause is unproven, provider failure is not confirmed, and release did
  not preserve an output archive.
- Current repository contracts describe admission and convergence but do not
  themselves enforce the Orca runtime.

## Invalidation And Refresh

Refresh this procedure and its selected context on Orca app/guide/capability
change, orchestration contract change, admission or convergence revision,
worktree/branch policy change, repeated lifecycle failure, changed target
class, or model-agent tool policy change. Stop exact execution until the
affected adapter fingerprint and evidence are revalidated.

## Non-Authority Boundary

This candidate does not assign work, authorize Orca/Git/GitHub effects, accept
output, activate an adapter, choose a branch target, publish source, merge a
pull request or settle a resource. Those decisions remain with their explicit
owners and exact runtime records.

## Change History

- 2026-08-20: Added four-graph separation, logical-to-Orca mapping, capability
  bootstrap, lifecycle boundaries and promotion requirements.

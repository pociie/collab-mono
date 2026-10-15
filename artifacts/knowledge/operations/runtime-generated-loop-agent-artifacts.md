# Runtime-Generated Loop And Agent Artifacts

## Knowledge Identity

- Knowledge ID: `knowledge:operation:runtime-generated-loop-agent-artifacts`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `reuse-first loop and agent composition, worktree-aware materialization, retention, settlement, and promotion feedback`
- Owners: `loop architecture, agent composition, runtime session, and artifact governance owners`
- Tags: `dynamic-loop, dynamic-agent, runtime-artifact, worktree, settlement, promotion, retention`
- Last reviewed: `2026-08-14`
- Review cadence: `90 days or on loop, agent, runtime-memory, worktree, artifact, or extraction contract change`
- Content revision: `runtime-generated-loop-agent-artifacts/v1`
- Reuse role: `task workflow composition and sanitized generated-artifact boundary`

## Summary

A reusable loop or agent is source-managed policy; a dynamic loop or agent is
a bounded task blueprint; a runtime assignment is mutable state; and a
generated artifact is immutable evidence. These identities must remain
separate even when one execution links all four.

Use registered loops and profiles first. Synthesize only a proven coverage gap,
inherit and narrow existing authority semantics, bind a finite workflow and
independent validation, then materialize sanitized artifacts under a run bundle.
After settlement, evaluate reusable improvement and promotion separately for
loops, agents, and skills. Repeated use is evidence for a candidate, never
automatic promotion.

## Scope And Applicability

Apply when a task composes reusable loops or agents, proves a dynamic
workflow/responsibility gap, produces agent work across one or more worktrees,
or needs a sanitized post-run artifact bundle. Do not use this page as a live
assignment ledger, authority grant, provider adapter, or promotion decision.

## Knowledge Claims

| Claim ID                                        | Kind             | Reusable roles        | Statement                                                                                                                                                                                                                                          | Confidence | Source refs                                                                                       |
| ----------------------------------------------- | ---------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------- |
| `claim:runtime-artifact:four-identities`        | inference        | rule, interface       | Reusable definition, dynamic blueprint, mutable assignment, and generated evidence answer different lifecycle questions and require separate roots.                                                                                                | high       | `source:local:loop-standard`, `source:local:runtime-memory`, `source:local:dynamic-agent`         |
| `claim:runtime-artifact:reuse-first`            | inference        | procedure, constraint | A dynamic loop or agent is justified only by a recorded coverage gap after current reusable catalogs are checked.                                                                                                                                  | high       | `source:local:dynamic-agent`, `source:local:extraction`                                           |
| `claim:runtime-artifact:multi-axis`             | inference        | interface, risk       | Reuse origin alone cannot determine authority, topology, worktree isolation, evidence role, sensitivity, validation, retry, recovery, retention, or promotion.                                                                                     | high       | `source:local:agent-composition`, `source:local:worktree-governance`                              |
| `claim:runtime-artifact:immutable-bundle`       | inference        | rule, procedure       | Sanitized generated blueprints and receipts should be digest-bound and immutable after bundle settlement, while active session/claim state remains mutable in runtime memory.                                                                      | high       | `source:local:runtime-memory`, `source:local:workspace-memory`                                    |
| `claim:runtime-artifact:lineage-limit`          | fact             | constraint, risk      | Git linked worktrees isolate HEAD and index state, while Orca lineage is a separate projection; neither selects assignment authority or semantic integration acceptance.                                                                           | high       | `source:git:worktree`, `source:orca:guide`, `source:local:worktree-governance`                    |
| `claim:runtime-artifact:explicit-provenance`    | project decision | interface, procedure  | A generated result is traceable only when the bundle explicitly joins workflow revision, branch, worktree topology, loop, agent assignment or workflow activity, mutable-state ref, and artifact digest; path or status inference is insufficient. | high       | `source:local:runtime-memory`, `source:local:worktree-governance`, `source:local:post-completion` |
| `claim:runtime-artifact:completion-feedback`    | inference        | procedure, evidence   | A settled run should emit a reuse/improvement disposition even when no promotion candidate exists, so task-specific success and reusable learning are both observable.                                                                             | high       | `source:local:extraction`, `source:local:post-completion`                                         |
| `claim:runtime-artifact:canonical-agent-source` | project decision | constraint, interface | Repository-owned agent profiles, skills, and provider metadata remain canonical under `artifacts/agents/**`; this project does not keep a tracked `.agents/**` discovery copy.                                                                     | high       | `source:openai:agents-md`, `source:local:task-assignment`                                         |
| `claim:runtime-artifact:minimal-orchestrator`   | project decision | rule, interface       | A chat-originated task uses an immutable execution binding; the intake Orchestrator exits after acknowledgement, the Task Root owner delivers the PR, and a deterministic router returns only HITL, review-ready, completed, or stopped outcomes.  | high       | `source:local:runtime-memory`, `source:local:worktree-governance`, `source:local:post-completion` |

## Sources And Provenance

| Source ID                          | Authority           | Locator                                                                                                                                         | Revision or observation                                              | Supports                                                                                 | Limitations                                                                        |
| ---------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `source:openai:agents-md`          | primary-external    | [OpenAI: Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)                                      | official documentation observed 2026-08-14                           | startup instruction discovery and layered source guidance                                | Does not define a `.agents` skill directory or grant project authority.            |
| `source:git:worktree`              | primary-external    | [`git-worktree` documentation](https://git-scm.com/docs/git-worktree)                                                                           | runtime evidence routed through `tooling/source-collaboration` | linked-worktree isolation                                                                | Git state does not prove Orca, assignment, review, or integration state.           |
| `source:orca:guide`                | runtime-observation | `orca skills get orca-cli` plus sanitized `orca status/worktree ps`                                                                             | Orca 1.4.180 observed 2026-08-14                                     | worktree lineage, terminals, runtime artifact capability, and current retention patterns | Runtime observations are time-bound and must not expose handles or absolute paths. |
| `source:local:loop-standard`       | owner-document      | [Loop Package Standard](../../agent-loop/spec/legacy-loop-package-standard.md)                                                                  | current branch                                                       | reusable loop source boundary                                                            | Does not define one run's blueprint.                                               |
| `source:local:dynamic-agent`       | owner-document      | [Dynamic Agent Composition Contract](../../agents/spec/dynamic-agent-composition/contract.md)                                                   | version 1                                                            | coverage-gap and ephemeral-agent rules                                                   | Blueprint is not a worker or dispatch.                                             |
| `source:local:agent-composition`   | owner-document      | [Agent Composition Governance](../../agents/spec/agent-composition-governance.md)                                                               | current branch                                                       | authority and binding axes                                                               | Runtime enforcement remains separate.                                              |
| `source:local:runtime-memory`      | owner-document      | [Runtime Work Session Governance](../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)                              | current branch                                                       | mutable session/assignment boundary                                                      | Does not make generated artifacts reusable.                                        |
| `source:local:workspace-memory`    | owner-document      | [Working Memory Governance](../../agent-loop/execution-preparation/working-memory/governance.md)                                                | current branch                                                       | cross-worktree preservation and namespace safety                                         | Memory archive is not an active runtime root or artifact bundle.                   |
| `source:local:worktree-governance` | owner-document      | [Worktree Lifecycle Governance](../../agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)                            | current branch                                                       | placement, settlement, recovery, retirement                                              | Does not select task topology.                                                     |
| `source:local:extraction`          | owner-document      | [Agent And Loop Extraction Governance](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/agent-loop-extraction-governance.md) | current branch                                                       | evidence threshold and promotion                                                         | Candidate status is report-only.                                                   |
| `source:local:post-completion`     | owner-document      | [Post-completion reconciliation](./post-completion-reconciliation.md)                                                                           | current branch                                                       | completion axes and follow-up                                                            | External delivery state remains separately owned.                                  |
| `source:local:task-assignment`     | owner-document      | [Task assignment and local execution](../../../docs/project-management/task-assignment-and-local-execution.md)                                  | current branch                                                       | canonical `artifacts/agents` operation and explicit routing                              | Exact explicit invocation remains required.                                        |

## Composition Perspectives

Evaluate a composition across all of these views. No row substitutes for
another.

| View                       | Required question                                                                       | Typical values/evidence                                       |
| -------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| origin and reuse           | Is the component reusable, loop-local, dynamic, or a revision of an existing component? | catalog refs, coverage matrix, gap type                       |
| responsibility             | Which distinct outcome and output contract does it own?                                 | responsibility class, binding, validator                      |
| authority                  | Which decisions/effects are allowed and explicitly excluded?                            | authority ceiling/effective envelope, human gates             |
| workflow topology          | How do phases, dependencies, fan-out, fan-in, correction, and termination connect?      | finite DAG, pattern stack, retry budget                       |
| execution surface          | Where can it run and who owns the writer surface?                                       | coordinator-local, isolated worker/worktree, read-only review |
| worktree and source        | Which Git base, claims, semantic domains, and integration target apply?                 | preflight, exact refs, settlement                             |
| evidence and validation    | What proves output, independence, and acceptance?                                       | output contract, evidence tier, validator, acceptance owner   |
| knowledge and instructions | Which bounded claims and instruction contracts inform the work?                         | Projection digest, prompt-engineering contract refs           |
| privacy and retention      | What may be retained, published, expired, or quarantined?                               | sanitization flags, retention class, expiry                   |
| recovery and settlement    | How do pause, retry, handoff, orphaning, and resource release converge?                 | checkpoints, terminal dispositions, settlement receipts       |
| improvement and promotion  | What should be reused, improved, kept task-specific, or proposed?                       | post-completion review, evidence threshold, rollback          |

## Runtime Artifact Layout

```text
.collab/artifacts/<work-id>/<run-id>/
  manifest.json
  loops/<loop-id>/blueprint.json
  agents/<agent-id>/blueprint.json
  composition/selection.json
  provenance/work-execution-binding.json
  outputs/<assignment-id>/<output>.json
  validation/<validation-id>.json
  settlement/<settlement-id>.json
  improvement/composition-review.json
```

The bundle is tracked, sanitized, content-addressed evidence. Mutable phase
state, worker IDs, claim leases, model choices, approvals, and recovery state
stay under the corresponding `.collab/memory/<work-id>/...` boundary. A bundle
may contain opaque references to those facts but never becomes their fallback
ledger.

## Reuse-First Dynamic Composition

1. Resolve the active objective, phase, risk, expected outputs, authority, and
   worktree policy.
2. Query current reusable loop and agent catalogs with bounded knowledge.
3. Reuse exact coverage; compose compatible partial coverage when ownership and
   outputs remain distinct.
4. Record a real gap before producing a dynamic loop or agent blueprint.
5. Validate the blueprint, materialize a mutable assignment separately, and
   dispatch only through the selected runtime adapter and preflight. Bind the
   workflow revision, branch, worktree topology, loop, agent, assignment, and
   intended artifact paths explicitly.
6. Bind the sanitized origin instruction/session/turn, callback policy,
   worktree-local owner, and delivery target through
   `work-execution-binding/v1`. Stop normal Orchestrator participation after
   the owner acknowledges the binding.
7. Store sanitized blueprints, selections, execution trace, outputs,
   validation, and settlement in one immutable bundle.
8. At completion, compare observed behavior with existing loops, agents, and
   skills. Record one disposition per candidate and never auto-promote.

## Failure Modes

- Copying live assignment state into a reusable YAML profile.
- Treating a generated blueprint as permission to dispatch or write.
- Treating `.collab/artifacts` as a second active session root.
- Inferring reusable/dynamic origin only from a path or agent name.
- Do not preserve raw prompts, transcripts, private reasoning, credentials, or
  replayable approvals in the bundle.
- Marking work complete because a card, terminal, branch, commit, bundle, or
  validator alone says complete.
- Promoting after one successful run or because several agents agreed.
- Reintroducing a tracked `.agents/**` discovery copy beside the canonical
  `artifacts/agents/**` source.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: repository contract owner with current Git/Orca/Codex and local
  artifact evidence
- Method: source-to-claim mapping, boundary comparison, sanitized runtime
  snapshot, and deterministic contract implementation
- Residual uncertainty: automatic runtime materialization, provider dispatch,
  independent acceptance, and worktree retirement are not activated by this
  page

## Relationships

- `knowledge:operation:post-completion-reconciliation`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:evidence-cross-validation`
- `tooling/workspace-agent-operations`
- [Runtime Artifact Governance](../../loop-architecture/spec/runtime-artifact-governance.md)
- [Dynamic Loop Composition Contract](../../agent-loop/spec/dynamic-loop-composition/contract.md)
- [Runtime Artifact Bundle Contract](../../agent-loop/spec/runtime-artifact-bundle/contract.md)

## Retrieval Cues

`.collab/artifacts`, `dynamic loop`, `dynamic agent`, `generated workflow`,
`worktree agent`, `reuse promotion`, `post-completion improvement`, `agent
blueprint`, `runtime artifact bundle`, `.agents cleanup`.

## Unknowns And Conflicts

The source and checker cannot prove that a runtime provider dispatched the
declared assignment, that an output is semantically correct, or that retained
Orca terminals and worktrees are safe to retire. Those remain current runtime,
validation, acceptance, and settlement-owner decisions. Tracked bundles expose
only sanitized evidence; provider callback resolution and active state remain
unavailable outside ignored runtime memory.

## Invalidation And Refresh

Refresh on loop/agent contract version change, runtime-memory or worktree
schema change, `.collab` root policy change, Codex instruction/skill discovery
change, Orca lifecycle or artifact behavior change, or repeated composition
misclassification.

## Non-Authority Boundary

This page does not authorize agent creation, dispatch, source writes, worktree
creation/removal, model use, commit, integration, provider effects, artifact
publication, reusable promotion, or runtime activation.

## Change History

- 2026-08-14: Added reuse-first dynamic loop/agent composition, the
  mutable-state/generated-artifact seam, explicit execution provenance,
  settlement, and post-completion improvement dispositions; retired the
  duplicate `.agents/**` discovery root.
- 2026-08-14: Added minimal-Orchestrator execution binding, worktree-local PR
  ownership, terminal-only origin notifications, and tracked sanitized
  `.collab/artifacts/**` evidence.

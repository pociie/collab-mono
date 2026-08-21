# Orca Orchestration Execution Adoption Roadmap

## Purpose

Turn an already selected, provider-neutral engineering workflow into a
supervised Orca Run/Task/Dispatch DAG without treating Orca, Codex, Git, or a
worktree topology as the source of project authority.

This roadmap is the selected runtime-adoption successor to
`agent-engineering-external-tool-surface`. It composes existing contracts; it
does not revise that plan's report-only boundary retroactively.

## Structural Decision

- Purpose: `design + implement + validate + bounded capability pilot`
- Effect: `local repository mutation` followed by a separately gated Orca
  orchestration mutation
- Output: `validated repository candidate` and sanitized pilot evidence
- Temporal shape: bounded `multi_phase`
- Contribution shape: one repository writer; independently bounded pilot
  workers only after admission
- Uncertainty/risk: `medium / high` because provider lifecycle facts and
  project acceptance facts can be confused
- Selected workflow: `loop` for repository implementation; `orchestration`
  only for the supervised capability-pilot phase
- Authority effect: `none`; every material effect still requires its own gate

## Phase Order

| Order | Phase                                                                     | Outcome                                                                                            | Successor gate                                                     |
| ----- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1     | [Boundary and logical DAG](phases/10-boundary-and-logical-dag.md)         | four-graph separation, problem model and materialization rules                                     | graph identities, state transitions and bootstrap gap are explicit |
| 2     | [Orca adapter and execution skill](phases/20-orca-adapter-and-skill.md)   | pilot adapter manifest, source-managed skill and prompt contract                                   | deterministic manifest, skill and prompt checks pass               |
| 3     | [Bounded capability smoke](phases/30-bounded-capability-smoke.md)         | exact-version placement, acknowledgement, output, `worker_done`, Dispatch and release observations | probe is complete or preserves a typed failed/unknown stage        |
| 4     | [Promotion and runtime parity](phases/40-promotion-and-runtime-parity.md) | independent decision on active adapter/runtime enforcement                                         | representative evidence, rollback and owner acceptance exist       |

Only one phase is operationally active in mutable run state. This roadmap is
ordering context, not a state board, execution receipt or acceptance record.

## Cross-Phase Invariants

1. The logical workflow DAG, Orca runtime DAG, model-directed subagent tree and
   worktree topology remain separate graphs with explicit mappings.
2. Six-mode routing selects structure only. Ownership, phase admission,
   capability, effect, instruction admission and acceptance remain separate.
3. Exact Orca syntax comes from the installed version-matched owner guides at
   point of use. Tracked artifacts contain capability mappings and policy, not
   a copied command manual.
4. A Task is not an assignment until the intended worker acknowledges the
   exact instruction digest. `worker_done` settles one Dispatch only.
5. Completion, validation, acceptance, integration and resource settlement
   are different transitions.
6. Orca lineage never chooses a Git base, push remote or pull-request target.
7. Runtime handles, prompts, transcripts and raw output stay in
   `.collab/memory/**`; only sanitized, portable evidence may enter
   `.collab/artifacts/**`.
8. Repeated rejected fingerprints and unchanged external blockers stop
   equivalent dispatches and route to replan.

## Completion Contract

The selected repository slice is complete when Phases 1 and 2 pass their
focused and repository checks. Phase 3 is complete only from an exact pilot
record covering every probe stage or preserving the failed/unknown stages
without normalizing them to success. Phase 4 is never implied by repository or
pilot completion.

## Retry, Rollback And Replan

One changed-fingerprint correction is allowed per phase. A repeated
instruction rejection, unchanged provider capability gap, or unresolved
worktree ownership stops equivalent work. Rollback removes the candidate
adapter and skill while preserving the problem report and sanitized evidence.
A request to make the adapter active, publish source, merge a PR, or modify
provider permissions selects a separate owner decision.

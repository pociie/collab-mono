# AI Execution Mode Operation For Collab Engineering

## Knowledge Identity

- Knowledge ID: `knowledge:operation:ai-execution-mode-runtime`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab engineering work across local coordinator, Codex, Orca, Git branches, and managed worktrees`
- Owners: `agent-operation coordinator, architecture owner, and integration owner`
- Tags: `execution-mode, communication, investigation, single-task, loop, orchestration, session-control, Orca, Codex`
- Last reviewed: `2026-08-14`
- Review cadence: `30 days or on AGENTS.md, mode policy, Orca, Codex, or worktree-governance change`
- Content revision: `ai-execution-mode-runtime/v3 with routing decision intelligence`
- Projection profile ref: `knowledge:operation:ai-execution-mode-runtime`

## Summary

Collab engineering work can be routed into six modes from objective structural
facts rather than labels or intuition. `communication` is the only mode that
may complete without repository context. Every other mode begins with a
written, revision-bound context assembled from owner documents, selected
reusable knowledge, and this project-purpose wiki. Mutation additionally
requires the applicable plan, worktree settlement, write-scope preflight,
validation, and delivery evidence.

The current source runtime can classify all six shapes, but its legacy mode
profiles allow no workers for `investigation` or `single_task` and only one
worker without dispatch capability for `loop`. Therefore a compatible
multi-agent pattern is report-only in those modes. Actual multiple material
contributions and aggregation use `orchestration`; if its completion capability
smoke fails, use one accepted coordinator-only fallback or stop.

## Scope And Applicability

Use this page for local engineering, documentation, architecture, validation,
recovery, and multi-agent work in this repository. It composes the current root
`AGENTS.md`, architecture and operations owner documents, the common execution
mode contract, reusable mode/tool knowledge, source runtime policies, and a
sanitized 2026-08-13 local-history observation.

It does not make historical plans active, authorize a mutation, replace a live
Orca or Git read, prove runtime adoption, select a delivery target, or retain
mutable session/worktree handles. E2E work still follows `e2e/AGENTS.md`.

## Composition Purpose

- Objective: `make six-mode engineering operation objectively selectable, executable, reassessable, and recoverable in the current project`
- Intended consumers and use: `coordinators, implementers, investigators, validators, and session operators selecting context, plans, patterns, tools, checks, and stop conditions`
- Target refs and revisions: `repository baseline 95c0e126; current AGENTS.md and common catalogs; observed Orca 1.4.180 and Codex CLI 0.147.0`
- Risk class and failure concerns: `high; wrong mode, stale context, wrong Git base, unsafe shared checkout, unbounded worker/retry loops, false completion, or destructive recovery`
- Context budget: `start with the mode row and directly linked owner sources; add only affected module, plan phase, tool profile, and contradiction evidence`
- Work kind and phase: `research, planning, execution, validation, integration, recovery, and delivery`
- Required consumer capabilities: `selected mode capability families plus current knowledge:tool:git, knowledge:tool:orca-cli, and knowledge:tool:codex-cli profiles as applicable`

## Projection Binding

- Record kind: `knowledge-projection/v1`
- Projection identity and revision policy: `bind this page ID, content revision, selected claim IDs, owner-source revisions, and target commit; refresh on any invalidation trigger`
- Authority policy and governing scope: `AGENTS.md and linked owner governance are non-overridable; this page has authorityEffect: none`
- Source snapshots: `current tracked documents plus sanitized 2026-08-13 runtime/history observations; live mutable selectors remain outside the Projection`
- Phase view: `mode selection, context and plan, architecture, command capabilities, execution, validation, change handling, settlement`
- Integrity evidence: `when instantiated, the consumer records selected source digests and one Projection digest in runtime memory or the selected work item`

## Knowledge Claims

| Claim ID                              | Origin                 | Epistemic kind | Project roles                    | Source authority    | Normativity | Lifecycle/freshness     | Overrideability | Statement                                                                                                                                                                                       | Confidence | Source/input refs                                                      |
| ------------------------------------- | ---------------------- | -------------- | -------------------------------- | ------------------- | ----------- | ----------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------- |
| `claim:project-mode:selection`        | source runtime/common  | fact           | classifier, coordinator          | owner source        | normative   | current                 | prohibited      | The source operating-shape selector uses session, contribution/aggregation/dependency, iteration, bounded-task, inspection, and direct-response facts in fixed precedence.                      | high       | `source:runtime:shape`, `source:common:mode-operation`                 |
| `claim:project-mode:context`          | project composition    | procedure      | all non-communication workers    | project governance  | normative   | current                 | owner-only      | Non-communication work binds project sources, selected reusable knowledge, target revision, output, validation, uncertainty, capability, and stop evidence before execution.                    | high       | `source:project:agent-workflow`, `source:common:mode-operation`        |
| `claim:project-mode:plan`             | project composition    | procedure      | planner, coordinator             | project governance  | normative   | current                 | owner-only      | Selected multi-phase work gives every executable phase a plan document and keeps mutable phase state outside docs/plan.                                                                         | high       | `source:project:agent-workflow`, `source:project:plan`                 |
| `claim:project-mode:runtime-gap`      | source observation     | fact           | runtime adapter, coordinator     | owner source        | informative | current source revision | allowed         | Legacy profiles set worker budgets to zero for investigation/single-task and one without dispatch for loop; catalog pattern compatibility therefore does not prove activation.                  | high       | `source:runtime:mode-policy`, `source:common:mode-operation`           |
| `claim:project-mode:history-fit`      | sanitized local audit  | inference      | planner, evaluator               | runtime observation | advisory    | observed 2026-08-13     | allowed         | Local history contains credible single-task, loop, orchestration, and session-control shapes, while communication intentionally lacks durable Git/Orca evidence.                                | medium     | `source:observation:local-history`, `source:git:history`               |
| `claim:project-mode:completion-gap`   | supervised smoke/audit | observation    | coordinator, adapter owner       | runtime observation | advisory    | observed 2026-08-13     | allowed         | Worker start or Task/PR completion can diverge from structured result delivery and terminal/resource settlement; completion needs separate convergence evidence.                                | high       | `source:observation:local-history`, `source:knowledge:post-completion` |
| `claim:project-mode:change-procedure` | project composition    | procedure      | loop/orchestration owner         | owner source        | normative   | current                 | owner-only      | A material new instruction freezes affected mutation, maps dependency impact, checkpoints, publishes one successor revision, rebinds work, and fences stale fan-in.                             | high       | `source:common:objective-change`, `source:common:mode-operation`       |
| `claim:project-mode:recovery`         | project composition    | procedure      | recovery owner                   | owner source        | normative   | current                 | owner-only      | Recovery uses an explicit digest-bound checkpoint and safety checkpoint, preserves canonical history, and resumes only after source, ownership, validation, and lifecycle reconciliation.       | high       | `source:common:recovery`, `source:project:agent-workflow`              |
| `claim:project-mode:admission`        | project composition    | procedure      | writer, coordinator, validator   | project governance  | normative   | current                 | owner-only      | Before material execution or transition, bind the instruction to exact catalog, worktree/Git, phase, authority, completion, and settlement evidence; a report-only candidate is not permission. | high       | `source:common:instruction-admission`, `source:project:agent-workflow` |
| `claim:project-mode:routing`          | project composition    | procedure      | classifier, planner, coordinator | project governance  | normative   | current                 | owner-only      | Classify broad work from multiple structural and readiness facts, select mode before architecture, and never let purpose or a composite indicator override a blocker.                           | high       | `source:common:routing-policy`, `source:knowledge:routing`             |

## Sources And Provenance

| Source ID                             | Authority           | Locator                                                                                                                                                                              | Revision or observation                           | Supports                                           | Limitations                                                                |
| ------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------- |
| `source:project:agent-workflow`       | owner-document      | [Agent workflow](../../operations/agent-workflow.md)                                                                                                                                 | current branch revision                           | context, plans, worktree, validation, delivery     | requires fresh live state                                                  |
| `source:project:engineering-model`    | owner-document      | [Engineering operating model](../../architecture/engineering-operating-model.md)                                                                                                     | current branch revision                           | tradeoff and evidence expectations                 | decision support, not runtime authority                                    |
| `source:common:mode-operation`        | owner-document      | [AI execution mode operation governance](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)                                                        | operation catalog v1                              | selection, context, tools, transitions, recovery   | report-only                                                                |
| `source:common:routing-policy`        | owner-document      | [AI execution routing policy catalog](../../../artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json) | routing catalog v1                                | routing dimensions, profiles, blockers, indicators | report-only; no authority or runtime activation                            |
| `source:common:pre-route`             | owner-document      | [Pre-route workflow resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)                                                                          | current branch revision                           | agent architecture evidence                        | selection does not prove activation                                        |
| `source:common:objective-change`      | owner-document      | [Work objective change contract](../../../artifacts/agent-loop/work/active-work-change-impact/contract.md)                                                                           | current branch revision                           | revision delivery, acknowledgement, convergence    | requires accepted successor authority                                      |
| `source:common:recovery`              | owner-document      | [Work history, checkpoint, and recovery contract](../../../artifacts/agent-loop/work/session-handoff-resume/work-history-checkpoint-recovery-contract.md)                            | current branch revision                           | checkpoint and non-destructive recovery            | live recovery mutation remains separately authorized                       |
| `source:common:instruction-admission` | owner-document      | [Instruction execution admission contract](../../../artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)                                    | v1 report-only contract                           | instruction/worktree/phase/completion cross-check  | cannot grant authority, accept output, or enforce execution                |
| `source:runtime:shape`                | owner-document      | `apps/components/core-domain/agent-runtime/domain/execution-routing/operating-shape-selection-policy.ts`                                                                             | repository baseline 95c0e126                      | structural precedence and missing context          | source behavior, not proof of deployed runtime                             |
| `source:runtime:mode-policy`          | owner-document      | `apps/components/core-domain/agent-runtime/domain/execution-mode/runtime-mode-policy.ts`                                                                                             | repository baseline 95c0e126                      | legacy budgets and capabilities                    | explicitly compatibility policy                                            |
| `source:knowledge:mode-operation`     | owner-document      | [Reusable AI execution mode operation](../../../artifacts/knowledge/operations/ai-execution-mode-operation.md)                                                                       | ai-execution-mode-operation/v2                    | portable procedure                                 | must be composed with project sources                                      |
| `source:knowledge:routing`            | owner-document      | [AI execution routing decision intelligence](../../../artifacts/knowledge/operations/ai-execution-routing-decision-intelligence.md)                                                  | routing-decision-intelligence/v1                  | multi-dimensional routing and evaluation           | project thresholds and live readiness remain separate                      |
| `source:knowledge:codex`              | runtime-observation | [Codex CLI capability profile](../../../artifacts/knowledge/tools/codex-cli-capability-profile.md)                                                                                   | Codex CLI 0.147.0 observation                     | Codex commands, freshness, session boundary        | local version observation                                                  |
| `source:knowledge:orca`               | runtime-observation | [Orca CLI capability profile](../../../artifacts/knowledge/tools/orca-cli-capability-profile.md)                                                                                     | Orca 1.4.180 observation                          | Orca worktree, terminal, orchestration surface     | environment capability can differ                                          |
| `source:knowledge:post-completion`    | owner-document      | [Post-completion reconciliation](../../../artifacts/knowledge/operations/post-completion-reconciliation.md)                                                                          | current content revision                          | independent completion axes                        | portable procedure                                                         |
| `source:project:plan`                 | work-item           | [Selected six-mode engineering operation roadmap](../../plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md)                               | roadmap revision 4                                | active phase order and execution-contract routing  | planning context, not reusable runtime authority                           |
| `source:project:historical-plan`      | historical input    | [Historical AI execution mode operation plan](../../plan/agent-runtime/ai-execution-mode-operation/README.md)                                                                        | historical plan commit 32148a6                    | predecessor context only                           | not the selected plan or execution authority                               |
| `source:observation:local-history`    | runtime-observation | sanitized metadata-only Orca/Codex/Git/worktree inventory                                                                                                                            | observed 2026-08-13                               | population and failure examples                    | counts are a dated snapshot; no content bodies or mutable handles retained |
| `source:git:history`                  | runtime-observation | repository commit summaries and branch/worktree topology                                                                                                                             | observed at baseline 95c0e126 plus all local refs | example work shapes                                | commit messages are signals, not sufficient mode or acceptance evidence    |

## Reusable Knowledge Inputs

| Stable ID                                                         | Revision                         | Selected claims/use                                                 | Applicability                                                   |
| ----------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------- |
| `knowledge:operation:ai-execution-mode-operation`                 | `ai-execution-mode-operation/v2` | structural selection, admission, context, pattern, change, recovery | selected as portable procedure                                  |
| `knowledge:operation:ai-execution-routing-decision-intelligence`  | `v1`                             | routing dimensions, blockers, agent-pattern criteria, indicators    | selected for broad work and architecture routing                |
| `knowledge:operation:agent-workflow-pattern-selection-evaluation` | current                          | distinct activation evidence and five outcome states                | selected for architecture choice                                |
| `knowledge:operation:task-context-knowledge-reuse`                | current                          | bounded, claim-level context composition                            | selected for non-communication context                          |
| `knowledge:operation:event-driven-orchestration`                  | current                          | event wait, progress, fallback                                      | selected for orchestration supervision                          |
| `knowledge:operation:post-completion-reconciliation`              | current                          | independent completion axes                                         | selected for fan-in and close                                   |
| `knowledge:tool:orca-cli`                                         | observed Orca 1.4.180            | worktree, terminal, and orchestration families                      | selected only when Orca is the actual execution surface         |
| `knowledge:tool:codex-cli`                                        | observed Codex CLI 0.147.0       | exec, JSONL, workspace, and resume families                         | selected only when Codex is the actual execution surface        |
| `knowledge:tool:git`                                              | observed Git 2.39.3              | history, worktree, diff, commit, and recovery boundary              | selected for repository state; delivery needs provider evidence |

Excluded by default: full knowledge stores, stale plans, unselected work-item
research, unrestricted session records, and tool output unrelated to the
active mode. Add them only with an explicit applicability decision.

## Selection And Transformation

The local calibration used counts, branch/worktree metadata, commit summaries,
and first-record session metadata needed to associate a session with this
repository. It excluded instruction bodies, model reasoning, terminal text,
credentials, absolute paths, and mutable runtime handles from this durable
view. Counts were aggregated before publication; individual identifiers are
retained only in the live execution boundary when operationally necessary.

The dated snapshot observed 40 Orca Runs, 42 Orca-managed worktrees, and 857
Codex session files, of which 559 were associated with this repository. These
are a calibration population, not a productivity measure, completion count, or
denominator for acceptance.

## Local-History Mode Calibration

| Mode              | Credible local shape                                                                                                     | Classification boundary                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `communication`   | direct explanations leave no required Git, Orca, or session artifact                                                     | absence from durable history is expected and is not proof that communication occurred                         |
| `investigation`   | source/history/worktree/runtime audits that report findings without writes                                               | a proposed fix remains investigation; any implementation request triggers reassessment                        |
| `single_task`     | bounded fixes such as null SQLite binding rejection, local-smoke target-port binding, or persistent-credential disabling | one primary output and focused validation; a small commit alone is only a signal                              |
| `loop`            | checkpoint/recovery, model-cost routing, or reporting platform work divided into bounded revisions/phases                | each executable phase needs its own plan; several material contributions with fan-in promote to orchestration |
| `orchestration`   | reporting PostgreSQL lanes, event-driven supervision, recovery-graph lanes, or this task's supervised completion smoke   | requires more than one contribution unit, aggregation, dependency shape, and lifecycle/resource settlement    |
| `session_control` | session handoff/resume, checkpoint acceptance, recovery, or one named terminal/session observation                       | requires an explicit selected session; mutation needs expected revision and never inherits source authority   |

Examples are calibration evidence only. Reclassify each new request from its
current facts.

## Objective Mode Selection

Evaluate in this order. An incomplete higher-precedence row returns missing
context instead of silently falling through.

| Order | Mode              | Complete when                                                                                   | Required missing-context response                     |
| ----- | ----------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1     | `session_control` | a session action and explicit session ref exist; mutating action also has expected revision     | require session ref or expected revision              |
| 2     | `orchestration`   | contribution-unit count is greater than one, aggregation is required, and dependency ref exists | require aggregation rule or dependency shape          |
| 3     | `loop`            | checkpoint/iteration/multi-phase signal, bounded phase or revision count, and stop condition    | require bound or stop condition                       |
| 4     | `single_task`     | one primary task-boundary ref and output-contract ref exist                                     | require boundary or output contract                   |
| 5     | `investigation`   | evidence-backed inspection and explicit `mutationIntent: none`                                  | require mutation intent or rescope requested mutation |
| 6     | `communication`   | a direct response needs neither execution state nor effect and no higher signal exists          | require an eligible executable shape                  |

Do not use branch names, commit counts, role labels, terminal counts, model
strength, or the words “loop” and “orchestrate” as sufficient evidence.

## Broad Work Routing View

Work purpose is a retrieval and intake cue, not a sufficient mode decision.
Normalize effect, output, time, contribution/dependency, uncertainty, novelty,
risk, reversibility, validation independence, context partitionability, and
capability/lifecycle readiness before applying the structural table above.

| Work category      | Project routing questions                                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| explain/research   | Does the answer need current evidence, several source families, contradiction review, or independent synthesis?                  |
| diagnose/validate  | Is the boundary read-only, is repair requested, can validation be independent, and is bounded revision required?                 |
| plan/design        | Is one artifact sufficient, or do review lanes, prototypes, phases, or multiple decision owners need aggregation?                |
| implement/refactor | How many write owners and semantic domains exist, what behavior is invariant, and is work iterative or dependency-ordered?       |
| integrate/deliver  | How many accepted contributions and external effects exist, who owns the target, and what reconciliation proves delivery?        |
| monitor/recover    | Is this one observation, a bounded recurring loop, several resources, or mutation of one explicitly selected session/checkpoint? |

Unknown authority/owner, unresolved material source conflict, unverified
required capability/lifecycle behavior, unapproved irreversible effect, or an
unresolved privacy/security boundary stops routing. No total score offsets
these conditions.

## Required Context, Plans, And Architecture By Mode

| Mode              | Required project material                                                                                                                                      | Compatible architecture and current consequence                                                                                     | Exit evidence                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `communication`   | user request only; cite a current source if making a changeable factual claim                                                                                  | direct response; no agent architecture is claimed without ordered stages and handoff                                                | bounded response                                                                                                                |
| `investigation`   | relevant owner docs, affected source/test, selected reusable knowledge and project reference, target revision, exclusions, freshness, mutation intent          | coordinator pipeline; fan-out/expert selection is report-only and material workers require orchestration                            | sourced findings, uncertainty, unknowns, and no mutation                                                                        |
| `single_task`     | investigation set plus task/output refs, exact paths and semantic domains, focused checks; select a plan for material/multi-file/public-boundary mutation      | one-owner pipeline; one bounded specialist route or generator-validator cycle; multiple material outputs promote                    | output, focused validation, effect receipts, diff, and residual risk                                                            |
| `loop`            | selected roadmap plus one plan per executable phase, mutable phase state outside docs/plan, checkpoint/revision digest, budgets and stop conditions            | local checkpointed pipeline; bounded generator-validator; multi-assignment fan-in promotes to orchestration                         | revision-bound phase acceptance, satisfied stop condition, checkpoint/delivery reconciliation                                   |
| `orchestration`   | loop material plus dependency DAG, lane contracts, context capsules, worker cap, integration/fan-in/interrupt/settlement policies, completion-capability smoke | any registered pattern only with distinct evidence; Orca preferred for supervised DAG; Codex/local fallback must preserve contracts | every output classified, exact candidate validated, integration/delivery acknowledged, resources settled or explicitly retained |
| `session_control` | explicit session/action/current revision, expected revision for mutation, owner policy, checkpoint/causation, suspended primary mode and result evidence       | one-session pipeline; multi-session aggregation is orchestration; session action never widens source scope                          | selected action reconciled and primary mode explicitly resumed or closed                                                        |

For domain/service/adapter work, also read the current module boundary map,
project structure, module operating model, and affected nested `AGENTS.md`.
For broad source changes, run package-scoped checks first and then repository
typecheck and fitness when module boundaries are crossed.

## Agent Architecture Activation

Use [Pre-route workflow resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
to prove the pattern rather than infer it from role names:

- `pipeline`: two or more ordered stages with explicit handoff;
- `fan_out_fan_in`: independent static lanes plus one aggregation contract;
- `expert_pool`: an explicit capability-based routing decision;
- `generator_validator`: separate production and criterion-bound validation
  with a bounded revision policy;
- `supervisor`: assignments discovered during runtime with a cap, routing
  policy, progress rules, and stop condition;
- `hierarchical_delegation`: at least two ownership levels, local synthesis,
  bounded fan-out, and a global fan-in contract.

Record `selected`, `activated`, `completed`, `accepted`, and `converged`
separately. An Orca parent/child relation, Codex session, role name, or several
terminals does not prove a pattern.

Choose architecture after the mode. Compare dependency order, lane
independence, context partitionability, evidence diversity, validation
separability, aggregation readiness, dynamic discovery, ownership levels,
coordination overhead, and live capability/lifecycle readiness. Use the
simplest compatible candidate and record why other candidates were rejected.

For Collab, material `fan_out_fan_in`, `supervisor`, or hierarchical execution
operates as orchestration even when the underlying work purpose is research,
validation, implementation, or recovery. A current adapter smoke must prove
placement, acknowledgement, output delivery, structured completion, Dispatch
closure, terminal disposition, and resource settlement before activation.

## Routing Indicators And Optimization

Preserve component observations for mode evidence coverage, escalation
pressure, context sufficiency, parallelization readiness, coordination
overhead, evidence/validation independence, lifecycle convergence risk,
recovery complexity, routing stability, and outcome quality. These indicators
support three practical views:

- a candidate matrix that explains eligible, incomplete, selected, and rejected
  modes/patterns;
- a benefit/cost view that compares critical-path savings against duplicated
  context, handoffs, fan-in, waits, and settlement;
- a feedback view that joins the original decision revision to acceptance,
  rework, false routing, and residual risk.

Gather discriminating owner evidence first, package shared immutable context
once, parallelize only independent lanes with a named fan-in owner, and rerun
only invalidated checks after a bounded revision. Repeated unchanged blockers
close equivalent dispatches and route to replan, adapter change, or a decision.

## Mode-Specific Command Capability Recipes

These commands are discovery and execution surfaces, not permission grants.
Resolve exact targets immediately before use and keep mutable selectors out of
durable reference pages.

### Communication

No project command is required. Repository or runtime inspection changes the
shape to at least `investigation`.

### Investigation

```sh
rg --files
rg -n '<term>' <selected-paths>
git status --short --branch
git log --all --oneline --decorate --date-order -n <limit>
git worktree list --porcelain
orca status --json
orca worktree list --limit <limit> --json
orca worktree ps --limit <limit> --json
orca orchestration run-list --limit <limit> --json
```

Read source before generated output. For Codex-history calibration, use only
purpose-minimal metadata and aggregate before publication; unrestricted session
content is not a routine project knowledge source.

### Single Task

Use explicit paths and the narrowest package checks:

```sh
git diff -- <owned-paths>
npm --prefix <package-path> run typecheck
npm --prefix <package-path> test
npm --prefix <package-path> run build
git diff --check
```

Run `npm run typecheck` and `npm run fitness` when the accepted blast radius
crosses module boundaries. Commit only reviewed owned paths; commit existence
does not prove delivery or acceptance.

### Loop

```sh
python3 artifacts/agent-loop/document/plan-execution-readiness/scripts/review_plan_readiness.py <selected-plan> --format json
python3 artifacts/agent-loop/work/session-handoff-resume/scripts/check_work_history_contract.py
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/worktree_settlement.py --input <snapshot.json> --format json
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/shared_worktree_preflight.py --input <assignment.json> --format json
python3 artifacts/agent-loop/work/active-work-change-impact/scripts/active_work_change_impact.py --input <change.json> --format json
```

The plan-readiness and worktree tools are report-only. A digest-bound transition
record, not a roadmap row or Run-wide Task count, advances a phase.

### Orchestration

Start with a bounded lane decision and then smoke-test the exact worker path:

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/scripts/bounded_lane_planner.py --input <lane-input.json> --output <lane-decision.json>
orca orchestration run-create --objective '<objective>' --json
orca orchestration task-create --run <run-id> --task-title '<title>' --spec '<bounded-output-contract>' --deps '<json-array>' --json
orca orchestration worker-start --run <run-id> --task <task-id> --worktree <exact-selector> --agent codex --json
orca orchestration send --run <run-id> --subject '<completion-summary>' --type worker_done --task-id <task-id> --dispatch-id <dispatch-id> --outcome <succeeded-or-failed> --report-path <path> --json
orca orchestration check --run <run-id> --wait --types worker_done,escalation --timeout-ms <bounded-ms> --json
orca orchestration check --run <run-id> --ack <delivery-id> --unread --json
orca orchestration worker-read --dispatch <dispatch-id> --cursor <cursor> --limit <limit> --json
orca orchestration worker-list --run <run-id> --json
orca orchestration worker-release --dispatch <dispatch-id> --json
```

Process and acknowledge one delivery batch before the next wait. A worker-start
receipt, process exit, terminal text, or Task update cannot substitute for the
required structured completion and validation. If the smoke cannot deliver
completion, do not create an equivalent worker wave. Replan to one coordinator
only when one owner can preserve the accepted scope and output contract;
otherwise use an alternate adapter or stop.

### Session Control

```sh
orca terminal list --worktree <exact-selector> --json
orca terminal read --terminal <fresh-handle> --cursor <cursor> --limit <limit> --json
orca terminal wait --terminal <fresh-handle> --for tui-idle --timeout-ms <bounded-ms> --json
orca terminal send --terminal <fresh-handle> --text '<bounded-input>' --enter --json
codex resume <session-id>
codex resume --last
codex resume --all
codex resume --include-non-interactive
codex exec resume <session-id>
```

Prefer explicit session IDs. Verify cwd before `--last`; `--all` changes the
discovery boundary. Sending input, interrupting, retrying, stopping, releasing,
or recovering is a mutation and requires the current expected revision and
owner policy.

## Project Instruction Admission Procedure

Use the report-only admission contract before a material source edit, writer
wave, or phase transition, and again after execution when completion or
settlement is claimed.

1. Create the packet only in an approved runtime-local evidence boundary. Bind
   a sanitized instruction digest/revision and the current operation-catalog
   digest; do not copy the raw prompt or transcript. For mutating work, compose
   an independently evidenced `issue-execution-intake/v2` record with an
   `execute_now` decision. The admission checker validates that supplied
   binding; it does not derive readiness or grant effect authority.
2. Record requested and observed Task Root/worktree/HEAD/tree separately. Any
   mismatch fences execution.
3. Bind current owner-source capability and effect-authority evidence. A
   report-only packet or self-report cannot be the authority source.
4. For loop/orchestration, bind roadmap source plan/revision separately from
   source-phase and canonical-phase projections, then bind the checkpoint,
   predecessor disposition, and stage-appropriate contiguous transition chain
   with non-reused snapshots and phase/revision/state endpoints. Require a
   non-empty chain for `phase_transition` or a changed source-phase/canonical-
   phase ID, state, revision, or digest; allow an empty chain only for
   same-projection `pre_execution` with an explicit not-applicable predecessor.
   Compare the phase projections, not the roadmap record, for change; roadmap
   and phase revision numbers need not be equal, and each matches its own owner.
5. Resolve every owner, capability, plan, checkpoint, transition, snapshot,
   validation, completion, and settlement reference through a unique, fresh,
   role-appropriate evidence-index entry, including exact digest equality when
   the referencing record supplies a digest.
6. Preserve assignment acknowledgement, output delivery, validation,
   `worker_done` or other completion signal, Dispatch completion, release, and
   every resource settlement as separate axes.
7. Apply the same exact-target, single-writer, bounded workspace, and effect-
   authority rules to `single_task`, `loop`, and `orchestration`. Pre-execution
   forbids current completed, released, or retained resources. It permits a
   distinguishable `pre_existing` retained resource only when an independently
   evidenced retention owner, sanitized reason, wake condition, and settlement
   receipt all resolve; every other pre-existing settlement state is fenced.
8. Run:

   ```sh
   node artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/scripts/check_instruction_execution_admission.cjs --input <packet.json> --json
   ```

9. Treat `report_only_candidate` as input to the owning runtime decision,
   `require_context` as a closed pre-execution boundary, `not_admitted` as a
   fence, and `legacy_unverified` as backward-compatible evidence without v1
   verification. None authorizes an effect or phase transition.

Re-run after worktree, HEAD/tree, catalog, phase, authority, assignment,
completion, or resource state changes. The tracked example uses only synthetic
opaque refs; exact mutable selectors stay in runtime memory.

## Reassessment And New Instructions

The primary promotion ladder is:

```text
communication -> investigation -> single_task -> loop -> orchestration
```

`session_control` suspends and later resumes a named primary mode.

Mode promotion is a structural transition, not deployment or control-strength
activation. Use the
[AI Execution Mode Transition Contract](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-transition/contract.md)
to bind the current mode/state revision, selected target, complete adjacent
path, required context/plan/capability/authority/admission/settlement guards,
and a separate observed-state receipt. Existing catalog `transitionTargets`
are reassessment candidates, not atomic effect edges. `session_control`
resumes its saved primary mode before any separate reclassification.

For a new instruction during `loop` or `orchestration`:

1. freeze new affected mutation and snapshot objective/plan revision, target
   HEAD/tree, dirty paths, assignments, dependencies, governing digests,
   validation, resources, and external effects;
2. map direct and transitive impact across paths, semantic conflict domains,
   contracts, consumers, fan-in, delivery, and rollback;
3. classify each active contribution as unaffected, adaptable, replan-required,
   invalidated, or blocked and obtain owner acknowledgements;
4. preserve every contribution and create a safety checkpoint for affected
   lanes;
5. route a material scope/acceptance change through the required decision and
   publish exactly one successor objective and plan revision;
6. deliver revision-bound change envelopes; distinguish delivery,
   acknowledgement, and application;
7. rebind or fence affected assignments, invalidate only dependent validation,
   and keep downstream fan-in closed until affected revisions converge;
8. rerun plan readiness, worktree settlement, shared-worktree preflight, and
   completion-capability smoke before resuming.

Do not retrofit mutable status into the historical plan. The successor phase
document and digest-bound transition record preserve the causal change.

## Checkpoint, Rollback, And Recovery

Rollback means a controlled transition to accepted state, never deletion or
rewriting of canonical history. Before recovery, resolve one explicit session,
checkpoint digest, event position, Projection revision, Git HEAD/tree, dirty
manifest, ownership, validation, and external-effect snapshot, then create a
safety checkpoint.

Choose exactly one accepted action:

- `resume`: keep owned source and refresh derived/runtime state;
- `restore_owned_paths`: restore only explicit digest-bound owned resources;
- `fork_from_checkpoint`: preserve the current workspace and create an isolated
  continuation from the accepted anchor.

Stop on an uncontained failure, stale checkpoint, unknown owner, wrong target
base, or unreconciled external effect. Never use broad destructive reset or
cleanup as a settlement shortcut. Rerun only invalidated validation, increment
the recovery epoch, and resume after canonical, runtime, worktree, ownership,
and resource state agree.

## Current Limitations And Remedies

| Limitation                                                                                       | Consequence                                                   | Remedy                                                                                                               |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| mode, branch, role, or pattern labels are easy to mistake for evidence                           | wrong mode, implicit authority, or false activation           | require structural selection facts and pattern-specific outputs                                                      |
| common pattern compatibility is broader than legacy runtime mode capability/budgets              | investigation/single-task/loop may appear multi-agent capable | keep selection report-only or promote actual fan-in to orchestration; verify effective envelope                      |
| a worker can start without a reliable structured completion path                                 | idle/stuck terminal and missing `worker_done`                 | smoke-test placement, input, result, and completion before material fan-out; use bounded fallback                    |
| Task/Dispatch/PR completion can diverge from terminal, worktree, contribution, or resource state | false close or unreleasable retained resources                | reconcile each lifecycle axis and explicitly retain unresolved resources                                             |
| Orca lineage or a remote name can disagree with the actual Git base/target                       | valid work on the wrong base or unsafe delivery               | resolve full Git base, push URL, PR repo/base, and provider head independently                                       |
| communication intentionally leaves little durable state                                          | local history undercounts the mode                            | evaluate communication at request/response time; do not infer it from artifact absence                               |
| session metadata can expose task-sensitive context                                               | privacy leak and oversized context                            | whitelist minimal metadata, aggregate, sanitize, and keep content access in a separately authorized investigation    |
| equivalent retries after an unchanged blocker create more Tasks and retained workers             | resource growth without progress                              | fingerprint the blocker; after repeated no-progress checkpoints, replan, change adapter, ask for a decision, or stop |
| report-only admission is mistaken for runtime permission                                         | unauthorized effect or false phase advance                    | keep `authorityEffect: none`, source authority separately, and require the owning runtime decision                   |
| work purpose or one score is treated as the mode decision                                        | broad categories collapse into an unsafe or inefficient route | preserve routing dimensions and non-compensatory blockers; select the structural mode before architecture            |
| parallelism is selected without independence or lifecycle evidence                               | duplicate work, write conflicts, or unsettled resources       | compare partitionability, aggregation, coordination cost, and completion-capability smoke before activation          |

The 2026-08-13 supervised smoke reproduced a concrete completion-capability
gap: worker placement succeeded, structured completion did not arrive within
two bounded waits, the worker was fenced, and release remained unavailable
because dispatch state was inactive. The accepted response was
`execute_coordinator_only`, not another equivalent worker. This observation is
evidence for the fallback policy, not a general claim that Orca always fails.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `coordinator implementation owner and repository-governance reviewer`
- Method: `owner-source review, mode/runtime source comparison, metadata-only local-history calibration, exact CLI help observation, supervised completion smoke, and report-only contract checks`
- Residual uncertainty: `runtime adoption of the new operation catalog is not implemented; local counts and CLI behavior change over time`

## Evaluation And Feedback

Evaluate each use by selection completeness, missing-context accuracy,
knowledge/source applicability, plan readiness, pattern activation evidence,
validation locality, accepted outcome, lifecycle convergence, and privacy.
Record false positives where the profile promotes unnecessarily and false
negatives where material fan-in or iteration was missed. Feed reusable
corrections through a knowledge change set and project-only corrections through
this page's publication owner. Enforcement requires shadow comparison,
runtime parity, owner acceptance, migration, and rollback evidence.

## Execution-context Boundary

The coordinator may derive `execution-context/v1` from a digest-bound
Projection of selected claims in this page and its sources. It may compress
examples, command commentary, and unaffected mode rows, but must retain the
objective, exclusions, target revision, governing sources, mode predicate,
architecture evidence, capability decisions, output/validation, stop/fallback,
unknowns, and recovery boundary. Mutable worktree/session selectors, current
assignments, expected revisions, acknowledgements, dirty manifests, and effect
receipts belong in the approved runtime-memory or work-item boundary and must
not be persisted here.

## Relationships

- [AI execution mode operation governance](../../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)
- [AI execution mode operation catalog](../../../artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode-operation.policy.json)
- [AI execution routing policy catalog](../../../artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json)
- [Instruction execution admission contract](../../../artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)
- [Pre-route workflow resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Reusable AI execution mode operation](../../../artifacts/knowledge/operations/ai-execution-mode-operation.md)
- [AI execution routing decision intelligence](../../../artifacts/knowledge/operations/ai-execution-routing-decision-intelligence.md)
- [Project knowledge context operation](../systems/project-knowledge-context-operation.md)
- [Runtime context admission and lifecycle convergence](runtime-context-admission-and-lifecycle-convergence.md)
- [Selected six-mode engineering operation roadmap](../../plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md)
- [Selected Phase 1 execution contract](../../plan/agent-operation/six-mode-engineering-operation/phases/phase-1-contract-and-artifact-responsibility-hardening.md)
- [Historical predecessor plan](../../plan/agent-runtime/ai-execution-mode-operation/README.md)

## Retrieval Cues

`6개 모드`, `communication`, `investigation`, `single_task`, `loop`,
`orchestration`, `session_control`, `Orca worktree`, `Codex resume`, `모드 선택
기준`, `에이전트 아키텍처`, `새 지시`, `계획 변경`, `checkpoint`, `rollback`,
`worker_done`, `retained resource`, `wrong Git base`.
`instruction execution admission`, `report_only_candidate`, `require_context`,
`not_admitted`, `legacy_unverified`, `catalog digest`, `worktree mismatch`,
`Dispatch completion`, `resource settlement`.
`broad work category`, `routing dimension`, `mode evidence coverage`,
`parallelization readiness`, `coordination overhead`, `routing stability`,
`recovery complexity`, `agent architecture routing`.

## Unknowns And Conflicts

The common operation catalog is report-only and the source runtime has not yet
consumed it as an effective profile. The portable pattern catalog therefore
remains broader than some legacy mode budgets. This page intentionally resolves
the operational mismatch by promotion or fallback, but it cannot prove an
installed adapter honors the policy until a fresh smoke and effective-envelope
receipt exist.

Historical Orca and Codex observations are incomplete representations of human
communication and off-runtime work. Commit summaries can misstate scope, and
session/worktree counts change. Use the snapshot only to calibrate criteria,
never to rank agents or claim full coverage.

## Invalidation And Refresh

Refresh after changes to `AGENTS.md`, selected project/module operating models,
execution mode/operation catalogs, source runtime mode policies, pre-route
patterns, routing-policy catalog, knowledge contracts,
checkpoint/objective-change contracts, Orca or
Codex versions, worktree/branch governance, or repeated selection/completion
incidents. Refresh this page when the admission schema, checker semantics,
target identity, completion-signal, or settlement model changes. Re-observe
exact CLI help and live runtime state before a material mutation.

## Non-Authority Boundary

This page cannot select project priority, approve a plan or acceptance change,
grant file/tool/session/provider authority, dispatch an agent, mutate a
worktree, commit or integrate source, publish externally, release a resource,
perform destructive recovery, or mark a task complete.

## Change History

- 2026-08-14: Revision v3 added broad-work routing dimensions,
  non-compensatory blockers, mode-before-architecture selection, component
  indicators, and optimization/feedback views.
- 2026-08-13: Revision v2 added the project instruction-admission procedure,
  decision/authority limitations, relationships, retrieval cues, and refresh
  triggers.
- 2026-08-13: Composed the six-mode operation model with project sources,
  source-runtime compatibility, local Orca/Codex/Git/worktree calibration,
  command capability recipes, mid-work replan, and checkpoint recovery.

# Visual Parity Loop Quality Improvement Plan

## Purpose

This file is the reusable operating index for quality-improvement loops in `resources/plan/observer/visual-design-loop/`.

Keep this document small. Target-specific evidence, completed loop history, screenshots, and detailed mismatch lists belong in queues, registers, audits, and browser-review artifacts.

## Source Of Truth

Use the observer loop contract in `../README.md`.

The active queue owns the current work:

- current loop id;
- objective;
- target artifact;
- current artifact;
- validation profile;
- terminal states;
- owner and write scope;
- next handoff.

Current active queue:

- `option-e-restart-queue.md`

This plan must not maintain a competing current step.

## Core Four-Step Flow

Every quality-improvement loop follows these steps.

| Step | Purpose | Stage Route | Durable Artifact |
|---|---|---|---|
| 1. Target UI/output parity | identify where current output differs from the active target and make information/output mismatches terminal | brief, direction synthesis, component extraction, implementation handoff, quality improvement | active queue, information parity register, gap register |
| 2. Design difference classification | identify design-element differences and decide which loop stage owns the adjustment | design system, layout, components, browser review, quality improvement | `design-difference-step-routing-guide.md`, active queue |
| 3. Subagent/parallel execution | use bounded subagents or parallel tasks after mismatch route and write scope are clear | selected by Step 2 | subagent notes, assigned patch, validation output |
| 4. Completed-work review | inspect completed work; if target state is not reached, classify the cause and improve the next loop strategy | quality improvement, browser review, active queue | active queue handoff, visual audit, validation report |

Do not start Step 4 until Step 2 has routed the selected mismatches to a stage and artifact.

## Step 1. Target UI/Output Parity

Goal: the current UI must communicate the same information, actions, and intent as the active target before visual-only styling is claimed complete.

Required inputs:

- active target artifact from the queue;
- latest rendered screenshot or current artifact;
- information parity register or gap register;
- component/information audit when the current screen appears layout-close but design-system or displayed-information differences remain;
- current app/source evidence when data availability matters.

When the current UI can render multiple operational states, Step 1 must name the compared state before judging parity. Include:

- workspace path or project scope used for the render;
- data mode, such as live socket, local workspace analysis, imported report, or empty state;
- required user action before capture, such as `Analyze Workspace`;
- whether disconnected/live status is intentional, equivalent, accepted, or data-blocked.

Step 1 output:

- each selected information/output mismatch is `closed`, `matched`, `equivalent`, `accepted`, `data-blocked`, `deferred`, `blocked`, or `needs-decision`;
- accepted or data-blocked differences have rationale;
- the active queue states whether visual-only work may proceed.

For Option E desktop work, use `../02-design-system/component-foundation/option-e-component-information-audit.md` when differences involve component anatomy, design tokens, visible metric values, table counts, architecture signals, evidence event kinds, status-strip labels, or live/local capture state.

When the mismatch is specifically about font rhythm, displayed information categories, or where information appears inside a component, use `../02-design-system/component-foundation/option-e-information-and-typography-contract.md` before routing the work as visual polish. The contract defines typography roles, component information slots, and validation requirements that can pass even when live/local values differ from target fixture values.

## Step 2. Design Difference Classification

Canonical guide:

- `design-difference-step-routing-guide.md`

Step 2 decides which loop stage owns each remaining design difference.

Use this compact routing summary:

| Difference | Route First To | Typical Adjustment |
|---|---|---|
| required information or product intent differs | brief / implementation handoff | requirement, data contract, accepted deviation |
| target direction is ambiguous or changed | style directions / direction synthesis | target clarification |
| repeated typography, color, density, status, or primitive drift | design system | token or primitive rule |
| shell, first viewport, grid, responsive order, or page proportion differs | layout | shell/grid/region geometry |
| component anatomy, state, or repeated region behavior differs | component extraction / components | component contract or local implementation |
| screenshot differs but contracts appear correct | browser review | viewport, capture, or browser-specific check |
| validation passes despite visible drift | browser review / quality improvement | targeted invariant |
| loop repeats without getting closer | quality improvement | strategy change or blocker classification |

After geometry, information, and density are accounted for, Step 2 must still classify non-geometry visual parity differences. Do not discard these as polish when they affect product meaning, operational state, scan confidence, or component affordance.

| Non-Geometry Difference | Route First To | Typical Adjustment |
|---|---|---|
| live, idle, connected, disconnected, or local-analysis state reads differently from the target | brief / implementation handoff | state contract, accepted offline-mode deviation, or live-status copy and badge adjustment |
| focus, hover, pressed, disabled, or disclosure state appears in the comparison screenshot unintentionally | browser review / components | capture reset, deterministic state setup, focus-visible styling, or component state rule |
| icon affordances differ or text-only controls weaken recognition | component extraction / design system | icon inventory, control anatomy, nav/action primitive update |
| semantic color roles feel stronger, weaker, or different from the target even when layout matches | design system | danger/warning/success/info token tuning, background intensity, border emphasis |
| typography tone differs through weight, casing, label hierarchy, or mixed-language rhythm | design system / direction synthesis | type scale, weight, casing, localization tone, label hierarchy |
| chart rendering conveys a different analysis model despite similar data | components / implementation handoff | chart primitive, axis/tooltip/legend contract, selected-point behavior |
| panel surface, border, shadow, or background treatment changes the perceived hierarchy | design system / layout | surface token, border/shadow token, panel hierarchy rule |
| product identity or brand tone differs from target or selected direction notes | direction synthesis / brief | identity decision, accepted deviation, copy contract |

When a mismatch has both visual and data meaning, split it before assigning work. For example, a red `critical` runtime card may include design-token drift, component tone drift, and information-model drift. Route each part separately so a token patch does not hide a data contract mismatch.

Step 2 output:

- selected mismatch ids;
- routed stage;
- durable artifact to update;
- fix type;
- validation profile;
- owner and write scope.

## Step 3. Subagent And Parallel Execution

Use subagents only after Step 2 produces bounded work packets.

Allowed lanes:

| Lane | Task | Write Scope |
|---|---|---|
| reference explorer | extract target-region facts | none |
| current UI explorer | inspect screenshot, DOM, CSS, or rendered state | none |
| validation explorer | inspect missing checks or artifact drift | none or one assigned report section |
| documentation worker | update one approved queue/audit section | one markdown file |
| implementation worker | implement one isolated region/component slice | disjoint app files only |

Rules:

- no overlapping writes;
- no subagent decides accepted deviations;
- no subagent updates git state;
- main agent integrates final findings and runs or confirms validation;
- parallel validation must use isolated ports and artifact paths when it writes files.

## Step 4. Completed-Work Review

Review questions:

- Did the result move closer to the active target?
- Did the result preserve Step 1 information/output parity?
- Did the selected validation profile prove the intended requirement?
- Did the work introduce a neighboring layout, density, responsive, or content mismatch?
- Did the work introduce or leave unresolved non-geometry drift in state semantics, focus state, icons, color roles, typography tone, chart meaning, surface hierarchy, or product identity?
- Did subagent work reduce cycle time, or create coordination overhead?

If incomplete, classify one primary cause:

| Cause | Next Move |
|---|---|
| unclear target | mark `needs-decision`, accept, or approximate with rationale |
| data limitation | mark `data-blocked` or open view-model work |
| over-fragmented step | group related ids into one bounded packet |
| token drift | route back to design-system alignment |
| state-semantic drift | route back to Step 1 if meaning differs, or Step 2 component/design-system if only rendering differs |
| capture-state drift | update browser-review setup so focus, disclosure, scroll, and workspace/data mode are deterministic |
| component override | patch local component and update tuning log |
| validation blind spot | add targeted invariant before closure |
| subagent conflict | narrow ownership; make the next delegated task read-only |

Step 4 output:

- terminal state for selected mismatches;
- validation evidence or recorded failure;
- next queue handoff;
- strategy change when the previous attempt did not visibly improve the target.

## Required Files In This Folder

Keep these files because they support the four-step flow.

| File | Role |
|---|---|
| `visual-parity-loop-quality-plan.md` | reusable operating index |
| `design-difference-step-routing-guide.md` | reusable Step 2 routing contract |
| `option-e-restart-queue.md` | current active target-specific queue |
| `option-e-post-information-visual-refresh-queue.md` | closed post-information refresh evidence |
| `option-e-information-parity-register.md` | target-specific Step 1 register |
| `option-e-ui-gap-register.md` | closed visual/content gap register |
| `visual-parity-audit.md` | target-specific review evidence |
| `option-e-region-map.md` | target-specific region baseline |
| `option-e-visible-copy.md` | target-specific visible-copy baseline |
| `option-e-density-baseline.md` | target-specific density baseline |
| `option-e-color-roles.md` | target-specific color baseline |
| `option-e-tool-managed-component-comparison-plan.md` | target-specific custom-tool component comparison and splitting plan |

Closed loop evidence should live in registers, audits, tuning logs, and browser-review reports, not in separate policy queues.

## Removed From Active Policy

The following kinds of content should not live in this plan:

- completed loop history;
- external skill research notes;
- detailed target-region analysis;
- old five-loop or ten-loop execution schedules;
- target-specific copy tables;
- broad phase-by-phase implementation recipes;
- screenshots or validation transcripts;
- unresolved user questions that belong in the active queue.

When those details are still useful, keep them in a target-specific queue, register, audit, tuning log, or browser-review report.

## Guardrails

- Do not run open-ended polish loops.
- Do not claim visual completion while Step 1 has non-terminal information/output mismatches.
- Do not start Step 3 until Step 2 names stage, durable artifact, owner, and write scope.
- Do not start Step 4 until required evidence for the selected validation profile exists or the missing evidence is terminally classified.
- Do not let local CSS contradict design-system decisions without an accepted deviation.
- Do not create a new queue without a cap, validation profile, and terminal-state policy.
- Do not treat iconography, focus state, semantic color, typography tone, live/offline state, chart meaning, or surface hierarchy as cosmetic when they change how the target UI is understood.

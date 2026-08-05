# Loop Governance Finding Packet

## role

loop-governance-reviewer

## scope

Review the proposed design-editor conversational chat, AI variant comparison,
click/drag placement, and approval-gated source-promotion plan as a new
execution roadmap. Identify the document role, duplicate-plan risk, workflow
architecture, output and execution-provenance contracts, fan-in gates, stop
conditions, and validation required before the roadmap can govern
implementation.

This is a review-only packet. It does not authorize source changes, create the
roadmap, promote report-only findings, or modify historical `docs/plan/**`
documents.

## execution_provenance

- execution_mode: orca_orchestration
- executor: loop-governance-reviewer
- task_or_agent_ref: task `task_cc4263e1c813`, dispatch
  `ctx_2e212d55d865`
- started_at: 2026-07-27T02:21:31Z
- completed_at: 2026-07-27T02:28:00Z
- files_written:
  `.collab.artifact/plan-review/design-editor-conversational-variant-placement/10-loop-governance-finding-packet.md`
- provenance_check: `orca orchestration dispatch-show --task
task_cc4263e1c813 --json` verified the dispatched task, dispatch, worker
  terminal, and heartbeat

## evidence_inspected

- `AGENTS.md`
- `config/project-structure/module-boundary-map.mjs`
- `artifacts/loop-architecture/README.md`
- `artifacts/loop-architecture/core/loop-governance.md`
- `artifacts/loop-architecture/core/loop-execution-guardrails.md`
- `artifacts/loop-architecture/core/pre-route-workflow-resolution.md`
- `artifacts/loop-architecture/core/agent-composition-governance.md`
- `artifacts/loop-architecture/core/execution-provenance-governance.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/SKILL.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/references/plan-hooks.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/references/pre-route-workflow-plan-section.md`
- `docs/plan/design/README.md`
- `docs/plan/design/design-editor-functional-ui-ai-queue-plan.md`
- `docs/plan/design/design-editor-interactive-controls-enhancement-plan.md`
- `docs/plan/design/design-editor-element-edit-mode-plan.md`
- `docs/plan/design/frontend-design-loop-editor-development-plan.md`
- `docs/plan/design/tools-design-editor-mcp-integration-plan.md`
- existing finding-packet and fan-in shapes under
  `docs/plan/project-structure/package-manifest-contract/`

## accepted_findings

### Request classification and governance fit

- Classify this request as `next-slice planning` for a cross-capability
  `execution roadmap`, with report-only pre-route workflow resolution.
- The applicable governance layers are:
  - framework: loop document roles, evidence-first planning, output
    materialization, provenance, fan-in, and report-only-first rules;
  - team/workstream: design-editor preview, queue, placement, dynamic-data, and
    source-approval boundaries;
  - individual run: dispatched reviewer packets, synthesis decisions,
    validation evidence, and residual risk.
- Use report-only governance for the first roadmap run. Do not make packet
  presence, role execution, or source-promotion readiness a new hard repository
  gate until repeated evidence and lifecycle hardening justify it.

### Duplicate-plan risk and required document role

- Duplicate-plan risk is **high** if the new document restates feature
  contracts:
  - `design-editor-functional-ui-ai-queue-plan.md` already owns chat-first
    request intake, selected-target context, AI variant generation, preview,
    compare/accept/reject behavior, persistence, and the rule that acceptance
    is not source apply.
  - `design-editor-interactive-controls-enhancement-plan.md` already owns
    prompt-centered queue UX, layout/placement capability, drag/resize preview,
    source-candidate mapping, and approval-gated source planning.
  - `design-editor-element-edit-mode-plan.md` already owns click/select/edit
    interaction separation, overlay-driven drag/resize, layout-context strategy,
    reversible operations, source candidates, and approval-required patch
    proposals.
  - `frontend-design-loop-editor-development-plan.md` already describes the
    end-to-end request, batch, preview, source-apply, and validation loop.
- No same-named, narrow execution-roadmap document was found. A new document is
  justified only if it has one primary role: **Roadmap**.
- The roadmap should order capability delivery, dependency gates, execution
  waves, evidence outputs, and validation. It must not become another boundary,
  current-state, feature specification, checklist, work order, or daily status
  document.
- The roadmap should state that the existing `docs/plan/**` files are planning
  history and source evidence, not automatically current truth. It should name
  which specific contracts it adopts after reconciling them with current source
  and the module boundary map.
- Prefer the explicit name
  `design-editor-conversational-variant-placement-execution-roadmap.md`. If the
  coordinator selects another path, it should still declare `Document role:
Roadmap` near the top.
- Do not add separate chat, modal, placement, and source-promotion plans. Any
  newly discovered model change belongs in one bounded proposal or in the
  existing owning capability plan, not in another roadmap.
- Existing plans contain duplicated headings/phase blocks and pre-reorganization
  paths such as `tools/design-editor`. The roadmap must link to the owning
  sections rather than copy them, and must use current mapped paths such as
  `apps/tools/design-editor`, `apps/tools/agent-runtime-observer`, and
  `apps/components/supporting-domain/design-preview` after verifying actual
  ownership.

### Boundary and source-promotion invariant

- The design-editor tool may own conversational request intake, variant
  comparison state, preview decisions, placement interaction, reversible
  preview operations, source candidates, and source-planning evidence.
- It must not own permanent design truth, arbitrary DOM promotion, dynamic
  runtime content replacement, or ungated application-source mutation.
- Preserve this ordered promotion boundary:

  ```text
  prompt + selected promoted target
    -> bounded variant suggestions
    -> modal comparison decision
    -> click/drag reversible preview operation
    -> accepted preview review
    -> source candidate
    -> source plan/work packet and dry-run
    -> explicit coordinator approval
    -> bounded source apply
    -> post-apply validation and revert evidence
  ```

- Variant-modal selection means “selected for preview or source-planning
  review,” never “approved to write source.”
- Click selects or anchors a promoted editable target. Drag produces a
  reversible placement proposal constrained by measured layout context. Neither
  gesture directly writes source or promotes arbitrary DOM.
- Any source-promotion artifact must retain `sourceApplyAllowed: false` or the
  equivalent blocked state until the separate approval packet is explicitly
  accepted and verified.

### Phase, pattern, and output contracts

The roadmap should derive these phase candidates from current evidence and
record exact artifact paths before execution:

| Phase candidate                                | Evidence signal                                                                                         | Pattern contract                                                                       | Required output contract                                                                                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0. Current-state inventory and contract freeze | Ordered evidence handoff across historical plans, current source, boundary map, schemas, and smokes     | `pipeline` with nested `generator_validator`                                           | shared evidence packet; adopted/rejected contract table; current-path and public-surface inventory; baseline validation report                                |
| 1. Conversational request intake               | Produce, validate, revise a prompt bound to a promoted selected target                                  | `generator_validator` with ordered `pipeline` handoff                                  | request-intake contract; provider/unavailable-state decision; prompt provenance; persistence and dynamic-data safety evidence                                 |
| 2. AI variant modal comparison                 | Independent review across visual, operation, accessibility, runtime-data, and source-safety criteria    | `fan_out_fan_in` with nested `expert_pool`                                             | one bounded finding packet per criterion; comparable variant matrix; accepted/rejected/deferred/unresolved decision report; no-source-write proof             |
| 3. Click/drag placement preview                | Capability-specific branch between selection, resize, reorder, flex/grid placement, and blocked targets | `expert_pool` followed by `pipeline`; `generator_validator` for reversible interaction | promoted-target/capability packet; layout-context contract; reversible placement-operation artifact; reset/replay evidence; unsupported-reason evidence       |
| 4. Approval-gated source promotion             | Ordered candidate, review, dry-run, approval, apply, and revert handoff                                 | serial `pipeline` with nested `generator_validator`                                    | source candidate; source plan/work packet; dry-run apply/revert and guard reports; approval decision packet; post-approval execution plan                     |
| 5. End-to-end fan-in and validation            | Produce, validate, revise across all preceding outputs                                                  | `generator_validator` and coordinator-owned synthesis                                  | fan-in decision report with execution matrix; validation report mapping commands to accepted findings; unresolved/deferred queue; completion or stop decision |

- Phase 2 reviewers may run in parallel because they consume the same frozen
  evidence and have distinct output contracts. Their findings must converge in
  one modal-comparison decision report before a variant is selected.
- Phase 3 capability reviewers may inspect selection, layout constraints, and
  preview operations in parallel, but preview protocol, operation naming,
  selected-target shape, and source-mapping semantics are serial contract gates.
- Phase 4 is serial by design. Source-candidate mapping, approval state,
  destructive command shape, and source-file writes must not be assigned to
  overlapping workers.
- Every phase item in the roadmap needs intent, inputs, owner, work, output
  artifact, risk, stop condition, validation, and next-phase entry criteria.

### Dispatch, provenance, materialization, and fan-in

- Select `orca_orchestration` when supervised task/dispatch provenance is
  required for roadmap execution. Use `codex_subagent` only for independent
  bounded reviews that do not require Orca lifecycle tracking. Use
  `local_coordinator_only` only with an explicit reason and
  `coordinator_executed` status.
- Recommended dispatch waves:

  | Wave | Purpose                                                                                                       | Required completion evidence                                               |
  | ---- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
  | 0    | Freeze shared evidence and current contracts                                                                  | shared evidence packet exists and is validated before fan-out              |
  | 1    | Run chat, variant-modal, placement, source-safety, and validation reviewers with non-overlapping write scopes | one materialized finding packet per dispatched role                        |
  | 2    | Synthesize accepted, rejected, deferred, blocked, and unresolved findings                                     | fan-in decision report and execution matrix                                |
  | 3    | Implement only accepted bounded slices in dependency order                                                    | implementation log linked to accepted finding ids and exact files          |
  | 4    | Validate behavior, provenance, approval guards, and post-apply state                                          | validation report, provenance check, residual-risk and next-slice decision |

- Every completed role finding packet must include:
  `execution_mode`, `executor`, `task_or_agent_ref`, `started_at`,
  `completed_at`, `files_written`, and `provenance_check`; it must also record
  evidence inspected, accepted findings, rejected/non-applicable findings,
  unresolved decisions, validation refs, and residual risk.
- A task completion message, terminal transcript, chat summary, role table, or
  passing test is supporting evidence only. The named role artifact must exist
  before fan-in marks the role complete.
- The fan-in report must include an `execution_matrix` with role, expected
  artifact, execution mode, task/agent ref, and one of:
  `completed`, `coordinator_executed`, `declared_not_executed`, `blocked`, or
  `deferred`.
- The synthesis owner must classify every finding as accepted, rejected,
  deferred, or unresolved; record disagreements without voting away
  source-safety or boundary concerns; and map accepted findings to validation
  evidence.
- Do not claim `fan_out_fan_in` ran if any required packet is missing or if the
  coordinator silently performed the independent roles. Record the actual
  execution status.

### Stop conditions

Stop roadmap execution and write a bounded model-change or decision proposal
when any of the following is true:

- the roadmap cannot retain one `Roadmap` role without redefining an existing
  capability plan;
- ownership between design source, preview runtime, design-editor tool, adapter,
  and application source remains ambiguous;
- current source and module-boundary evidence contradicts a historical plan and
  no adopted contract is selected;
- conversational input, canvas comments, or model output would be treated as
  executable instructions rather than reviewable data;
- the AI provider or variant contract is unavailable and the UI would silently
  substitute mock variants;
- variant-modal acceptance would mutate source, approval metadata, or
  source-apply work packets;
- click/drag targets are not promoted, measurable, layout-capable, reversible,
  or resettable;
- placement would freeze dynamic runtime data, persist unstable inline styles,
  bypass responsive layout strategy, or allow an unbounded arbitrary DOM move;
- preview/MCP/public route contracts must change without backward-compatible
  evidence and an accepted model-change proposal;
- a source candidate lacks bounded write scope, source anchor, dry-run, revert
  path, approval evidence, or dynamic-data preservation;
- destructive source apply/revert can run while approval is pending;
- a required role artifact, provenance field, fan-in aggregation rule, or
  execution matrix is missing;
- focused validation fails or cannot map the failure to a phase owner and root
  cause.

### Validation contract

- Plan creation is documentation-only: code tests are not required merely to
  write the roadmap, but the plan must state that explicitly and should run
  available format/link/loop checks.
- Before implementation, validate:
  - the roadmap has one primary `Roadmap` role and links rather than duplicates
    owning plans;
  - all historical paths were reconciled with
    `config/project-structure/module-boundary-map.mjs`;
  - every role has a distinct output artifact and selected execution mode;
  - dispatch waves, provenance fields, fan-in matrix, stop conditions, and
    validation mapping are present.
- For implementation slices, use current package paths and prefer package-scoped
  commands first:

  ```sh
  npm --prefix apps/tools/design-editor run typecheck
  npm --prefix apps/tools/design-editor test
  npm --prefix apps/tools/design-editor run build
  npm --prefix apps/tools/design-editor run smoke:shell
  npm --prefix apps/tools/design-editor run smoke:preview-host
  npm --prefix apps/tools/agent-runtime-observer run typecheck
  npm --prefix apps/tools/agent-runtime-observer test
  npm run typecheck
  npm run fitness
  ```

- Add or retain deterministic checks that prove:
  - prompt intake is bound to a promoted selected target and persists without
    mock production data;
  - variants are comparable in the modal, acceptance is recorded, rejected
    variants remain traceable, and no modal action writes source;
  - click/drag placement is capability-gated, preview-only, reversible,
    resettable, and replayable;
  - dynamic runtime data is preserved;
  - preview operations map to bounded candidates without making them
    executable;
  - pending approval blocks destructive apply and revert;
  - approved apply has dry-run, exact write-scope, revert, visual audit, score
    comparison, and post-apply validation evidence;
  - every completion claim maps to a materialized artifact and provenance row.

## rejected_findings

- Do not create four new feature plans and then add a fifth roadmap to connect
  them.
- Do not copy the existing AI variant type, queue tool list, layout operation
  union, source artifact catalog, or long phase text into the roadmap. Link the
  owning contract and record only adopted constraints and phase dependencies.
- Do not treat the historical `docs/plan/design/README.md` status table as
  proof of current completion; inspect current source and generated run
  evidence.
- Do not select open-ended `supervisor` or `hierarchical_delegation` for this
  bounded roadmap. A coordinator with bounded reviewers and serial contract
  gates is sufficient.
- Do not count declared roles as executed without finding packets,
  provenance, and fan-in synthesis.
- Do not let the chat surface, variant modal, click gesture, drag end, preview
  acceptance, or source-candidate creation serve as source-apply approval.
- Do not widen tool grants, harden report-only checks, alter public contracts,
  or introduce persisted loop/runtime entities as part of plan generation.

## unresolved_decisions

- Choose the roadmap's exact source-managed path and declare whether the design
  planning index will later link it. This review packet does not edit
  `docs/plan/**`.
- Decide which existing plan sections are adopted as current contracts after
  reconciling their historical paths and duplicated text with current source.
- Freeze the modal comparison contract: side-by-side count, baseline/current
  representation, comparison criteria, disagreement policy, and whether modal
  acceptance creates only a preview decision or also a non-executable source
  candidate.
- Freeze click-versus-drag placement semantics, including supported containers,
  target promotion, drop validity, keyboard/accessibility equivalent, and
  whether reorder remains disabled pending repeated-group source mapping.
- Select the production AI-provider boundary. Until selected, the only safe
  state is explicit `blocked`/`unavailable`, not a production mock.
- Name the exact per-run evidence root for shared inventory, role finding
  packets, fan-in, implementation log, and validation report.
- Decide who may approve source promotion and which artifact proves that the
  approval was independent from variant selection and preview acceptance.

## validation_refs

Validation performed for this review-only packet:

```sh
orca orchestration dispatch-show --task task_cc4263e1c813 --json
rg -n '^## (role|scope|execution_provenance|evidence_inspected|accepted_findings|rejected_findings|unresolved_decisions|validation_refs|residual_risk)$' \
  .collab.artifact/plan-review/design-editor-conversational-variant-placement/10-loop-governance-finding-packet.md
rg -n '[[:blank:]]+$' \
  .collab.artifact/plan-review/design-editor-conversational-variant-placement/10-loop-governance-finding-packet.md
git diff --check
```

The required section search passed and the trailing-whitespace search returned
no matches. `npx prettier --check` was attempted but could not load the
repository Prettier configuration because the local `@collab/config` package was
not resolvable in this worktree; the formatting limitation remains visible
rather than being treated as a successful check.

No source, package, typecheck, test, build, browser, or source-apply command was
run because this lane is review-only and writes one planning artifact.

## residual_risk

- The existing design plans are detailed but overlapping, duplicated in places,
  and written against pre-reorganization paths. A roadmap that treats them as
  current without source reconciliation can sequence obsolete contracts.
- The modal-specific comparison contract and click-to-place behavior are not
  fully specified by the inspected plans. They remain model decisions, not
  implementation-ready details.
- The repository contains mature source-approval artifact concepts, but plan
  prose alone does not prove the current scripts, schemas, and UI preserve every
  gate. Implementation must regenerate current-run evidence.
- Parallel review can reduce elapsed time, but shared preview protocol, request
  schema, selected-target shape, operation model, MCP payload, and approval
  semantics remain high-conflict serial surfaces.
- Until lifecycle hardening promotes deterministic checks, missing roadmap
  packet/provenance checks should remain visible report-only findings rather
  than repository-wide blockers.

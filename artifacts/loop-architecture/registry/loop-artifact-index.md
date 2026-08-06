# Loop Artifact Index

## Purpose

This index lists reusable loop artifacts and their entry points.
It helps workers choose an existing loop package before creating another one.

## Common Loop Architecture

| Artifact                                                                           | Purpose                                                                                                                                                               |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Loop Governance](../core/loop-governance.md)                                      | Common mechanics for operating documented loops                                                                                                                       |
| [Governance Fitness Management](../core/governance-fitness-management.md)          | Common framework for fitting governance strength, rule promotion, waiver handling, and scorecard interpretation across framework, team, and individual loop operation |
| [Loop Execution Guardrails](../core/loop-execution-guardrails.md)                  | Common guardrails for slice execution, validation, and reporting                                                                                                      |
| [Loop Package Standard](../package/loop-package-standard.md)                       | Standard shape for context-specific loop packages                                                                                                                     |
| [Loop Context Contract](../package/loop-context-contract.md)                       | Required context boundary and source evidence contract                                                                                                                |
| [Loop Composition Guide](../core/loop-composition-guide.md)                        | How common loop documents, context packages, and skills combine                                                                                                       |
| [Pre-Route Workflow Resolution](../core/pre-route-workflow-resolution.md)          | Report-only agent workflow architecture selection from evidence before plan execution                                                                                 |
| [Source Control Governance](../core/source-control-governance.md)                  | Common Git safety, worktree, dirty-checkout, commit, push, and PR delivery rules                                                                                      |
| [Branch Operation Governance](../core/branch-operation-governance.md)              | Branch naming, published branch update, PR readiness, Woodpecker status, and post-merge delivery rules                                                                |
| [Loop Phase Workflow Candidate](../package/loop-phase-workflow-candidate.md)       | Reusable phase-level workflow candidate shape for roles, communication, hooks, skills, tools, validation, and improvements                                            |
| [Loop Lifecycle](../lifecycle/loop-lifecycle.md)                                   | Creation, operation, improvement, hardening, merge, and retirement lifecycle                                                                                          |
| [Loop Fitness Checks](../package/loop-fitness-checks.md)                           | Report-only checks for package quality and governance consistency                                                                                                     |
| [Agent Composition Governance](../core/agent-composition-governance.md)            | Common governance for selecting loop agent roles, role promotion, skill binding, and report-only role composition                                                     |
| [Agent Role Profile Contract](../package/agent-role-profile-contract.md)           | Standard shape for reusable role profiles stored in loop package `agents/` directories                                                                                |
| [Context Documentation Governance](../package/context-documentation-governance.md) | Common governance for root/nested agent context, architecture docs, module README contracts, and documentation fitness                                                |

## Registered Context Packages

| Package                                                       | Purpose                                                                                                                                                                                                | Entry                                                                                                                                                    | Local Skills                                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `artifacts/agents/refactor/`                                  | Supports refactor-loop work for agent-oriented contexts                                                                                                                                                | [refactor-loop-governance-structure.md](../../agents/refactor/refactor-loop-governance-structure.md)                                                     | `domain-collaboration-refactor`, `hexagonal-project-structure`, `behavior-preserving-test-design` |
| `artifacts/agents/project-structure/`                         | Supports monorepo project-structure reorganization across workspace boundaries, package placement, imports, exports, TypeScript references, and validation slices                                      | [project-structure-governance-structure.md](../../agents/project-structure/project-structure-governance-structure.md)                                    | `project-structure-reorg`                                                                         |
| `artifacts/agents/agent-operation/`                           | Supports loop agent operation roles for context curation, plan slicing, skill routing, and incremental execution                                                                                       | [agent-operation-governance-structure.md](../../agents/agent-operation/agent-operation-governance-structure.md)                                          | `context-engineering`, `planning-and-task-breakdown`, `incremental-implementation`                |
| `artifacts/agents/engineering/`                               | Supports source-backed implementation decisions, migration compatibility, and multi-axis code quality review                                                                                           | [engineering-loop-governance-structure.md](../../agents/engineering/engineering-loop-governance-structure.md)                                            | `source-driven-development`, `deprecation-and-migration`, `code-review-and-quality`               |
| `artifacts/agent-loop/evidence-validation-reuse/`             | Prepares shared evidence baselines, per-run deltas, role-scoped evidence views, validation impact graphs, and fail-closed reuse from exact passing receipts before evidence-heavy downstream loops     | [evidence-validation-reuse-governance-structure.md](../../agent-loop/evidence-validation-reuse/evidence-validation-reuse-governance-structure.md)        | `evidence-validation-reuse-loop-operation`                                                        |
| `artifacts/agent-loop/design/frontend-design-source/`         | Supports frontend design-source promotion from archives, screenshots, prototypes, component audits, and editor requirements into stable briefs, contracts, selectors, and editable model intent        | [frontend-design-source-governance-structure.md](../../agent-loop/design/frontend-design-source/frontend-design-source-governance-structure.md)          | `frontend-design-source-loop-operation`                                                           |
| `artifacts/agent-loop/design/design-editor/`                  | Supports design-editor run evidence interpretation, source apply readiness, preview validation, editable model readiness, and runtime artifact handoff through `.collab.artifact/tools/design-editor/` | [design-editor-governance-structure.md](../../agent-loop/design/design-editor/design-editor-governance-structure.md)                                     | `functional-design-editor-ui`                                                                     |
| `artifacts/agent-loop/design/visual-parity-remediation/`      | Supports component-level visual parity remediation from target references, current app renders, scorecards, subpart matrices, dispatch queues, and bounded subagent packets                            | [visual-parity-remediation-governance-structure.md](../../agent-loop/design/visual-parity-remediation/visual-parity-remediation-governance-structure.md) | `visual-parity-loop-operation`                                                                    |
| `artifacts/loop-architecture/package/harness-phase-contract/` | Provides reusable report-only harness phase vocabularies, generic phase examples, and advisory phase report scripts for loop architecture work                                                         | [harness-phase-contract-governance-structure.md](../package/harness-phase-contract/harness-phase-contract-governance-structure.md)                       | None                                                                                              |
| `artifacts/loop-architecture/package/harness-engineering/`    | Provides report-only Python support tools for harness plan packets, evidence intake, priority gates, runner evidence signals, and next-action summaries                                                | [harness-engineering-governance-structure.md](../package/harness-engineering/harness-engineering-governance-structure.md)                                | None                                                                                              |

## Registration Rules

Before adding a new package:

1. Check whether an existing package supports the same purpose.
2. Add an entry only after the package has a structural entry document.
3. List only guaranteed local skills.
4. Do not register active task plans as loop packages.

## Maintenance Rules

Update this index when:

- a new loop package is added;
- a package is renamed;
- a package is merged or retired;
- a package entry document changes;
- local skill membership changes.

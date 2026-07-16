# Loop Artifact Index

## Purpose

This index lists reusable loop artifacts and their entry points.
It helps workers choose an existing loop package before creating another one.

## Common Loop Architecture

| Artifact | Purpose |
|---|---|
| [Loop Governance](../core/loop-governance.md) | Common mechanics for operating documented loops |
| [Loop Execution Guardrails](../core/loop-execution-guardrails.md) | Common guardrails for slice execution, validation, and reporting |
| [Loop Package Standard](../package/loop-package-standard.md) | Standard shape for context-specific loop packages |
| [Loop Context Contract](../package/loop-context-contract.md) | Required context boundary and source evidence contract |
| [Loop Composition Guide](../core/loop-composition-guide.md) | How common loop documents, context packages, and skills combine |
| [Pre-Route Workflow Resolution](../core/pre-route-workflow-resolution.md) | Report-only agent workflow architecture selection from evidence before plan execution |
| [Source Control Governance](../core/source-control-governance.md) | Common Git safety, worktree, dirty-checkout, commit, push, and PR delivery rules |
| [Branch Operation Governance](../core/branch-operation-governance.md) | Branch naming, published branch update, PR readiness, Woodpecker status, and post-merge delivery rules |
| [Loop Phase Workflow Candidate](../package/loop-phase-workflow-candidate.md) | Reusable phase-level workflow candidate shape for roles, communication, hooks, skills, tools, validation, and improvements |
| [Loop Lifecycle](../lifecycle/loop-lifecycle.md) | Creation, operation, improvement, hardening, merge, and retirement lifecycle |
| [Loop Fitness Checks](../package/loop-fitness-checks.md) | Report-only checks for package quality and governance consistency |

## Registered Context Packages

| Package | Purpose | Entry | Local Skills |
|---|---|---|---|
| `resources/artifacts/agents/refactor/` | Supports refactor-loop work for agent-oriented contexts | [refactor-loop-governance-structure.md](../../agents/refactor/refactor-loop-governance-structure.md) | `domain-collaboration-refactor`, `hexagonal-project-structure`, `behavior-preserving-test-design` |
| `resources/artifacts/agent-loop/design/frontend-design-source/` | Supports frontend design-source promotion from archives, screenshots, prototypes, component audits, and editor requirements into stable briefs, contracts, selectors, and editable model intent | [frontend-design-source-governance-structure.md](../../agent-loop/design/frontend-design-source/frontend-design-source-governance-structure.md) | `frontend-design-source-loop-operation` |
| `resources/artifacts/agent-loop/design/visual-parity-remediation/` | Supports component-level visual parity remediation from target references, current app renders, scorecards, subpart matrices, dispatch queues, and bounded subagent packets | [visual-parity-remediation-governance-structure.md](../../agent-loop/design/visual-parity-remediation/visual-parity-remediation-governance-structure.md) | `visual-parity-loop-operation` |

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

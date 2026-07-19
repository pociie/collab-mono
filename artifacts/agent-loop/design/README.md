# Design Agent Loop Artifacts

## Purpose

This directory contains reusable design-loop packages for work that needs
structured visual, UX, and design-system iteration.

Packages in this directory are not active task plans. They describe repeatable
loop contracts that workers can apply to current plans, screenshots, apps, and
validation artifacts discovered at runtime.

## Packages

| Package                                                                                                    | Use                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [frontend-design-source](./frontend-design-source/frontend-design-source-governance-structure.md)          | Promote frontend design archives, screenshots, prototypes, component audits, and editor requirements into stable design briefs, component contracts, selector coverage, and editable model intent.    |
| [design-editor](./design-editor/design-editor-governance-structure.md)                                     | Operate design-editor run evidence, source apply readiness, preview validation, and editable model readiness while keeping generated runtime artifacts under `.collab.artifact/tools/design-editor/`. |
| [visual-parity-remediation](./visual-parity-remediation/visual-parity-remediation-governance-structure.md) | Operate a target-reference visual parity loop with component contracts, scorecards, subpart matrices, dispatch queues, and bounded subagent remediation packets.                                      |

## Relationship To Common Loop Architecture

Common loop mechanics live in:

- [Loop Architecture](../../loop-architecture/README.md)
- [Loop Package Standard](../../loop-architecture/package/loop-package-standard.md)
- [Loop Context Contract](../../loop-architecture/package/loop-context-contract.md)

Design packages specialize those common rules for design-source, design-system,
visual parity, editable model, and component comparison work.

# Document Agent Loop Artifacts

## Purpose

This directory contains reusable document-loop packages for work where plans,
review records, evidence contracts, or execution guidance must be made
operational before implementation begins.

Packages here are not active task plans. They consume plans and repository
evidence discovered at runtime and produce reusable review contracts.

## Packages

| Package                                                                                                 | Use                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [plan-execution-readiness](./plan-execution-readiness/plan-execution-readiness-governance-structure.md) | Review plans before execution, derive bounded active slices, preflight tools and baselines, bind `.collab/memory` work sessions and assignment ownership, and select proportional validation and retry strategies. |

## Relationship To Common Loop Architecture

Common loop mechanics and efficiency governance live in:

- [Loop Architecture](../../loop-architecture/README.md)
- [Plan Execution Efficiency Governance](plan-execution-readiness/plan-execution-efficiency-governance.md)
- [Plan Readiness Review Hook](plan-execution-readiness/plan-execution-efficiency-governance.md)

Document packages specialize those rules without embedding current plan status,
module names, ports, commands, or one execution history.

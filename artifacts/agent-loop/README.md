# Agent Loop Artifacts

## Purpose

This directory contains reusable context-specific loop packages. Select a
package from current task evidence and compose it with the common rules in
`artifacts/loop-architecture/`.

Packages here are durable loop contracts, not active plans or generated run
artifacts.

## Cross-Cutting Prerequisite Loops

| Package                                                                                                    | Use                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [evidence-validation-reuse](./evidence-validation-reuse/evidence-validation-reuse-governance-structure.md) | Build a shared evidence baseline, per-run delta, role-scoped evidence views, validation impact graph, and fail-closed validation reuse plan before evidence-heavy work. |

Use the evidence and validation reuse loop before a downstream loop when the
same source evidence will be read across multiple phases or when validation
receipts may be reused. It does not reduce the scope or duration of the
downstream work. It removes repeated discovery and repeated safe validations.

## Context Catalogs

- [Design agent loops](./design/README.md)

## Relationship To Common Loop Architecture

- [Loop Architecture](../loop-architecture/README.md)
- [Loop Package Standard](../loop-architecture/package/loop-package-standard.md)
- [Loop Context Contract](../loop-architecture/package/loop-context-contract.md)

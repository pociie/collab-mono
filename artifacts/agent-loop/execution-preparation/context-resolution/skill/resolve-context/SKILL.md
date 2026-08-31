---
name: resolve-execution-context
description: Build or validate a bounded, provenance-aware context projection for one objective and consumer. Use when context must be selected, compressed, refreshed, or handed to another execution-preparation Loop.
---

# Resolve Execution Context

Use this Skill only for the context projection owned by this Loop. Read
`../../governance.md`, `../../requirements/context-resolution.requirement.json`,
and `../../policy/context-selection.policy.json` before producing a candidate.

## Procedure

1. Freeze the objective revision, consumer, target, exclusions, privacy class,
   and context budget.
2. Read only declared owner sources and reusable knowledge needed for that
   objective. Preserve exact source and revision refs.
3. Account for every material candidate as included or excluded. Keep stale,
   conflicting, unavailable, denied, and unknown outcomes distinct.
4. Prefer source-preserving selection and ordering. When summarizing or
   compressing, record inputs, method, omissions, lossiness, limitations, and
   the resulting digest.
5. Produce only the fields required by `context-projection/v2`.
6. Freeze the candidate and hand it to the independent validator and
   context-sufficiency Gate.

Stop when a material owner, protected constraint, provenance record, privacy
classification, or required source is unresolved. Return a typed incomplete
or held disposition; do not fill the gap from conversation memory or
plausibility.

This Skill does not authorize tool use, memory mutation, publication,
acceptance, or execution.

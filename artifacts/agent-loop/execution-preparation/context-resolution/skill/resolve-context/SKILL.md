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
2. When the owner source is not already known, read
   `../../repository-evidence-discovery/contract.md`, create and validate one
   `repository-evidence-discovery/v1` record, then follow its query-class route:
   semantic retrieval for concepts, symbol navigation for known symbols,
   structural outline for unfamiliar named structure, and fixed-string search
   only for one declared literal. Never generate a broad multi-concept OR-regex
   or replace it with speculative synonym searches.
3. Read only declared owner sources and reusable knowledge needed for that
   objective. Preserve exact source, revision, and selected range refs. Treat
   retrieval results as candidates until the canonical source read verifies
   them.
4. Account for every material candidate as included or excluded. Keep stale,
   conflicting, unavailable, denied, and unknown outcomes distinct.
5. Prefer source-preserving selection and ordering. When summarizing or
   compressing, record inputs, method, omissions, lossiness, limitations, and
   the resulting digest.
6. Produce only the fields required by `context-projection/v2`.
7. Freeze the candidate and hand it to the independent validator and
   context-sufficiency Gate.

Stop when a material owner, protected constraint, provenance record, privacy
classification, or required source is unresolved. Return a typed incomplete
or held disposition; do not fill the gap from conversation memory or
plausibility.

This Skill does not authorize tool use, memory mutation, publication,
acceptance, or execution.

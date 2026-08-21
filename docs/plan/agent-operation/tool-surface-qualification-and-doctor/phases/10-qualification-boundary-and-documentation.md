# Phase 10: Qualification Boundary And Documentation Convention

## Objective

Define how engineering documentation separates provider-owned operation
details from common loop semantics and internal diagnostic behavior.

## Inputs

- tool integration governance;
- tool-adapter contract;
- external-tool context and Orca adoption references;
- installed Orca owner guide and official OpenAI Codex MCP documentation;
- the Phase 3 capability-smoke report.

## Work

1. Add a durable provider qualification convention with these required
   sections: identity, capability mapping, readiness model, deadline/retry,
   evidence/retention, failure normalization, fallback, and
   validation/promotion.
2. State the common architecture, adapter, internal tool, skill, and operator
   boundaries.
3. Require exact installed-version owner guides for volatile CLI syntax and
   official provider documentation for configuration meaning.
4. Record that documentation and routing have no authority effect.

## Acceptance Checks

- The convention distinguishes provider facts from project decisions.
- It forbids copied volatile command manuals in common contracts.
- It preserves `unknown`, coordinator-initiated stop, provider-failure proof,
  archive, and release as separate facts.
- It describes where raw/private and sanitized/portable evidence belong.

## Exclusions

No live worker, MCP configuration change, authentication change, runtime
activation, Git delivery, or phase transition is authorized.

## Successor

Phase 20 may begin after the required document sections and closed vocabulary
are stable enough to encode without provider-specific leakage.

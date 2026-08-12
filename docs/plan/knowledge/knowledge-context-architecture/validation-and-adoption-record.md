# Knowledge Context Architecture Validation And Adoption Record

- Plan ID: `knowledge-context-architecture`
- Decision: `adopted-with-limitations`
- Architecture candidate accepted: `2026-08-12`
- Independent candidate fingerprint: `ec7a94a307b2b9b91150237182531b6c7ce2f0e4f0afbedebed590adc7139435`
- Validation Run: `run_d337ae4fb780`
- Final independent review: `task_2174811c4097`

## Adopted Boundary

- `artifacts/knowledge/**` publishes sanitized, reusable, cross-task theory,
  claims, patterns, procedures, source analysis, and tool knowledge.
- `docs/reference/**` publishes maintained project- and purpose-bound
  compositions that bind selected reusable claims to consumers, targets,
  current owner sources, risks, transformations, conflicts, evaluation, and
  refresh work.
- `artifacts/loop-architecture/**` owns provider-neutral discovery,
  composition, validation, change, and non-authority contracts. Work items,
  plans, owner documents, runtime state, and explicit receipts keep their
  existing authority.

## Evidence Architecture

Material research used read-only source, local-contract/applicability, and
adversarial perspectives before one curator and independent exact-tree
validator. Reviews preserved source-family and framing correlation, dissent,
and tool-readiness limitations instead of treating agent count or agreement as
truth. One publication owner made tracked changes.

## Rejections And Corrections

The first independent contract review rejected a happy-path-only v2 checker.
Bounded corrections added canonical packet digest verification, catalog input
digest binding, selected candidate-to-origin-store binding, excerpt claim and
budget reconciliation, transformation input validation, assurance/safety
coupling, and deterministic schema traversal. A second review confirmed all
seven adversarial cases were rejected and found one remaining input-order
defect; sorted object traversal plus a reordered-input regression test resolved
it. The final independent review accepted the corrected candidate.

## Validation Summary

The following passed on the adopted architecture candidate or its
transition-only plan projection:

- 24 knowledge-contract unit and adversarial tests;
- strict `knowledge-context/v1`, `knowledge-context/v2`, and
  `knowledge-change-set/v1` examples;
- artifact knowledge and project reference fitness;
- loop architecture, link, and registry checks;
- phase-plan document validation;
- Prettier and `git diff --check`;
- central `npm run fitness`, including the newly registered knowledge-contract
  tests and v2 example.

Repository-wide `npm run typecheck` remains red for pre-existing Notion SDK
type drift in workspace and team-collaboration adapters (`dataSources`,
`fileUploads`, `initial_data_source`, and `data_source_id`). This plan changed
no TypeScript, Notion adapter, dependency, workspace, or tsconfig path; the
failure is recorded as unrelated external baseline evidence rather than
silently classified as a passing check.

## Settlement

All seven plan Tasks are terminal and have no pending question or escalation.
Final reviewers modified no files and their terminals were closed. Five older
owned worker terminals were also closed after Orca rejected release of already
stopped dispatches; one earlier user-taken-over stopped terminal remains an
external retained resource. Orca's worker accounting continues to project the
closed stopped resources as retained, so settlement relies on per-terminal
closure plus Task terminal state rather than the raw retained-worker total.

## Residual Limitations

- The checker is report-only and implements the documented JSON Schema subset;
  it does not query stores, validate semantic truth, or grant phase/effect
  authority.
- Catalog, content, transformation-output, tokenizer, and byte observations
  still require trustworthy adapters; only the packet's own canonical digest
  is recomputed locally.
- No production corpus, retriever/reranker, vector database, model, tokenizer,
  evaluation dataset/threshold, retention policy, or hard-gate promotion was
  selected.
- Automated evaluators and multiple agents may remain correlated. High-impact
  use still requires owner policy, independent evidence, and human judgment
  where named by the task.
- Any later shared-tree change invalidates the independent candidate
  fingerprint and requires proportionate revalidation.

## Adoption Decision

Adopt the boundary, operating model, v2 contract, and report-only fitness
checks with the limitations above. Keep v1 files unchanged for compatibility;
new material compositions should produce v2. Route future functionality or
hard-enforcement changes through a new selected plan rather than extending this
completed roadmap implicitly.

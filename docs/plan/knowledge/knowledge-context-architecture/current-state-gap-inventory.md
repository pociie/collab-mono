# Knowledge Context Architecture Current-state Gap Inventory

## Baseline

- Repository HEAD: `1e4989bc73700507052c1868bbcea8dbdd49a941`
- Observed: `2026-08-12`
- Phase: `phase-0-current-state-and-research-framing`, revision `1`
- Evidence lanes: LLM/RAG lifecycle scout, local contract analyst,
  adversarial architecture reviewer
- Outcome: `accepted-with-limitations`

This is planning evidence, not mutable phase state or architecture authority.

## Accepted Boundary

| Surface                             | Accepted owner role                                                                                                       | Rejected use                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `artifacts/knowledge/**`            | sanitized, reusable, cross-task claims, procedures, source analysis, provenance, applicability, refresh, and supersession | project state, task scope, runtime transcripts, mutable observations |
| `docs/reference/**`                 | repository-, target-, audience-, or objective-specific composition of reusable knowledge and owner sources                | copying portable theory or silently becoming an owner document       |
| loop knowledge contract             | provider-neutral query, selection, transformation, evaluation, feedback, publication, and non-authority evidence          | retrieval engine, truth oracle, runtime authority, provider binding  |
| owner docs/work items/plans/runtime | architecture and product authority, executable scope, mutable state, decisions, and effects                               | treating a retrieved page as authorization                           |

Project-wide procedures remain in `docs/reference` only when their procedure is
inseparable from this repository's paths, owners, hooks, or runtime contracts.
Portable procedure language belongs in `artifacts/knowledge` and is specialized
by reference rather than copied.

## Material Gaps

| ID                         | Current limitation                                                                                                                     | Required response                                                                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `gap:role:overlap`         | The two Markdown templates are nearly symmetric and reference procedures can claim broad reuse.                                        | Add explicit artifact reuse and reference composition contracts, intended consumers, reusable inputs, exclusions, and output role.                     |
| `gap:catalog:single`       | `knowledge-context/v1` captures one catalog snapshot and items have no store origin.                                                   | Preserve v1; add v2 multi-store catalog snapshots with item-to-store binding and declared store roles.                                                 |
| `gap:intent:risk`          | Objective, scopes, cues, `maxItems`, and freshness do not express target revision, intended use, audience, risk, or failure concerns.  | Add purpose/use, consumer, target, risk, safety policy, and multidimensional context budget.                                                           |
| `gap:claim:applicability`  | Confidence plus source refs cannot state includes, exclusions, prerequisites, limits, contradictions, or valid time.                   | Add claim applicability, limitations, uncertainty rationale, valid-as-of/expiry, and structured conflict refs.                                         |
| `gap:derivation`           | Sources and content digests do not represent parsing, chunking, redaction, summarization, reranking, or other lossy transformations.   | Add digest-bound transformation records with inputs, outputs, method/tool revision, assumptions, and lossiness.                                        |
| `gap:retrieval:evaluation` | Selection rationale does not preserve candidates, retrieval/rerank policy, scores, or component-level evaluation.                      | Add retrieval evidence, candidate disposition, ranking caveat, retrieval/grounding/answer/safety evaluation, thresholds, calibration, and limitations. |
| `gap:feedback:lifecycle`   | Freshness triggers exist but feedback, refresh decisions, reindexing, deletion propagation, rectification, and decommissioning do not. | Add feedback and lifecycle receipts while keeping raw runtime payloads outside tracked knowledge.                                                      |
| `gap:security:trust`       | Free text may carry prompt injection; locators and authority enums do not prove integrity, ACL, tenant, or allowed use.                | Add trust/sensitivity, tenant/purpose/access policy, ingress review, poison/injection disposition, and deny-by-default authority separation.           |
| `gap:independence`         | Distinct agent roles do not prove independent evidence; curator fan-in can erase dissent.                                              | Record source/model/prompt/retrieval correlations, sealed first passes, dissent, contradiction coverage, and an independent validator.                 |
| `gap:budget`               | `maxItems` does not bound tokens, bytes, excerpts, redundancy, order sensitivity, or reserved contradiction space.                     | Add declared and measured budget dimensions plus exclusion and truncation evidence.                                                                    |
| `gap:checker`              | The semantic checker does not run JSON Schema validation and central governance does not execute knowledge contract tests.             | Validate kind-matched schemas first, then cross-reference invariants; register v2 and route deterministic checks through fitness.                      |
| `gap:observability`        | Packet digest, stage telemetry, evaluation identity, and privacy-safe content capture policy are missing.                              | Add canonical packet digest, opaque trace/evaluation refs, stage/outcome metrics, and no-content telemetry policy.                                     |

## Architecture Decision

Select a bounded fan-out/fan-in research pattern followed by a pipeline gate:
source-family scouts, local applicability analyst, adversarial reviewer,
curator, independent validator, and one publication owner. Agent count is not
evidence count. Material conflicts remain explicit and non-compensatory safety
or privacy gates cannot be offset by aggregate quality.

## Compatibility Decision

Keep `knowledge-context/v1` and `knowledge-change-set/v1` readable and
unchanged. Add a parallel `knowledge-context/v2` schema, vocabulary entry,
example, and kind-dispatched checker. Evolve the change set only if target store
role cannot be checked without a versioned publication contract.

## Validation Baseline

The following passed before implementation:

- artifact knowledge fitness: 8 pages;
- reference knowledge fitness: 3 pages;
- knowledge contract tests: 10;
- strict v1 context/change-set examples;
- loop architecture check: zero issues and warnings;
- phase-plan document checker;
- plan-readiness review with every required signal present.

## Execution Caveat Discovered

Orca recorded the three composed worker starts as `input_accepted`, but one
provider executable was absent, one provider credential had expired, and fresh
TUI workers required readiness plus explicit input recovery. Their final
`worker_done` attempts then lacked valid Dispatch capability and were recovered
through coordinator-owned stop and explicit Task result settlement. Future
tool readiness must prove executable/credential readiness, post-TUI task
delivery, active capability, and terminal settlement separately from startup
receipt acceptance.

## Non-Scope

No production vector store, embedding or model provider, retrieval runtime,
automatic dispatch, legal retention choice, public package boundary, or hard
gate is selected by this inventory.

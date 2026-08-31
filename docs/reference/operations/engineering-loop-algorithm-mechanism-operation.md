# Engineering Loop Algorithm And Mechanism Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:engineering-loop-algorithm-mechanism`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `project-purpose use of algorithm-introduction assessment and reusable-artifact discovery`
- Owners: `loop-architecture implementation owner and engineering assurance reviewer`
- Tags: `algorithm, mechanism, rubric, artifact-discovery, context-selection, evaluation, abstention`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on catalog, algorithm, evaluation set, runtime consumer, or risk policy change`
- Content revision: `engineering-loop-algorithm-mechanism-operation/v1`
- Projection profile ref: `knowledge:source:engineering-loop-algorithms-evaluation@engineering-loop-algorithms-evaluation/v1`

## Summary

This procedure tells a project worker how to decide whether a functional
requirement needs an algorithm or another mechanism, then how to discover the
smallest reusable artifact set without treating ranking as truth or authority.
It binds the general research and contracts to this repository's curated
catalog, fixtures, and report-only commands.

## Scope And Applicability

Apply after six-mode routing and before designing a new reusable loop,
selection mechanism, stateful control, memory policy, or external tool effect.
The current executable baseline covers assessment and metadata discovery only.
It does not crawl live files, materialize prompt context, execute a selected
artifact, connect an MCP server, or promote a heuristic/model.

## Knowledge Claims

| Claim ID                                     | Kind      | Statement                                                                                                                                              | Confidence | Source refs                                                |
| -------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------- |
| `claim:operation:assess-before-algorithm`    | procedure | Evaluate mandatory authority/input/invariant/failure/privacy/observability gates before selecting a mechanism family.                                  | high       | `source:algorithm-assessment`, `source:algorithm-research` |
| `claim:operation:separate-control-selection` | procedure | Select state/lifecycle control independently from candidate ranking or optimization.                                                                   | high       | `source:algorithm-assessment`                              |
| `claim:operation:discover-with-abstention`   | procedure | Hard filters precede ranking; unresolved required capability stops optional relevance/diversity fill and remains visible as partial coverage.          | high       | `source:artifact-discovery`, `source:algorithm-research`   |
| `claim:operation:evaluate-separately`        | procedure | Required capability recall, retrieval precision/recall, unsafe selection, dependency closure, determinism, cost, and latency remain separate evidence. | high       | `source:artifact-discovery`, `source:algorithm-research`   |

## Sources And Provenance

| Source ID                     | Authority          | Locator                                                                                                                                               | Supports                                                              | Limitations                                               |
| ----------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------- |
| `source:algorithm-research`   | reusable knowledge | [Engineering loop algorithms and evaluation](../../../artifacts/knowledge/sources/engineering-loop-algorithms-and-evaluation.md)                      | source-backed rubric, mechanism map, bias and evaluation              | General and repository baseline evidence; not activation. |
| `source:algorithm-assessment` | loop contract      | [Algorithm Mechanism Assessment Contract](../../../artifacts/agent-loop/assessment/engineering-evaluation/algorithm-mechanism-assessment/contract.md) | closed assessment input/report and tests                              | Design-time observations only.                            |
| `source:artifact-discovery`   | loop contract      | [Reusable Artifact Discovery Contract](../../../artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/contract.md)        | catalog, discovery request/report, algorithm, fixtures and evaluation | Curated metadata baseline, not a live inventory.          |
| `source:knowledge-policy`     | owner document     | [Knowledge Repository Policy](../../../artifacts/knowledge/governance/knowledge-repository-policy.md)                                                 | provenance, publication, bias and authority boundary                  | Does not choose a runtime consumer.                       |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `bounded implementation owner; independent promotion review remains required`
- Method: `closed-input tests, representative/edge/negative/adversarial fixtures, deterministic replay, catalog-order metamorphism, dependency and authority checks`
- Residual uncertainty: `small local relevance set, no live query history, no semantic shadow candidate, and no runtime materializer evidence`

## Operating Procedure

1. Freeze one functional requirement, purpose, owner, risk class, effect class,
   typed input boundary, invariants, failure states, and evaluation population.
2. Run the algorithm-mechanism assessment. Treat failed mandatory gates as
   blockers; do not offset them with repetition, scale, or expected benefit.
3. If reusable context is needed, express required capability separately from
   optional capability. Bind status/kind/risk admission and item/cost budgets.
4. Run artifact discovery against the current curated catalog. Verify every
   selected `sourceDigest` against the source before materialization.
5. If required coverage is partial, preserve the gap and route catalog review,
   progressive knowledge acquisition, external research, or artifact creation.
   Do not fill the context merely because lexical candidates exist.
6. For a complete report, apply instruction, privacy, freshness, and consumer
   admission in a separate context materializer. Selection does not execute.
7. Before any promotion proposal, add representative live-query judgments,
   error analysis, latency/cost evidence, independent review, rollback, drift
   monitoring, and a named activation owner.

## Rubric Interpretation

Use mandatory gates and separate dimensions, not a global score. A mechanism
candidate is eligible for further evaluation only when authority separation,
typed input, invariants, failure semantics, observability, privacy, safe
abstention, and conditional recovery requirements pass. Exact algorithms are
preferred when feasible and objectives are complete. Deterministic heuristics
must declare approximation and tie behavior. Learned/model-assisted candidates
begin in shadow and cannot weaken admission or provenance.

## Projection Binding

For a `knowledge-projection/v1`, select the requirement-relevant accepted
claims, source revisions, mechanism map rows, mandatory gates, limitations,
unknowns, and counterevidence from
`knowledge:source:engineering-loop-algorithms-evaluation`. Bind the projection
to the reusable page content revision, catalog digest when discovery is used,
and this operation revision. Do not copy raw source bodies or local runtime
handles. This page is the project-purpose composition; the reusable knowledge
page remains canonical.

## Execution-context Boundary

An `execution-context/v1` names one consumer, purpose, risk/effect boundary,
selected claim IDs, source and report digests, budget, omissions, unresolved
capabilities, and stop conditions. It may reference selected artifact metadata
but must reread and admit the body separately. It excludes private reasoning,
raw transcripts, secrets, mutable terminal/session handles, inferred authority,
and unreviewed model output. The execution context expires when the requirement,
catalog, source digest, owner, risk, or runtime target changes.

## Relationships

- `knowledge:source:engineering-loop-algorithms-evaluation`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:runtime-context-lifecycle-convergence`
- `knowledge:operation:external-tool-context-runtime`
- `knowledge:operation:progressive-knowledge-research-graph-readiness`

## Retrieval Cues

`algorithm needed`, `mechanism selection rubric`, `functional requirement
algorithm`, `reusable artifact discovery`, `context selection`, `unknown
capability abstention`, `memory algorithm`, `consensus state machine`, `MCP
retry evaluation`.

## Unknowns And Conflicts

- The current catalog is intentionally curated; registry coverage is not yet a
  complete live inventory.
- Dependency entries consume context budget but may not be topical relevance;
  evaluation should separate dependency precision from retrieval precision.
- A generic rubric cannot choose a consensus algorithm without membership,
  timing, failure, authority, and adversary assumptions.
- A semantic ranker may improve vocabulary recall but adds privacy, drift,
  model, latency, and evaluation obligations that are not yet accepted.

## Invalidation And Refresh

Reassess on functional requirement, owner, risk/effect, catalog, source digest,
capability vocabulary, tokenizer/ranker, dependency, evaluation set, runtime
consumer, tool provider, or promotion-policy change. A mismatched digest makes
the prior report evidence only and requires a fresh run.

## Non-Authority Boundary

This procedure and its reports cannot approve an algorithm, authorize source or
external effects, admit instructions, connect a tool/MCP, load prompt context,
settle memory, select an authority-bearing consensus result, accept work, or
promote a runtime mechanism.

## Change History

- 2026-08-24: Added project-purpose assessment, artifact discovery,
  safe-abstention, evaluation, projection, and execution-context operation.

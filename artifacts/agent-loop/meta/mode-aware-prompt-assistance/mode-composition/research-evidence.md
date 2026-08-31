# Multi-Turn Mode Composition Research Evidence

## Scope

This note records the primary sources used to design the report-only
multi-turn composition contract. It does not claim that repository runtime
implements the cited mechanisms.

## Adopted Mechanisms

### Hierarchical State And History

[W3C SCXML](https://www.w3.org/TR/scxml/) defines compound and parallel states,
legal state configurations, transition selection, entry/exit ordering, and
shallow/deep history. The contract adopts compound-state containment and saved
history for suspend/resume. It does not adopt parallel-state semantics for
primary modes: concurrent valid states would obscure the required single
effective authority and completion boundary.

### Typed Provenance And Invalidation

[W3C PROV-O](https://www.w3.org/TR/prov-o/) separates entities, activities, and
agents and represents use, generation, derivation, association, and
invalidation. [PROV constraints](https://www.w3.org/TR/prov-constraints/)
specifies temporal and uniqueness constraints over those relations. The
contract therefore retains distinct turn, objective, state, context, cursor,
and document revisions and requires predecessor links rather than overwriting
prior evidence.

### Immutable Execution Context

[OpenTelemetry Context](https://opentelemetry.io/docs/specs/otel/context/)
models execution-scoped values propagated across logically associated work and
treats context updates as creation of a new context. The
[Trace API](https://opentelemetry.io/docs/specs/otel/trace/api/) supplies links
for causal association where simple parentage is insufficient. The contract
uses digest-bound context transitions and refs; it does not copy raw context or
high-cardinality content into the packet.

### Rubric And Measurement Governance

[NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
requires documented, context-relevant metrics, uncertainty, independent review,
field monitoring, and iterative risk treatment. The
[NIST Playbook](https://airc.nist.gov/airmf-resources/playbook/) is explicitly a
tailorable set of suggested actions rather than a universal checklist. The
contract therefore uses component evidence states and noncompensatory blockers;
it rejects aggregate permission scores and leaves project-specific thresholds
to a separately governed runtime evaluation.

### Bounded Runtime Introduction

[Google SRE canarying guidance](https://sre.google/workbook/canarying-releases/)
compares a bounded candidate population with a control and couples observation
to rollback. This is retained only as a successor requirement for runtime
promotion. Offline fixtures and a passing checker are not canary or production
evidence.

## Deliberately Rejected Alternatives

| Alternative                               | Reason for rejection                                                             |
| ----------------------------------------- | -------------------------------------------------------------------------------- |
| simultaneous primary-mode union           | merges completion and implied authority boundaries                               |
| arbitrary graph transition                | bypasses adjacent evidence boundaries and saved-state semantics                  |
| conversation transcript as durable memory | violates privacy, provenance, portability, and owner boundaries                  |
| one revision counter for every concern    | makes objective, state, phase, context, and document changes indistinguishable   |
| one weighted rubric score                 | permits a safety or authority blocker to be compensated by unrelated quality     |
| automatic knowledge/reference publication | bypasses destination-owner validation and composition                            |
| fixture success as runtime readiness      | lacks representative traces, independent labels, shadow comparison, and rollback |

## Local Evidence Boundary

The repository already has six-mode operation/routing catalogs, a transition
contract, context-tool-memory schemas, a shadow selector, and continuation
transfer primitives. The current runtime selector is purpose/trusted-candidate
oriented and does not by itself prove the full multi-dimensional routing or
multi-turn ledger defined here. Existing selected plans hold runtime integration
under an explicit owner boundary, so this package remains additive and
non-runtime.

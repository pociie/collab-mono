# Knowledge Repository Policy

## Knowledge Identity

- Knowledge ID: `knowledge:governance:repository-policy`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `artifacts/knowledge and its loop consumers`
- Owners: `architecture governance and knowledge publication owners`
- Tags: `knowledge, provenance, confidence, cross-validation, publication, guardrail`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on contract/source-policy change`
- Content revision: `initial artifact-store policy 2026-08-12`

## Summary

This policy turns the knowledge directory into a curated evidence system. It
defines what may be published, how claims are sourced and challenged, how
confidence and conflict remain visible, and how `agent-loop` and `agents`
consume knowledge without receiving hidden authority.

## Scope And Applicability

It applies to reusable pages in `artifacts/knowledge/**` and to change sets that
publish them. Store-neutral lifecycle and record shapes remain owned by loop
architecture. Product decisions, work scope, runtime claims, Git acceptance,
and external effects remain outside this policy.

## Knowledge Claims

| Claim ID                            | Kind      | Statement                                                                                                                                                             | Confidence | Source refs                                                            |
| ----------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------- |
| `claim:policy:provenance`           | fact      | Interchangeable provenance can be modeled as entities, activities, agents, derivation, attribution, revision, and primary-source relationships.                       | high       | `source:w3c:prov-o`                                                    |
| `claim:policy:contextual-trust`     | fact      | Reliability, transparency, privacy, safety, and other trust characteristics require contextual balancing and broad stakeholder input rather than one universal score. | high       | `source:nist:ai-rmf`                                                   |
| `claim:policy:authority-separation` | fact      | The local knowledge contract explicitly gives a knowledge context packet no authority effect and separates read, validation, claim, and publication responsibilities. | high       | `source:local:knowledge-contract`, `source:local:knowledge-governance` |
| `claim:policy:agent-consensus`      | inference | Repetition or agreement among agents is not independent corroboration when they share the same source, model, prompt framing, or stale catalog snapshot.              | high       | `source:nist:ai-rmf`, `source:local:knowledge-governance`              |

## Sources And Provenance

| Source ID                           | Authority        | Locator                                                                                            | Revision or observation                 | Supports                                                            | Limitations                                                               |
| ----------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `source:w3c:prov-o`                 | primary-external | [W3C PROV-O Recommendation](https://www.w3.org/TR/prov-o/)                                         | W3C Recommendation, observed 2026-08-12 | `claim:policy:provenance`                                           | Supplies a provenance vocabulary, not this repository workflow.           |
| `source:nist:ai-rmf`                | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                           | NIST AI 100-1, observed 2026-08-12      | `claim:policy:contextual-trust`, `claim:policy:agent-consensus`     | Voluntary AI risk framework; repository controls are a local application. |
| `source:local:knowledge-contract`   | owner-document   | [Knowledge Context Contract](../../loop-architecture/package/knowledge-context-contract/README.md) | PR knowledge-context/v1 baseline        | `claim:policy:authority-separation`                                 | Report-only until a separately accepted lifecycle promotion.              |
| `source:local:knowledge-governance` | owner-document   | [Knowledge Governance](../../loop-architecture/core/knowledge-governance.md)                       | current branch revision                 | `claim:policy:authority-separation`, `claim:policy:agent-consensus` | Provider-neutral; this page specializes the artifact store.               |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge architecture reviewer`
- Method: `primary-source comparison, local contract check, authority-boundary review`
- Residual uncertainty: `external link availability and installed tool behavior require observation at use time`

## Assurance And Publication Gates

Every material claim records kind, confidence, applicability, sources, and
freshness. Confidence is justified by evidence quality and agreement, not by
style or model certainty.

| Risk/category                                        | Minimum verification before `current`                                                                 | Required perspective                   |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------- |
| local architecture or behavior                       | owner document plus code, test, schema, or governance evidence                                        | owning-domain or architecture reviewer |
| standard or theory                                   | normative/original source plus applicability review; second source family for disputed interpretation | subject-matter reviewer                |
| tool capability                                      | installed version-matched help/output plus official documentation when available                      | tool/operator reviewer                 |
| time-sensitive external state                        | current authoritative observation with date and locator                                               | recency verifier                       |
| security, privacy, legal, financial, or safety claim | authoritative specialist source and human domain approval                                             | qualified human owner                  |
| inference or characteristic synergy                  | supporting facts, counterexample search, explicit uncertainty                                         | contradiction reviewer                 |

Publication outcomes are `accepted`, `accepted-with-limitations`, `revise`, or
`quarantine`. Majority vote cannot resolve contradictory primary sources. A
publication owner may publish only after a distinct validation receipt, target
claim, expected-base check, link/index validation, and sensitive-content scan.

## Consumer Guardrails

- Retrieve by objective and scope; do not inject the whole repository by
  default.
- Bind page ID, revision, freshness, and applicability into task context.
- Re-read owner sources before source mutation or a high-impact decision.
- Treat stale, superseded, low-confidence, contradictory, or unmatched-scope
  claims as limitations, not instructions.
- An agent may propose or validate knowledge but cannot self-grant publication,
  source ownership, decision acceptance, work scope, or tool-effect authority.
- Preserve dissent and unknowns. Do not manufacture consensus by spawning more
  instances of the same perspective.

## Relationships

- `knowledge:operation:evidence-cross-validation`
- [Knowledge Governance](../../loop-architecture/core/knowledge-governance.md)
- [Knowledge Discovery Hook](../../loop-architecture/hooks/knowledge-discovery.md)
- [Knowledge Change Publication Hook](../../loop-architecture/hooks/knowledge-change-publication.md)

## Retrieval Cues

`knowledge policy`, `truth`, `provenance`, `source reliability`, `confidence`,
`cross-validation`, `agent review`, `publication gate`, `stale knowledge`,
`contradictory claims`, `sensitive content`.

## Unknowns And Conflicts

No deterministic checker can prove the truth of prose or the independence of
reviewers. It can prove structural traceability and fail on missing metadata,
but content acceptance remains an evidence-backed review decision.

## Invalidation And Refresh

Refresh when the knowledge context schema, publication hooks, NIST AI RMF,
source classification, or sensitive-content policy changes. A stale policy
holds new publication at `draft` or `quarantine` until reviewed.

## Non-Authority Boundary

This policy does not accept product or architecture decisions, authorize agent
dispatch, mutate runtime claims, approve risky commands, or publish external
effects.

## Change History

- 2026-08-12: Established the artifact knowledge-store assurance and
  publication policy.

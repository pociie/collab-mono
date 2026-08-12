# Evidence Cross-Validation Agent Pattern

## Knowledge Identity

- Knowledge ID: `knowledge:operation:evidence-cross-validation`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `risk-calibrated research and knowledge publication across agent loops`
- Owners: `knowledge validation and publication owners`
- Tags: `agent-architecture, evidence, provenance, cross-validation, contradiction, confidence, publication`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on agent/knowledge contract change`
- Content revision: `multi-perspective assurance pattern 2026-08-12`

## Summary

Use a role-separated evidence pipeline when reusable knowledge can materially
influence architecture, domain, tool, safety, or delivery decisions. The
pattern gathers distinct evidence, challenges applicability and contradiction,
and leaves one publication owner. It scales down to one person with distinct
review passes for low-risk claims and scales up to independent specialists for
high-risk claims.

## Scope And Applicability

The pattern applies to knowledge creation and material refresh. It does not
require multiple agents for trivial, locally provable facts. It does require
perspective diversity and human specialist approval where security, privacy,
legal, financial, safety, or product-value authority is involved.

## Knowledge Claims

| Claim ID                    | Kind      | Statement                                                                                                                                                                                              | Confidence | Source refs                                                                                 |
| --------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------- |
| `claim:verify:provenance`   | fact      | W3C PROV distinguishes entities, activities, agents, derivation, attribution, revision, and primary-source relations that can preserve how knowledge was produced.                                     | high       | `source:w3c:prov-o`                                                                         |
| `claim:verify:perspectives` | fact      | NIST AI RMF calls for contextual risk assessment and broad, diverse input because actors can perceive trust characteristics differently.                                                               | high       | `source:nist:ai-rmf`                                                                        |
| `claim:verify:roles`        | inference | Separating evidence discovery, domain/applicability review, contradiction review, validation, and publication reduces shared blind spots only when each role has a distinct source or output contract. | high       | `source:nist:ai-rmf`, `source:local:agent-composition`, `source:local:knowledge-governance` |
| `claim:verify:no-vote`      | inference | Majority agreement is not a truth rule; unresolved primary-source conflict must remain explicit until a competent owner resolves applicability or authority.                                           | high       | `source:w3c:prov-o`, `source:local:knowledge-governance`                                    |

## Sources And Provenance

| Source ID                           | Authority        | Locator                                                                                      | Revision or observation                 | Supports                                          | Limitations                                                   |
| ----------------------------------- | ---------------- | -------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------- |
| `source:w3c:prov-o`                 | primary-external | [W3C PROV-O Recommendation](https://www.w3.org/TR/prov-o/)                                   | W3C Recommendation, observed 2026-08-12 | `claim:verify:provenance`, `claim:verify:no-vote` | Models provenance; it does not prescribe this agent topology. |
| `source:nist:ai-rmf`                | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                     | NIST AI 100-1, observed 2026-08-12      | `claim:verify:perspectives`, `claim:verify:roles` | AI risk framework; the role mapping is a local inference.     |
| `source:local:agent-composition`    | owner-document   | [Agent Composition Governance](../../loop-architecture/core/agent-composition-governance.md) | current branch revision                 | `claim:verify:roles`                              | Project loop contract, not external research.                 |
| `source:local:knowledge-governance` | owner-document   | [Knowledge Governance](../../loop-architecture/core/knowledge-governance.md)                 | current branch revision                 | `claim:verify:roles`, `claim:verify:no-vote`      | Store-neutral and report-only where noted.                    |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge architecture reviewer`
- Method: `provenance-model check, NIST perspective/risk check, local role and authority reconciliation`
- Residual uncertainty: `role separation improves process evidence but cannot guarantee factual truth or reviewer independence`

## Pattern Topology

```text
objective + risk class
  -> evidence scouts by source family
  -> independence/correlation register + sealed first-pass findings
  -> source/revision verifier
  -> domain and applicability reviewer
  -> contradiction/counterexample reviewer
  -> assurance validator
  -> one target claim + publication owner
  -> publication receipt + refresh notification
```

| Role                          | Distinct output                                                                | Must not do                                                               |
| ----------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| curator/coordinator           | objective, scope, risk class, source-family assignments, final evidence packet | pre-decide the conclusion or count repeated agents as independent sources |
| independence registrar        | source/model/prompt/retrieval correlation matrix and effective evidence count  | convert worker count into corroboration or discard dissent                |
| evidence scout                | source records and bounded claims from one declared source family              | publish or silently reconcile conflicts                                   |
| source/revision verifier      | identity, authority, version, date, digest, and locator check                  | decide domain applicability alone                                         |
| domain/applicability reviewer | meaning, scope, local owner alignment, and misuse risks                        | replace product/domain decision authority                                 |
| contradiction reviewer        | competing sources, counterexamples, correlated evidence, and failure scenarios | reject solely because a claim is unpopular                                |
| assurance validator           | gate decision, residual uncertainty, sensitive-content and relationship review | edit the candidate being independently accepted                           |
| publication owner             | target claim, base reconciliation, atomic publication, index and receipt       | change validated meaning without another review                           |

One person or agent may perform several low-risk passes, but the receipt must
say so and lower confidence for correlated review. High-impact publication uses
distinct assignments and a qualified human owner where required.

Researchers produce sealed first-pass findings before seeing the curator's
synthesis when anchoring risk is material. Preserve an immutable dissent and
contradiction register. A later summary may classify or resolve a disagreement,
but it cannot make the original evidence disappear.

Before treating a Dispatch as executed, verify the agent executable and
credentials, wait for the TUI or API surface to be ready, prove task input was
received after readiness, observe active completion capability, and settle the
terminal. A startup `input_accepted` receipt alone is not task execution
evidence.

## Category-Aware Cross-Validation

| Knowledge category                      | Primary evidence                                                 | Cross-check                                             | Escalation                                         |
| --------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| repository behavior                     | current source/config/schema/test plus owner document            | execute focused read-only or validation check           | module owner on contradiction                      |
| standard or theory                      | normative standard or original author/research                   | independent source family and applicability review      | subject-matter expert for disputed interpretation  |
| tool/framework capability               | installed version-matched help/schema/output                     | official current documentation and local project policy | tool owner before destructive or external effect   |
| time-sensitive fact                     | current authoritative endpoint/document with observed time       | second authoritative observation when impact warrants   | mark stale/unknown when freshness cannot be proved |
| architecture inference                  | verified facts plus explicit causal mechanism and scenario       | counterexample, sensitivity, and tradeoff review        | ADR decision owner                                 |
| product/domain value                    | accepted product/domain owner statement and evidence             | affected stakeholder/domain expert review               | human decision gate                                |
| safety/security/privacy/legal/financial | authoritative specialist source and applicable regulation/policy | independent qualified review and risk acceptance        | mandatory qualified human owner                    |

## Disagreement And Confidence

Classify disagreements as source identity, version, meaning, applicability,
measurement, or value/authority conflicts. Preserve both claims and their
provenance. Resolve facts through stronger direct evidence; resolve
applicability through the owning context; resolve value conflicts through the
authorized stakeholder. Never average incompatible claims into a vague
consensus.

Confidence considers source authority, directness, revision match,
independence, applicability, reproducibility, contradiction state, and
freshness. Model fluency, number of generated responses, and citation count
alone do not raise confidence.

## Publication Gate

The validator returns one of:

- `accepted`: evidence and applicability meet the policy;
- `accepted-with-limitations`: usable only with named uncertainty or scope;
- `revise`: correctable source, content, or relationship defect;
- `quarantine`: unsafe, contradictory, stale, ownerless, or unverifiable.

The publication owner then rechecks target/base digests, single-writer claims,
links, index membership, sensitive content, and exact validated content. Any
semantic edit after acceptance returns to validation.

## Relationships

- `knowledge:governance:repository-policy`
- `knowledge:architecture:characteristics-tradeoffs`
- `knowledge:tool:orca-cli`
- `knowledge:tool:git`

## Retrieval Cues

`multi-agent review`, `agent architecture`, `cross validation`, `truth check`,
`source verification`, `contradiction`, `confidence`, `provenance`, `critic`,
`publisher`, `knowledge assurance`.

## Unknowns And Conflicts

The cited standards do not prove that one exact agent topology is optimal.
This is a local architecture pattern derived from provenance, trustworthiness,
and existing loop separation-of-duty rules. Effectiveness should be measured
through rejected defects, correction rate, stale-use incidents, and review
latency before stronger enforcement.

## Invalidation And Refresh

Refresh on W3C provenance revision, NIST AI RMF revision, agent composition or
knowledge contract change, or evidence that role separation creates repeated
no-progress without improved defect detection.

## Non-Authority Boundary

This pattern does not authorize spawning agents, grant tool capabilities,
accept decisions, replace qualified humans, or publish shared knowledge.

## Change History

- 2026-08-12: Established category-aware, role-separated knowledge assurance
  and disagreement handling.

# Architecture Decision Records

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:decision-records`
- Knowledge type: `decision-context`
- Status: `current`
- Scope: `durable project and module architecture decisions`
- Owners: `architecture governance and named decision owners`
- Tags: `ADR, architecture-decision, rationale, consequence, supersession, tradeoff`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on ADR lifecycle-policy change`
- Content revision: `Nygard and SEI aligned baseline 2026-08-12`

## Summary

An ADR is a short durable record of one significant decision, its context,
status, and consequences. It preserves why an option was selected and how a
later decision changes it. It complements source-backed knowledge and fitness
checks; it is neither an encyclopedia nor automatic decision authority.

## Scope And Applicability

Create an ADR when a choice materially shapes structure, public contracts,
data, security, deployment, cross-context collaboration, operational cost, or
future options. Use ordinary plans or code comments for transient execution
details. Follow a repository-specific ADR location if one is established; the
template here defines content, not placement authority.

## Knowledge Claims

| Claim ID                      | Kind             | Statement                                                                                                                                                    | Confidence | Source refs                                                           |
| ----------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------- |
| `claim:adr:sections`          | fact             | The original Nygard format records title, context, decision, status, and all positive, negative, and neutral consequences.                                   | high       | `source:nygard:adr`                                                   |
| `claim:adr:lifecycle`         | fact             | A later decision can deprecate or supersede an earlier ADR while retaining the earlier context.                                                              | high       | `source:nygard:adr`                                                   |
| `claim:adr:tradeoff-evidence` | inference        | Linking an ADR to measurable quality scenarios, risks, sensitivity points, and tradeoff points makes its consequences more reviewable than adjectives alone. | high       | `source:sei:atam`, `source:local:characteristics`                     |
| `claim:adr:authority`         | decision-context | The local model requires a named decision owner or acceptance receipt; a generated or committed ADR is not self-accepting.                                   | high       | `source:local:engineering-model`, `source:local:knowledge-governance` |

## Sources And Provenance

| Source ID                           | Authority        | Locator                                                                                                                        | Revision or observation                     | Supports                                    | Limitations                                              |
| ----------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------- | -------------------------------------------------------- |
| `source:nygard:adr`                 | primary-external | [Michael Nygard, Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | original article, 2011; observed 2026-08-12 | `claim:adr:sections`, `claim:adr:lifecycle` | A concise practice report, not a normative standard.     |
| `source:sei:atam`                   | primary-external | [SEI ATAM collection](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/)                       | observed 2026-08-12                         | `claim:adr:tradeoff-evidence`               | ATAM evaluation is broader than an ADR.                  |
| `source:local:characteristics`      | owner-document   | [Architecture characteristics and tradeoffs](architecture-characteristics-and-tradeoffs.md)                                    | current page revision                       | `claim:adr:tradeoff-evidence`               | Evaluation guidance, not acceptance.                     |
| `source:local:engineering-model`    | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                       | current branch revision                     | `claim:adr:authority`                       | Project-specific.                                        |
| `source:local:knowledge-governance` | owner-document   | [Knowledge Governance](../governance/knowledge-governance.md)                                                                  | current branch revision                     | `claim:adr:authority`                       | Separates knowledge publication from decision authority. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `architecture decision-practice reviewer`
- Method: `original-author format check, ATAM evidence alignment, local authority review`
- Residual uncertainty: `the repository has not selected one canonical ADR directory or numbering authority in this slice`

## ADR Decision Protocol

1. Name the decision owner, affected value, scope, and status.
2. Separate verified context, constraints, assumptions, and unknowns.
3. Express driving characteristics as scenarios and measures.
4. Compare plausible options, including “do nothing,” for gains, losses,
   risks, reversibility, cost, and evidence quality.
5. State one decision in active voice and link the acceptance receipt.
6. Record positive, negative, neutral, operational, and deferred consequences.
7. Define fitness checks, revisit/expiry triggers, and rollback conditions.
8. Supersede rather than rewrite when a later decision changes the conclusion.

## Tradeoffs And Consequences

An ADR becomes weak when it records only the chosen technology. Capture the
mechanism by which the choice affects domain value and quality scenarios. Name
the costs paid by other stakeholders and any expected characteristic
combination. If evidence is incomplete, use `proposed` or an explicit
time-bounded experiment rather than presenting an inference as accepted fact.

## Decision Record Use

Use [the ADR template](../templates/architecture-decision-record.md). A single
ADR may link many knowledge claims, but it should resolve one consequential
choice. Decision context can be indexed here; mutable plan progress and runtime
status cannot.

## Relationships

- `knowledge:architecture:characteristics-tradeoffs`
- `knowledge:domain:ddd-strategic-design`
- `knowledge:governance:repository-policy`

## Retrieval Cues

`ADR`, `why was this chosen`, `architecture decision`, `decision status`,
`superseded`, `consequences`, `alternatives`, `revisit`, `rollback`, `fitness
function`.

## Unknowns And Conflicts

ADR formats vary. This page preserves the original compact content while adding
project-specific evidence and authority links. Those additions are local
policy, not claims about Nygard's original format.

## Invalidation And Refresh

Refresh when project decision authority, ADR placement, lifecycle vocabulary,
or engineering decision protocol changes. Revisit an individual ADR when its
assumptions, source versions, quality scenarios, or owner value changes.

## Non-Authority Boundary

This page and its template do not accept a decision, select an owner, waive
validation, or authorize implementation.

## Change History

- 2026-08-12: Established source-backed ADR lifecycle, tradeoff, and authority
  guidance.

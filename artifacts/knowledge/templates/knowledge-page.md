# <Knowledge Page Title>

## Knowledge Identity

- Knowledge ID: `<stable-id>`
- Knowledge type: `<concept|system|decision-context|procedure|source-analysis|work-item-research|snapshot>`
- Status: `<draft|current|superseded|archived>`
- Scope: `<applicability boundary>`
- Owners: `<content owner and review role>`
- Tags: `<retrieval tags>`
- Last reviewed: `<YYYY-MM-DD>`
- Review cadence: `<duration or event-driven>`
- Content revision: `<commit, digest, version, or observed baseline>`
- Reuse role: `<portable claim set, reusable procedure, source analysis, or capability profile>`

## Summary

State what this page lets a fresh worker understand.

## Scope And Applicability

Name included and excluded contexts, prerequisites, versions, and consumers.

For every material claim, make includes, excludes, prerequisites, target or
version constraints, limitations, uncertainty, and valid-as-of/expiry visible
in the claim statement or a directly related applicability section.

## Knowledge Claims

| Claim ID     | Epistemic kind         | Reusable roles         | Statement         | Confidence             | Source refs   |
| ------------ | ---------------------- | ---------------------- | ----------------- | ---------------------- | ------------- |
| `claim:<id>` | `<allowed claim kind>` | `<zero or more roles>` | `<bounded claim>` | `<allowed confidence>` | `source:<id>` |

Keep epistemic kind separate from reusable role. Roles may include constraint,
rule, decision, rationale, procedure, example, evidence, interface, risk,
exception, or assumption. A task Projection may apply additional roles without
rewriting this reusable page.

## Sources And Provenance

| Source ID     | Authority             | Locator                                         | Revision or observation        | Supports      | Limitations |
| ------------- | --------------------- | ----------------------------------------------- | ------------------------------ | ------------- | ----------- |
| `source:<id>` | `<allowed authority>` | `<relative path, URL, or reproducible command>` | `<revision and observed date>` | `<claim ids>` | `<limits>`  |

## Verification Record

- Decision: `<accepted|accepted-with-limitations|revise|quarantine>`
- Verified by: `<distinct review role or authorized owner>`
- Method: `<category-specific checks and contradiction review>`
- Residual uncertainty: `<bounded unknowns>`

Record reviewer/source correlation when several agents or models contributed.
Agent count and repeated secondary sources do not establish independence.

## Transformation And Evaluation

When content is parsed, summarized, normalized, redacted, translated, merged,
or otherwise derived, record input/output refs and digests, method/tool
revision, assumptions, and whether the transformation is lossy. Record
evaluation dimensions, dataset/evaluator revision, thresholds, results,
uncertainty, limitations, and independent validator when the page informs a
material use.

For derived claims, record `origin: derived`, input claim refs, derivation rule
or method, confidence, assumptions, limitations, verification state, and
applicability. Review never silently converts a derived inference into a source
fact.

## Relationships

Link related knowledge IDs, owner documents, decisions, issues, plans, and
contracts.

## Retrieval Cues

List questions, aliases, symptoms, paths, symbols, and task language.

## Unknowns And Conflicts

Preserve contradictory claims, source limitations, and unresolved ownership.

## Invalidation And Refresh

Name refresh triggers, handling for stale content, and the review owner.

## Non-Authority Boundary

State what reading or updating this page cannot authorize.

## Change History

Summarize material revisions without session or terminal history.

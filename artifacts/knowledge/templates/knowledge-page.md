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

## Context And Domain Facets

| Facet ID     | Dimension | Scheme and value refs | Scope and combination rule | Valid interval or observed at | Evidence refs  | Limitations         |
| ------------ | --------- | --------------------- | -------------------------- | ----------------------------- | -------------- | ------------------- | -------------- | --------------------- | ----------------------- | -------------------------------------- | ---------------------------------------- | -------------------------------------------- | --------------- | ---------- |
| `facet:<id>` | `<domain  | temporal              | situational                | technical-environment         | organizational | cultural-linguistic | jurisdictional | stakeholder-viewpoint | historical-background>` | `<scheme ref>; <value ref or unknown>` | `<where it applies and how it combines>` | `<interval, observation, or not-applicable>` | `<source refs>` | `<limits>` |

Facets are repeatable, source-scoped applicability statements. They are not
taxonomy children, intrinsic properties of people, evidence quality, authority,
or permission. Preserve `unknown` instead of inferring a culture, language,
jurisdiction, environment, or stakeholder viewpoint from identity or location.

## Semantic Model And Typed Relationships

| Concept ID     | Concept type | Abstraction level | Scheme ref | Scope note | Claim refs |
| -------------- | ------------ | ----------------- | ---------- | ---------- | ---------- | --------- | ----------- | ----------------- | -------------- | -------------------------- | -------------- |
| `concept:<id>` | `<instance   | artifact          | mechanism  | pattern    | capability | principle | metamodel>` | `<A0 through A6>` | `<scheme ref>` | `<meaning and exclusions>` | `<claim refs>` |

| Relation ID     | Source ref      | Relation type | Target ref  | Origin  | Claim/evidence refs | Context facet refs |
| --------------- | --------------- | ------------- | ----------- | ------- | ------------------- | ------------------ | ---- | ---------- | -------- | ----------- | ---------- | ------------ | --------------- | ------------------- | --------------------- | ---------------- | -------- | -------------- |
| `relation:<id>` | `<concept ref>` | `<is_a        | instance_of | part_of | realizes            | implements         | uses | depends_on | supports | contradicts | related_to | supersedes>` | `<concept ref>` | `<explicit_authored | deterministic_derived | model_inferred>` | `<refs>` | `<facet refs>` |

Use only relations explicitly supported by the page. Do not infer typed edges
from folder nesting or Markdown links. Keep `is_a`, `part_of`, implementation,
dependency, association, provenance, and projection relations distinct.

## Projection Materialization Profiles

| Profile ID     | Record kind               | Purpose and eligible consumer | Canonical inputs and selection rule | Maximum disclosure               | Materialization and persistence boundary | Refresh, deletion, and fallback | Authority effect                                        |
| -------------- | ------------------------- | ----------------------------- | ----------------------------------- | -------------------------------- | ---------------------------------------- | ------------------------------- | ------------------------------------------------------- | ------------------------------ | ------ |
| `profile:<id>` | `<knowledge-projection/v1 | execution-context/v1          | knowledge-graph-projection/v1>`     | `<bounded purpose and consumer>` | `<claim/source refs and exclusions>`     | `<D0 through D4>`               | `<durable profile, ephemeral record, or derived graph>` | `<triggers and safe fallback>` | `none` |

Markdown stores a human-readable materialization profile, not a substitute for
the exact machine record. A reusable page may describe all three record kinds,
but an `execution-context/v1` instance remains consumer-specific and outside
the reusable store. Graph output is disposable and reconstructable from exact
source/projection digests.

## Bias And Coverage Assurance

| Bias ID     | Bias class | Stage | Risk mechanism              | Detection evidence | Mitigation and counterevidence | Residual limitation | Review owner   |
| ----------- | ---------- | ----- | --------------------------- | ------------------ | ------------------------------ | ------------------- | -------------- | --------- | ---------- | ----------- | ---------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | --------------------------------------------- | ------------------ | -------- |
| `bias:<id>` | `<systemic | human | statistical-computational>` | `<demand           | collection                     | classification      | transformation | retrieval | evaluation | publication | feedback>` | `<selection, exclusion, framing, ranking, language, temporal, survivorship, or other mechanism>` | `<coverage map, dissent, source-family, cohort, or evaluation refs>` | `<bounded control and retained alternatives>` | `<remaining risk>` | `<role>` |

Do not claim that a repository or page is bias-free. Record included and
excluded source families, missing viewpoints, conflicting evidence,
classification alternatives, lossy transformations, retrieval exposure, and
feedback effects. Mandatory provenance, non-discrimination, privacy, cultural
non-essentialism, and material-counterevidence failures cannot be compensated
by document count, popularity, confidence, or an aggregate score.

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

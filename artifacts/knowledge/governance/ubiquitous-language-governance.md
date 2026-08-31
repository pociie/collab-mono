# Engineering Ubiquitous Language Governance

## Knowledge Identity

- Knowledge ID: `knowledge:governance:engineering-ubiquitous-language`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `shared engineering language across reusable artifacts, runtime orchestration, source control, and work tracking`
- Owners: `knowledge architecture and Loop Architecture maintainers`
- Tags: `ubiquitous-language, vocabulary, anti-corruption-layer, contracts, migration`
- Last reviewed: `2026-08-29`
- Review cadence: `180 days or on a shared schema, lifecycle, provider mapping, or vocabulary change`
- Content revision: `bounded-context Agent consumption and handoff revision 2026-08-29`
- Reuse role: `portable terminology and vocabulary-change procedure`

## Summary

This page defines the canonical engineering terms used across project artifact
families and the procedure for mapping provider vocabulary without collapsing
distinct concepts. The companion
[machine-readable vocabulary](./vocabularies/engineering-ubiquitous-language-vocabulary.json)
is the operational projection for future linting, discovery, migration, and
contract checks. The companion
[Engineering Bounded Context Map](./vocabularies/engineering-bounded-context-map.json)
names model boundaries and their translation relationships. This page remains
the human-readable claim and change owner.

## Scope And Applicability

Apply this knowledge to shared artifact schemas, headings, enums, lifecycle
transitions, authority language, evidence interpretation, and provider
anti-corruption mappings. Domain modules retain ownership of their business
language, adapters retain external API terms, and the vocabulary does not
authorize automatic prose-wide replacement or a runtime effect.

## Knowledge Claims

| Claim ID                                            | Kind | Statement                                                                                                                                                                                                                                                                                                  | Confidence | Source refs                                                                     |
| --------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| `claim:language:canonical-concept-identity`         | fact | One shared concept keeps one canonical name while distinct goal, work, runtime, evidence, and status concepts remain separate.                                                                                                                                                                             | high       | `source:local:engineering-operating-model`, `source:local:responsibility-spec`  |
| `claim:language:provider-mapping-boundary`          | fact | Provider nouns enter shared contracts only through an explicit mapping and do not carry provider-local lifecycle or authority.                                                                                                                                                                             | high       | `source:local:engineering-operating-model`, `source:local:knowledge-governance` |
| `claim:language:machine-readable-operational-view`  | fact | The JSON vocabulary is a report-only operational projection whose evolution is governed by the claims and migration rules here.                                                                                                                                                                            | high       | `source:local:vocabulary`, `source:local:knowledge-governance`                  |
| `claim:language:bounded-context-local-meaning`      | fact | A Ubiquitous Language is coherent inside an explicitly named bounded context; the same word cannot be assumed to carry the same model meaning elsewhere.                                                                                                                                                   | high       | `source:ddd:reference`, `source:local:context-map`                              |
| `claim:language:cross-context-explicit-translation` | fact | Communication across bounded contexts must name their relationship and preserve explicit translation, sharing, isolation, and influence boundaries.                                                                                                                                                        | high       | `source:ddd:reference`, `source:local:context-map`                              |
| `claim:language:semantic-boundary-consumption`      | fact | Every user, software-Agent, or human-Agent semantic boundary binds each material requirement to its concern, exact Bounded Context and vocabulary revision; cross-context consumption requires translation and receiver acknowledgement rather than Profile identity, prompt fluency, or lexical equality. | high       | `source:local:requirement-context-handoff`, `source:local:context-map`          |

## Sources And Provenance

| Source ID                                  | Authority        | Locator                                                                                                                              | Revision or observation                                 | Supports                                                                                                                                            | Limitations                                                                               |
| ------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `source:local:engineering-operating-model` | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                             | current repository revision, reviewed 2026-08-26        | `claim:language:canonical-concept-identity`, `claim:language:provider-mapping-boundary`                                                             | Decision support does not grant runtime or acceptance authority.                          |
| `source:local:responsibility-spec`         | owner-document   | [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md) | current repository revision, reviewed 2026-08-26        | `claim:language:canonical-concept-identity`                                                                                                         | Covers artifact-family responsibility, not every domain term.                             |
| `source:local:knowledge-governance`        | owner-document   | [Knowledge Governance](./knowledge-governance.md)                                                                                    | current repository revision, reviewed 2026-08-26        | `claim:language:provider-mapping-boundary`, `claim:language:machine-readable-operational-view`                                                      | Knowledge publication remains separate from adapter/runtime activation.                   |
| `source:local:vocabulary`                  | owner-document   | [Engineering Ubiquitous Language Vocabulary](./vocabularies/engineering-ubiquitous-language-vocabulary.json)                         | schema version 1, reviewed 2026-08-26                   | `claim:language:machine-readable-operational-view`                                                                                                  | Report-only data; it does not independently change consumer contracts.                    |
| `source:local:context-map`                 | owner-document   | [Engineering Bounded Context Map](./vocabularies/engineering-bounded-context-map.json)                                               | schema version 1, reviewed 2026-08-29                   | `claim:language:bounded-context-local-meaning`, `claim:language:cross-context-explicit-translation`, `claim:language:semantic-boundary-consumption` | Initial engineering contexts only; domain owners must extend it with evidence.            |
| `source:local:requirement-context-handoff` | owner-document   | [Requirement Context Handoff Contract](../../agent-loop/meta/requirement-context-handoff/contract.md)                                | current repository revision, reviewed 2026-08-29        | `claim:language:semantic-boundary-consumption`                                                                                                      | Meta Loop consumer contract; it does not own domain definitions, transport, or authority. |
| `source:ddd:reference`                     | primary-external | [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)                | Eric Evans, 2015 reference edition, observed 2026-08-29 | `claim:language:bounded-context-local-meaning`, `claim:language:cross-context-explicit-translation`                                                 | Pattern definitions require project-specific owners and mappings.                         |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge architecture reviewer`
- Method: `native-owner classification, claim-to-source comparison, vocabulary structure review, and link validation`
- Residual uncertainty: `future enforcement scope requires representative false-positive evidence and an accepted lifecycle transition`

## Purpose

This document defines one project language for loop architecture, agent loops,
runtime orchestration, source control, and work tracking. Consistency means the
same concept keeps the same canonical name. It does not mean collapsing
different concepts into one convenient word.

The machine-readable vocabulary lives in
[`vocabularies/engineering-ubiquitous-language-vocabulary.json`](./vocabularies/engineering-ubiquitous-language-vocabulary.json).
Provider terms enter common contracts only through an explicit anti-corruption
mapping.

## Canonical Terms

| Term                              | Meaning                                                                                                                                   | Must not be used as                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| goal                              | desired user or product outcome                                                                                                           | a runtime Task                                           |
| objective                         | bounded outcome of one coordinated Run                                                                                                    | an issue title or individual command                     |
| work item                         | durable unit of intent, dependency, decision, and acceptance                                                                              | live execution state                                     |
| plan                              | versioned route from objective to slices and validation                                                                                   | mutable runtime ledger                                   |
| phase                             | ordered plan contract with its own revision and gate                                                                                      | generic synonym for any Task                             |
| slice                             | bounded delivery unit with ownership and acceptance                                                                                       | worker attempt                                           |
| Run                               | orchestration namespace, inbox, and lifecycle scope                                                                                       | chat session or Git worktree                             |
| Task                              | executable dependency-graph node inside a Run                                                                                             | issue, plan, or worker                                   |
| Dispatch                          | one assignment attempt for a Task                                                                                                         | durable ownership                                        |
| worker                            | runtime executor of a Dispatch                                                                                                            | reusable agent profile                                   |
| agent profile                     | reusable role, evidence, skill, stop, and reporting contract                                                                              | live worker identity                                     |
| Agent Persona                     | goal-conditioned stance, communication, epistemic, and collaboration envelope                                                             | identity, expertise, permission, or authority            |
| bounded context                   | named boundary in which one domain model and language have explicit meaning                                                               | conversation context or token window                     |
| requirement-context resolution    | task- and receiver-bound resolution of requirements, concerns, semantic identities, translation, conflicts, unknowns, and acknowledgement | Agent home-domain declaration, prompt body, or authority |
| assignment                        | revision-bound role and authority binding                                                                                                 | role profile alone                                       |
| work session                      | resumable execution context for one assignment                                                                                            | Run by default                                           |
| runtime memory                    | runtime-owned canonical state rooted at `.collab/memory`                                                                                  | portable artifact root or work session                   |
| worktree                          | Git checkout with an independent index and working tree                                                                                   | Orca lineage or branch                                   |
| contribution                      | source, finding, validation, or decision output offered to fan-in                                                                         | automatic integration                                    |
| artifact                          | durable, addressable project content                                                                                                      | every temporary observation                              |
| evidence                          | observed, declared, decided, or inferred fact with a reference                                                                            | hidden reasoning                                         |
| receipt                           | immutable record of delivery, acknowledgement, validation, or effect                                                                      | permission by itself                                     |
| handoff                           | explicit ownership transfer with acceptance                                                                                               | ordinary message or delegation                           |
| cross-context handoff translation | source-to-target model mapping with protected meanings, unknowns, validation, and receiver acknowledgement                                | lexical replacement or message delivery                  |
| state                             | normalized current condition on one axis                                                                                                  | lifecycle event or final outcome                         |
| event                             | immutable fact that may change a projection                                                                                               | current state                                            |
| status                            | provider-facing or human-facing projection of state                                                                                       | cross-axis authority                                     |
| outcome                           | terminal result of a bounded attempt or decision                                                                                          | proof of delivery/integration                            |
| metric observation                | catalog-aligned aggregate with population, window, unit, quality, and source refs                                                         | raw event or decision                                    |
| signal                            | bounded interpretation of one or more metric observations                                                                                 | authority, alert action, or completion                   |
| dashboard                         | replaceable projection of observations and signals                                                                                        | canonical fact store                                     |

## Provider Anti-Corruption Mappings

- A GitHub `issue` maps to a work-item adapter record. Its labels, assignee,
  checkbox, and open/closed status do not directly define normalized work state.
- An Orca `Run`, `Task`, `Dispatch`, `worker`, `terminal`, and `worktree` keep
  their exact runtime meanings. They are never flattened into “agent” or “job”.
- A Git `branch`, `commit`, `tree`, and `worktree` are contribution evidence.
  Orca parent/child lineage and Git ancestry are separate graphs.
- Provider `agent`, `thread`, `conversation`, `session`, or continuation ids are
  adapter-local refs until mapped to assignment or work-session contracts.
- A message transport's `sent` or `delivered` state is not an acknowledgement,
  plan acceptance, Task mutation, or effect receipt.

Provider-specific nouns are allowed in adapter instructions, exact CLI
examples, evidence refs, and compatibility notes. Common governance must name
the canonical concept first, then the provider mapping.

## Agent Language Use And Cross-Context Handoff

An Agent Profile does not absorb the whole Knowledge store and does not declare
one permanent home domain. At each actual message boundary, the Requirement
Context Handoff Meta Loop binds the current statements to exact concerns,
Knowledge/vocabulary revisions, Bounded Contexts, terms, meanings, excluded
meanings, conflicts, and unknowns. The receiver gets only the relevant context
slices.

When sender and receiver use different bounded contexts, their handoff must
select an existing Context Map relationship and produce an explicit semantic
mapping. Identity mapping is eligible only for a term published in both
contexts with the same protected meaning. Otherwise use a Published Language,
an Anti-Corruption Layer, or another reviewed relationship. Preserve unknowns,
conflicts, protected claims, ownership disposition, independent semantic
validation, and receiver acknowledgement. A delivered message is not a
semantically accepted handoff.

The reusable consumption and handoff shapes live in
[Requirement Context Handoff](../../agent-loop/meta/requirement-context-handoff/contract.md).
Knowledge remains the definition and Context Map owner; the Meta Loop owns
reconciliation, the Gate owns semantic-consumption eligibility, and the sender
and receiver retain statement and acknowledgement responsibility.

## Writing Rules

1. Use the canonical term in headings, schemas, enums, role purpose, and state
   transitions.
2. On first provider-specific use, write “canonical term (provider term)”.
3. Use `Ref` suffixes for opaque references and `Id` only for identities owned
   by the current contract.
4. Use `revision` for a mutable contract generation, `attempt` for repeat
   execution, and `epoch` only for recovery invalidation boundaries.
5. Do not rename external APIs merely for prose consistency. Map them.
6. Do not globally ban ambiguous English words. Check only contract surfaces or
   require an explicit mapping, because context can make the same word valid.
7. When a new term is needed, add definition, excluded meaning, owner,
   provider mappings, and migration aliases before using it as a schema key.
8. When a term crosses a bounded context, name the relationship and translation
   instead of assuming equal spelling means equal model meaning.

## Change And Migration

A language change is a contract change when it changes a schema key, enum,
public package term, lifecycle transition, authority meaning, or evidence
interpretation. It requires an impact review, compatibility alias where needed,
and validation of all affected producers and consumers.

Documentation-only aliases may be migrated incrementally. An alias has one
canonical target, scope, deprecation state, and removal criterion. Ambiguous
aliases such as `job`, `agent`, `session`, `task status`, and `done` must be
qualified instead of silently normalized.

`futureSessionIntegration` remains a read-compatible deprecated profile field
for version 1 inputs. New profiles and normalized outputs use
`runtimeMemoryIntegration`; portable artifacts reach `.collab/memory` only
through a resolved runtime adapter.

## Ownership And Fitness

Knowledge governance owns shared engineering terms and the Context Map. Domain
modules own their business language. Requirement Context Handoff owns
task-bound semantic reconciliation without redefining either. Adapters own
mappings to external tools.
Fitness starts report-only:
it checks vocabulary structure, duplicate canonical ids, ambiguous aliases,
and required mappings on selected contract surfaces. After repeated accepted
runs, a narrow check may be promoted; prose-wide word replacement is forbidden.

## Relationships

- Specializes the repository-wide [Knowledge Governance](./knowledge-governance.md)
  for canonical engineering terminology.
- Supplies shared terminology to the
  [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md).
- Relates to [DDD Strategic Design](../domain/ddd-strategic-design.md), while
  leaving bounded-context business language with its domain owner.
- Supplies the Context Map and vocabulary to the
  [Requirement Context Handoff Contract](../../agent-loop/meta/requirement-context-handoff/contract.md).

## Retrieval Cues

Retrieve this page for canonical engineering terms, ambiguous aliases,
provider anti-corruption mapping, schema naming, lifecycle vocabulary, and
language migration. Retrieve the JSON companion when a machine consumer needs
stable term IDs, definitions, or excluded meanings.

## Unknowns And Conflicts

- The vocabulary is not yet a promoted repository-wide hard gate.
- Provider-specific aliases may remain undiscovered until an adapter or schema
  consumer is inspected.
- A domain term that conflicts with a shared term requires an explicit bounded
  context rather than silent normalization.

## Invalidation And Refresh

Refresh this page and its JSON projection together when a canonical term,
excluded meaning, schema key, lifecycle state, authority meaning, provider
mapping, or migration alias changes. Invalidate a claim when its cited owner
contract is superseded or a machine projection no longer matches this page.

## Non-Authority Boundary

This knowledge and its machine-readable projection have `authorityEffect:
none`. Retrieval, linting, or vocabulary conformance does not grant work scope,
runtime activation, migration permission, acceptance, integration, or an
external effect.

## Change History

- `2026-08-26`: moved from the Loop Architecture `core` compatibility surface
  into the reusable Knowledge store and bound the machine-readable vocabulary
  as an operational companion.
- `2026-08-29`: added the Knowledge-owned Engineering Bounded Context Map and
  explicit semantic translation requirements, then moved consumption from a
  fixed Agent binding to the pattern-independent Requirement Context Handoff
  Meta Loop and Gate.

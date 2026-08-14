# Team Knowledge-Mediated Collaboration

## Knowledge Identity

- Knowledge ID: `knowledge:operation:team-knowledge-mediated-collaboration`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `source-backed team knowledge discovery, AI-assisted cross-context translation, and human mediation for project work`
- Owners: `team knowledge publication owner, participating Domain Stewards, and project management owner`
- Tags: `DDD, team-knowledge, context-map, translation, mediation, AI-inference, knowledge-context`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on team knowledge, context boundary, public contract, knowledge contract, or role policy change`
- Content revision: `team-knowledge-mediated-collaboration/v1`

## Summary

Cross-team collaboration should be derived from the current work goal and the
smallest applicable source-backed knowledge of the participating teams. A fixed
provider-consumer table is useful as a dated observation but is not durable
organization authority. AI can compare terms, invariants, public contracts, and
alternatives to propose translation or mediation; accountable humans decide
meaning, roles, priority, review, integration, and effects.

## Scope And Applicability

Use this procedure when one work item may cross bounded contexts, depend on
another team's public contract, or use terms whose meaning differs by context.
It complements DDD strategic design, knowledge contextualization, and
work-item governance. It does not require cross-team mediation for a clearly
internal change and does not create a permanent team relationship from one
interaction.

## Knowledge Claims

| Claim ID                                      | Kind      | Statement                                                                                                                                           | Confidence | Source refs                                                         |
| --------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `claim:team-knowledge:contextual-language`    | fact      | Ubiquitous Language is scoped to a Bounded Context; one global vocabulary is not required.                                                          | high       | `source:knowledge:ddd-strategic-design`                             |
| `claim:team-knowledge:dynamic-selection`      | procedure | Select primary and affected team knowledge from the current goal, sources, public contracts, and refresh triggers rather than a fixed pair matrix.  | high       | `source:local:team-mediation`, `source:local:team-registry`         |
| `claim:team-knowledge:inference-limit`        | decision  | AI output is a proposal with sources, alternatives, confidence, unknowns, and invalidation conditions; it does not supply work or effect authority. | high       | `source:knowledge:contextualization`, `source:local:team-mediation` |
| `claim:team-knowledge:publication-separation` | procedure | Accepted reusable insight is published by one owner through a knowledge change; inference never silently rewrites the team store.                   | high       | `source:knowledge:contextualization`, `source:local:agent-workflow` |

## Sources And Provenance

| Source ID                               | Authority      | Locator                                                                        | Revision or observation                  | Supports                                                | Limitations                                     |
| --------------------------------------- | -------------- | ------------------------------------------------------------------------------ | ---------------------------------------- | ------------------------------------------------------- | ----------------------------------------------- |
| `source:knowledge:ddd-strategic-design` | owner-document | `artifacts/knowledge/domain/ddd-strategic-design.md`                           | current branch                           | context-scoped language and context maps                | does not assign current project teams           |
| `source:knowledge:contextualization`    | owner-document | `artifacts/knowledge/operations/knowledge-projection-and-contextualization.md` | current branch                           | purpose-bound selection, derivation, conflict, feedback | does not decide domain meaning                  |
| `source:local:team-registry`            | owner-document | `config/github/team-responsibility-registry.json`                              | `github-team-responsibility-registry/v1` | current team knowledge homes and bootstrap candidates   | provider state remains mutable                  |
| `source:local:team-mediation`           | owner-document | `docs/project-management/team-knowledge-mediation.md`                          | current branch                           | Collab inference and mediation procedure                | work-item confirmation still required           |
| `source:local:agent-workflow`           | owner-document | `docs/operations/agent-workflow.md`                                            | current branch                           | knowledge publication and non-authority separation      | runtime/provider observations must be refreshed |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `team collaboration and knowledge-governance author review`
- Method: `DDD context boundary, existing knowledge-context contract, current team registry, and work-item authority comparison`
- Residual uncertainty: `future staff, domain insight, actual interaction frequency, and independent reviewer availability cannot be inferred`

## Procedure

1. Define the work goal, terminal outcome, non-scope, authority, and failure
   concerns.
2. Query current team knowledge homes and owning module/public-contract sources.
3. Select the smallest applicable set and preserve excluded candidates,
   revisions/digests, freshness, and contradictions.
4. Compare terms, invariants, and contact points without globally normalizing
   context-local language.
5. Generate multiple translation or mediation candidates. Record semantic loss,
   ambiguity, confidence, unknowns, and the consequence of a wrong mapping.
6. Route domain meaning to participating Domain Stewards, material tradeoffs to
   Product Decision Owner, integration to Integration Owner, effects to Effect
   Owner, and exact-candidate validation to an eligible Review Partner.
7. Bind the accepted proposal to the Issue/PR and implement translation only at
   the accepted public contract, adapter, read-model, or composition boundary.
8. After completion, propose reusable knowledge changes through one publication
   owner and revalidate affected consumers.

## Pattern Selection Heuristics

- Anti-Corruption Layer when the consumer must preserve its model from provider
  internals.
- Published Language when a provider owns a stable, versioned exchange model.
- Read Model when a consumer needs a purpose-specific projection without state
  ownership.
- X-as-a-Service/Platform as a Service when a reusable capability has verified
  consumers and an explicit service contract.
- Partnership or Shared Kernel only through an accepted narrow co-ownership
  decision.
- Conformist mapping only inside an external-provider adapter whose vocabulary
  cannot be changed.
- Human mediation when meaning or product priority cannot be resolved by a
  technical mapping.

These are candidates, not permanent team-pair assignments.

## Relationships

- `knowledge:domain:ddd-strategic-design`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:operation:domain-team-work-category-role-model`
- [Team Knowledge Mediation](../../../docs/project-management/team-knowledge-mediation.md)
- [Human Resources](../../../docs/human-resources/README.md)

## Retrieval Cues

`team knowledge`, `cross-team translation`, `context mediation`, `dynamic
interaction`, `AI inference`, `bounded context`, `semantic loss`, `knowledge
context`, `Domain Steward`.

## Unknowns And Conflicts

Team pages are curated sources, not proof of complete domain discovery. The
same cue can be relevant to several contexts. Missing owners, contradictory
invariants, stale public contracts, low-confidence mapping, or unavailable
independent review must remain visible and may block execution.

## Invalidation And Refresh

Refresh when a team knowledge page, module boundary, public contract, accepted
context map, knowledge-context schema, GitHub team, role policy, or repeated
cross-team interaction changes. Recompose rather than reusing a stale inferred
relationship.

## Non-Authority Boundary

This page does not select a primary team, assign a person, publish a knowledge
change, approve a translation, edit source, mutate GitHub/Orca/Git, accept a
review, integrate a contribution, or authorize an effect.

## Change History

- 2026-08-13: Established source-backed team knowledge selection and
  AI-assisted, human-confirmed translation/mediation without a fixed
  provider-consumer matrix.

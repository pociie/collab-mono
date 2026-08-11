# Engineering Ubiquitous Language Governance

## Purpose

This document defines one project language for loop architecture, agent loops,
runtime orchestration, source control, and work tracking. Consistency means the
same concept keeps the same canonical name. It does not mean collapsing
different concepts into one convenient word.

The machine-readable vocabulary lives in
`package/engineering-ubiquitous-language-vocabulary.json`. Provider terms enter
common contracts only through an explicit anti-corruption mapping.

## Canonical Terms

| Term               | Meaning                                                                           | Must not be used as                    |
| ------------------ | --------------------------------------------------------------------------------- | -------------------------------------- |
| goal               | desired user or product outcome                                                   | a runtime Task                         |
| objective          | bounded outcome of one coordinated Run                                            | an issue title or individual command   |
| work item          | durable unit of intent, dependency, decision, and acceptance                      | live execution state                   |
| plan               | versioned route from objective to slices and validation                           | mutable runtime ledger                 |
| phase              | ordered plan contract with its own revision and gate                              | generic synonym for any Task           |
| slice              | bounded delivery unit with ownership and acceptance                               | worker attempt                         |
| Run                | orchestration namespace, inbox, and lifecycle scope                               | chat session or Git worktree           |
| Task               | executable dependency-graph node inside a Run                                     | issue, plan, or worker                 |
| Dispatch           | one assignment attempt for a Task                                                 | durable ownership                      |
| worker             | runtime executor of a Dispatch                                                    | reusable agent profile                 |
| agent profile      | reusable role, evidence, skill, stop, and reporting contract                      | live worker identity                   |
| assignment         | revision-bound role and authority binding                                         | role profile alone                     |
| work session       | resumable execution context for one assignment                                    | Run by default                         |
| runtime memory     | runtime-owned canonical state rooted at `.collab/memory`                          | portable artifact root or work session |
| worktree           | Git checkout with an independent index and working tree                           | Orca lineage or branch                 |
| contribution       | source, finding, validation, or decision output offered to fan-in                 | automatic integration                  |
| artifact           | durable, addressable project content                                              | every temporary observation            |
| evidence           | observed, declared, decided, or inferred fact with a reference                    | hidden reasoning                       |
| receipt            | immutable record of delivery, acknowledgement, validation, or effect              | permission by itself                   |
| handoff            | explicit ownership transfer with acceptance                                       | ordinary message or delegation         |
| state              | normalized current condition on one axis                                          | lifecycle event or final outcome       |
| event              | immutable fact that may change a projection                                       | current state                          |
| status             | provider-facing or human-facing projection of state                               | cross-axis authority                   |
| outcome            | terminal result of a bounded attempt or decision                                  | proof of delivery/integration          |
| metric observation | catalog-aligned aggregate with population, window, unit, quality, and source refs | raw event or decision                  |
| signal             | bounded interpretation of one or more metric observations                         | authority, alert action, or completion |
| dashboard          | replaceable projection of observations and signals                                | canonical fact store                   |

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

Loop architecture owns common terms. Domain modules own their business
language. Adapters own mappings to external tools. Fitness starts report-only:
it checks vocabulary structure, duplicate canonical ids, ambiguous aliases,
and required mappings on selected contract surfaces. After repeated accepted
runs, a narrow check may be promoted; prose-wide word replacement is forbidden.

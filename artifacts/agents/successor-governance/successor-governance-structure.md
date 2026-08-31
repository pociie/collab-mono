# Successor Governance Agent Structure

## Purpose

This package defines reusable, person-neutral profiles for turning an explicit
post-completion outcome into one bounded successor activation candidate and for
using an engineering-user persona without fabricating human evidence.

The profiles coordinate and prepare. They do not grant collection, review,
source, Git, provider, runtime, hard-gate, acceptance, or merge authority.

## Responsibility Boundary

| Role                                   | Owns                                                                                        | Does not own                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| successor activation coordinator       | intent normalization, successor classification, profile coverage, typed handoffs            | implicit selection, effect authorization, acceptance, runtime activation |
| engineering-user persona curator       | declared-preference projection, scope, expiry, evidence class, correction lineage           | impersonation, consent creation, observed response, reviewer identity    |
| self-pilot session facilitator         | question presentation, order/randomization, actual-response capture, rubric completeness    | answering for the user, consent, analysis acceptance, population claims  |
| self-pilot analysis/settlement curator | bounded within-person analysis, uncertainty, rights reconciliation and settlement candidate | fabricated responses, cross-user claims, publication or acceptance       |
| existing effect owners                 | their separately authorized collection, review, delivery, runtime, or gate stage            | adjacent role authority                                                  |

## Persona Rule

Persona shapes stance, communication, evidence selection, and bounded task
preferences. It never becomes an identity, participant response, competence
credential, permission, approval, or acceptance receipt.

For a one-person environment, an instance projection may name one
`engineering-user:*` subject and retain explicitly declared single-user preferences. A
synthetic persona supports only synthetic scenario testing. A descriptive
self-pilot claim requires an actual response from that participant, a current consent
and data-treatment decision, and a distinct facilitator record.

## Package Layout

```text
artifacts/agents/successor-governance/
  successor-governance-structure.md
  agents/
    successor-activation-coordinator.yaml
    engineering-user-persona-curator.yaml
    self-pilot-session-facilitator.yaml
    self-pilot-analysis-settlement-curator.yaml
  references/
    successor-agent-operation.md
```

## Reuse And Composition

The coordinator reuses registered profiles before dynamic synthesis. Collection
uses `evidence-governance`; independent review uses `assurance`; source and PR
delivery use the top-level worktree delivery owner and post-completion
reconciliation. Runtime/provider/hard-gate work requires a separately selected
plan and effect owner.

The default architecture is deterministic routing plus bounded handoffs. Add a
generator-validator pair for persona projections and fan-out/fan-in only for
distinct independent review lenses. The coordinator remains the fan-in owner,
not the acceptance owner.

For a selected self-pilot, compose custody verification, the collection-owner
decision, session facilitation, and analysis/settlement in that order. The
facilitator cannot analyze its own inferred response because no inferred
response is admissible; the analyst consumes only the actual managed response
ref. Neither reusable profile can replace the participant or collection owner.

## Lifecycle

Profiles begin as `report_only_candidate`. Promotion requires repeated distinct
uses, false-selection and missed-selection review, persona-evidence leakage
tests, independent validation, owner acceptance, rollback, and a separate
lifecycle transition.

## Relationships

- [Successor Agent Operation](./references/successor-agent-operation.md)
- [Successor Activation Contract](../../agent-loop/work/successor-activation/contract.md)
- [Completion And Successor Governance](../../agent-loop/work/successor-activation/completion-and-successor-governance.md)
- [Agent Role, Persona, And Dynamic Composition](../../knowledge/operations/agent-role-persona-and-dynamic-composition.md)
- [Prompt Engineering Contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)

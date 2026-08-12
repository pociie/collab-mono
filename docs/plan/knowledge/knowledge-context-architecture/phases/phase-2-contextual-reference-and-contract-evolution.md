# Phase 2: Contextual Reference And Contract Evolution

- Phase ID: `phase-2-contextual-reference-and-contract-evolution`
- Plan status: `completed`
- Plan ref: `docs/plan/knowledge/knowledge-context-architecture/knowledge-context-architecture-roadmap.md`
- Phase revision: `1`
- Owner: `knowledge-context-contract-owner`
- Predecessor phase: `phase-1-foundational-knowledge-publication`
- Successor phase: `phase-3-validation-and-adoption`
- Canonical state ref: `.collab/memory/knowledge-context-architecture/phase-2/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Make `docs/reference/**` an explicit task-purpose composition surface and
evolve loop knowledge contracts so retrieval, transformation, evaluation, and
refresh can be operated and checked.

## Entry Gate

Phase 1 pages and indexes are validated at immutable digests; their limits and
relationships are available as design inputs; the Phase 2 base is unchanged.

## Inputs And Evidence

Use the published knowledge pages, current project/reference state, knowledge
governance, discovery/publication hooks, schema/checker/tests/examples,
agent-composition contracts, and current governance fitness entrypoint.

## Owned Scope

- `docs/reference` routing, template, index, and one project system operating
  guide.
- A backward-compatible next knowledge-context schema/vocabulary/example.
- Checker/tests for intent, selection, claim applicability, transformation,
  budget, risk, evaluation, conflicts, and feedback/refresh invariants.
- Necessary loop knowledge governance/hooks/registry/fitness references.

## Non-Scope

No production retrieval engine, embedding/index migration, provider SDK,
automatic agent spawning, hard-gate promotion, or unrelated module changes.

## Allowed Task Kinds

One bounded implementation, read-only contract review, schema/test validation,
bounded correction, and transition work.

## Execution Contract

The contract owner is the single writer. Version evolution preserves v1 and
adds explicit compatibility notes. Attempts bind phase/revision and the schema

- checker + reference-surface digest fingerprint.

## Observation

Capture changed fields, invariants, compatibility, examples, reference/owner
relationships, checker findings, exact candidate tree, worker settlement, and
all inferred versus authoritative decisions.

## Completion Contract

The reference surface has a reconstructable operating model; v1 remains
readable; the next contract represents the identified requirements; invalid
packets fail deterministic checks; valid examples pass; loop routing is
consistent and no retrieved content gains authority.

## Stop Conditions

Stop on breaking v1 compatibility, duplicated ownership, schema fields without
operational meaning, deterministic checks that attempt semantic truth
judgment, contract drift, or unrelated fitness failures caused by this slice.

## HITL Conditions

Require a human decision for hard-gate promotion, mandatory provider/tool
selection, retention-policy change, or public owner-boundary change.

## Worker Settlement

Reviewers are read-only and begin after the writer checkpoint. Transition waits
for all current-phase terminals and release evidence; unrelated/external
workers stay visible but do not count as Phase 2 resources.

## Validation

Run knowledge contract unit tests/strict examples, reference fitness, loop
package/link/registry checks, format checks, `npm run typecheck`, and
`npm run fitness`, followed by independent exact-tree review.

## Retry And Replan

Fingerprint by invariant + field + path + command. Re-run only affected checks
then widened checks. Repeated identical rejection routes to replan/HITL.

## Blocked External Policy

Bind external blocker owner and digest. A changed dependency permits one
reassessment and compatibility review, not automatic implementation retry.

## Transition And Successor

Select Phase 3 only after contract/reference publication, independent
acceptance, widened validation, and resource settlement are recorded.

## Rollback

Keep v1 canonical, remove or supersede only the unaccepted next-version bundle,
and restore prior reference routing without destructive Git operations.

## Evidence

Retain compatibility decision, schema/example/checker digests, test reports,
reference publication receipt, independent acceptance, and transition record.

## Outputs

Produce the contextual reference operating guide, updated routing/template,
next contract version, checker/tests/examples, loop links, validation evidence,
and Phase 3 activation record.

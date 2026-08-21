# Successor Activation Operation Governance Structure

## Purpose

This report-only operation resolves what should happen after a requested scope
completes. It distinguishes a generic request to continue from an explicit
outcome, chooses the smallest reusable agent architecture, and hands a selected
stage to its existing owner without collapsing authority.

It fixes the recurring failure in which dormant review, collection, freeze,
delivery, or runtime options were repeatedly reported as unfinished work.

## Entry And Exit

Entry requires the exact current completion manifest, objective revision,
request evidence, claim ceiling, successor catalog, and six-mode routing facts.

Exit is exactly one of:

- `no_selection` for status inspection or generic continuation;
- `selection_candidate` for an explicit outcome that still lacks a new
  execution revision or stage-specific authority;
- `selected` with exact remaining work and owner handoff; or
- `blocked_selected` with one typed external wake condition.

The operation never converts a dormant wake condition into a blocker before
selection.

## Reusable Architecture Pattern

```text
completion manifest + request evidence
  -> successor-activation-coordinator
  -> deterministic intent and coverage router
  -> one bounded successor pipeline
     -> optional persona generator-validator
     -> collection / review / delivery / runtime owner handoff
  -> canonical and provider re-read
  -> post-completion reconciliation
```

Known dependencies use a pipeline. Persona projection uses a generator and a
distinct validator. Independent safety and architecture lenses may fan out
only after exact freeze and reviewer eligibility, then fan into one synthesis
that still cannot accept the candidate. PR delivery uses the existing top-level
worktree delivery owner. Runtime/provider/hard-gate lanes require separate
plans and effect owners.

## Successor Lanes

| Successor                     | Reusable roles                                                          | Required human/effect boundary                                             |
| ----------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| bounded component improvement | source implementer, validator, delivery owner                           | changed scope and accepted source candidate                                |
| single-user self-pilot        | persona curator, collection curator, custody verifier, facilitator      | judangs consent, authority, validity, allowlist, custody, actual responses |
| independent review            | settlement owner, eligibility issuer, safety and architecture reviewers | distinct people/assignments, exact freeze, acceptance owner                |
| Git delivery                  | worktree delivery owner, post-completion coordinator                    | separate stage, commit, push and PR-create authority                       |
| runtime/provider/hard-gate    | separately planned effect owner and validators                          | explicit plan, capability, authority, shadow/recovery evidence             |

## Persona Use

The current environment may bind an `engineering_user_projection` to
`engineering-user:judangs`. It can shape explanation, preference dimensions,
task selection, accessibility, and evidence presentation. It cannot answer a
self-pilot question, create consent, prove understanding, qualify a reviewer,
or accept work.

A synthetic persona is useful for scenario coverage and adversarial tests but
retains `synthetic_only`. An actual self-pilot response is created only when the
facilitator presents the approved item and judangs responds.

## Role Separation

The coordinator owns classification and handoff only. The persona curator owns
projection shape, the facilitator owns neutral presentation and response
capture, the collection owner owns authorization, the custody verifier owns
metadata validation, the eligibility issuer owns qualification, independent
reviewers own their lenses, the acceptance owner owns disposition, and the
delivery or later-effect owner owns its separately authorized effect. No role
inherits an adjacent decision from Task completion or profile selection.

## Guaranteed Local References And Discovered Evidence

Guaranteed local references are the successor, completion, persona, prompt,
calibration, assurance, delivery, and post-completion contracts plus their
registered profiles and deterministic checkers. Their existence proves only
reusable structure.

Discovered evidence includes current user intent, consent, authority basis,
validity, data-item scope, managed custody, actual human responses, writer
settlement, reviewer competence and independence, exact freeze, Git target and
permission, provider state, runtime capability, effect receipts, and acceptance.
Never synthesize discovered evidence from a local profile, fixture, filename,
card, branch, plan status, or persona.

## Governance And Guardrails

Governance owns the successor vocabulary, actor architecture, persona evidence
classes, stage graph, role incompatibilities, claim ceilings, and validation
contract. Guardrails reject authority collapse, fabricated human evidence,
implicit effects, stale bindings, repeated blocker tasks, and a broader claim
than the selected evidence class. Both remain report-only until separately
promoted.

## Effect Admission

Collection, freeze, Git staging, commit, push, PR creation, runtime activation,
provider mutation, and hard-gate promotion have separate gates. A downstream
outcome statement may select the lane but cannot collapse these gates. Every
effect uses its owner contract, exact target, current authority, preflight,
receipt, and reread.

## Recurrence Prevention

The loop and `successor-activation/v1` checker reject:

- `generic_continue` or status inspection with a selected successor;
- planned phases interpreted as unfinished execution;
- dormant options or evidence upgrades represented as remaining work;
- persona or profile selection represented as human evidence or authority;
- independent review with overlapping writer/issuer/reviewer/acceptance roles;
- exact freeze without a selected consumer and zero-writer evidence;
- selected Git delivery without separate stage/commit/push/PR authority;
- selected collection without consent, custody, validity and closed data scope;
- runtime/provider/hard-gate activation without a separate plan and effect authority.

Repeated unchanged blockers retain one wake condition. They do not create
equivalent Tasks or cause a completed objective to reopen.

## Current HITL/Optimization/Gates Binding

The current architecture candidate reuses this operation as a post-completion
entrypoint. The report-only implementation remains complete. Its collection,
review, delivery, and runtime lanes remain dormant until the corresponding
successor record is selected. A request to see completed work in a PR is an
explicit delivery outcome and may create a delivery selection candidate; it
does not by itself satisfy the separately owned Git effect gates.

## Validation

Run the successor activation checker/tests, agent composition checker/tests,
completion reconciliation, loop registry/link checks, and central governance
fitness. Structural passage does not prove runtime routing or effect safety.

## Relationships

- [Successor Activation Contract](../../../loop-architecture/package/successor-activation-contract/README.md)
- [Completion And Successor Governance](../../../loop-architecture/core/completion-and-successor-governance.md)
- [Successor Governance Agents](../../../agents/successor-governance/successor-governance-structure.md)
- [Engineering Calibration Operation](../engineering-calibration/engineering-calibration-governance-structure.md)
- [Post-Completion Reconciliation](../post-completion-reconciliation/post-completion-reconciliation-governance-structure.md)

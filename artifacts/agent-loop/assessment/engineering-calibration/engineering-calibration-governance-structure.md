# Engineering Calibration Operation Governance Structure

## Purpose

This report-only operation composes deterministic calibration evidence,
collection-readiness curation, managed-record custody verification, one
human-owned authorization decision, and the existing independent assurance
chain. It coordinates evidence and gates; it does not collect data, provision
storage, appoint reviewers, accept a candidate, implement runtime behavior, or
activate an effect.

## Entry And Exit

Apply completion-and-successor classification before entry. When the current
requested scope is complete and no successor is selected, this operation does
not enter collection, freeze, or assurance stages. It closes the current
objective and retains those stages as dormant options.

Route a later continuation through the reusable
[Successor Activation Operation](../../work/successor-activation/successor-activation-governance-structure.md)
before entering this calibration operation. It distinguishes an explicit
self-pilot or review outcome from generic continuation, binds the
engineering-user persona evidence class, and activates this operation only
after a new execution revision selects the corresponding successor.

Entry requires six-mode routing, an exact report-only candidate, a valid
representative plan and pending run, current role bindings, one bounded request
for cohorts and data items, and a named collection-decision owner.

Exit is one of:

- a typed pre-collection gap report;
- a minimized readiness finding held for the collection owner;
- a custody verification result plus a human-decision request;
- an owner-issued decision returned for fresh canonical-run evaluation; or
- after an exact freeze and external eligibility, a settled independent-review
  finding set with no acceptance or runtime effect.

## Ordered Workflow

```text
pre-route and exact plan/run binding
  -> deterministic and repository evidence check
  -> collection-readiness curation
  -> managed-record custody metadata verification
  -> human collection-authorization decision
  -> canonical run re-evaluation
  -> optional report-only observation and rights settlement
  -> exact external freeze
  -> existing assurance qualification and independent review
  -> acceptance-owner disposition request
```

The observation stage remains unavailable in the current source-only task. The
loop can reach an authorization-ready handoff without manufacturing runtime,
cohort, provider, or human evidence. It cannot reach an independent-review-ready
handoff until the selected predecessor phase is accepted, its transition and
resources are settled, the candidate writer is settled, and reviewer admission
is externally evidenced.

## Typed Operation Handoffs

The calibration loop reuses the human-decision and agent-review operations; it
does not copy their responsibilities into a gateway or one all-powerful agent.
Custody verification may create only an input for the collection-owner human
decision. A current affirmative decision may create only an input for canonical
run re-evaluation. An admitted, writer-settled exact freeze may create only an
input for reviewer qualification and read-only review. Review synthesis may
create only an input for the acceptance owner. Every handoff preserves its
source output contract, target input contract, activation predicate, and
`authorityEffect: none`.

## Role Separation

The curator proposes a closed scope. The custody verifier validates metadata.
The collection owner decides. The data steward operates the authorized
lifecycle. The settlement owner freezes the source candidate. Existing
assurance profiles own knowledge verification, eligibility issuance, and
safety/architecture review. The acceptance owner decides the report-only source
disposition. No completion event substitutes for any adjacent receipt.

## Guaranteed And Discovered Evidence

Guaranteed local references are the core governance, representative plan/run
schemas and checkers, reusable profiles, stable operation procedure, assurance
profiles, and this loop package. Discovered evidence includes the current
owner and authority basis, actual managed system and custodian, policy currency,
cohort basis, observations, rights settlement, runtime identities, reviewer
competence and independence, eligibility receipts, exact freeze, and verdict.
Local profile or fixture presence cannot synthesize a discovered fact.

## Governance And Guardrails

Collection, data, privacy, source-system, assurance, acceptance, and later
effect owners retain their existing decisions. The operation validates and
routes their exact receipts. Guardrails reject open-ended or prohibited data,
inferred authority, payload access, stale bindings, self-verification,
profile-as-eligibility, worker-completion-as-decision, and any runtime,
publication, integration, or successor effect.

## Gate Order

1. exact candidate/plan/run binding;
2. requested cohort and data-item applicability;
3. authority, prohibited-item, privacy and purpose-minimization gates;
4. custody, validity and rights gates;
5. collection-owner HITL decision;
6. canonical run validation;
7. observation, analysis, publication and settlement gates when separately
   authorized and available;
8. freeze, reviewer competence, eligibility and independent-review gates; and
9. acceptance-owner disposition.

Priority may schedule work only after dependencies are ready. It cannot bypass
a closed, unknown, expired, denied, revoked, or unassigned gate.

## Instance Binding

A selected single-user study may bind its participant as engineering user,
collection owner, data steward, evidence publisher, and acceptance owner. The
exact participant and assignment refs belong to the plan/run instance. The
custody verifier, reviewer-eligibility issuer, and independent reviewers remain
distinct assignments. If no distinct qualified runtime or actor is available,
the corresponding gate stays unassigned; a second local label does not create
independence.

The instance may also reuse `engineering-user-persona-curator` to project the
participant's explicitly declared task preferences and
`self-pilot-session-facilitator` to present an authorized protocol. The persona
cannot answer for the participant. Only an actual response captured under the selected
consent, validity, data-item, and custody boundary can enter the descriptive
single-user evidence set.

## Stop Conditions

Stop on an unchanged missing external authority/custody fingerprint, prohibited
data, raw tracked payload, stale plan/run binding, owner conflict, self-review,
unresolved rights request, missing exact freeze, or absent eligibility receipt.
Preserve the wake condition instead of generating equivalent tasks.

A dormant wake condition is not a blocked current operation. It becomes a stop
condition only after its successor has been explicitly selected. Do not create
phase-transition, authorization, reviewer-assignment, settlement, or freeze
tasks merely to make an unselected successor appear ready.

## Validation

Validate the reusable profile catalog and loop composition, then run the
engineering-calibration readiness, representative plan/run, bundle, registry,
link, and central governance suites. These checks establish structural
readiness only.

## Relationships

- [Engineering Calibration Governance](engineering-calibration-and-review-governance.md)
- [Engineering Calibration Readiness Contract](contract.md)
- [Evidence Governance Agents](../../../agents/evidence-governance/evidence-governance-structure.md)
- [Human Decision Operation](../../work/human-decision/human-decision-governance-structure.md)
- [Assurance Agent Operation](../../../agents/assurance/references/assurance-agent-operation.md)
- [Successor Activation Operation](../../work/successor-activation/successor-activation-governance-structure.md)

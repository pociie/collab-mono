# Phase 40 — Validation And Handoff

- Phase ID: `multi-agent-prompting-40-validation`
- Plan status: `completed`
- Plan ref: `docs/plan/loop-architecture/multi-agent-prompting-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `loop-multi-agent-prompting-owner`
- Predecessor phase: `multi-agent-prompting-30-coverage-guidance`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/loop-multi-agent-prompting/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `2`
- Authority effect: `none`

## Purpose

Validate one exact candidate revision across native owner boundaries and report
remaining coverage gaps without turning checker success into acceptance.

## Entry Gate

Phases 10–30 have exact source changes and focused checks; the candidate remains
inside `artifacts/**` and `docs/**`.

## Inputs And Evidence

All changed files, focused receipts, bound source identity, Composition
descriptor, documentation links, and repository fitness baseline.

## Owned Scope

Validation, bounded corrections, final evidence classification, and handoff.

## Non-Scope

Acceptance, integration, publication, live runtime activation, and application
changes.

## Allowed Task Kinds

- `validation`
- `bounded_correction`
- `evidence_classification`
- `candidate_handoff`

## Execution Contract

Run the validation ladder against one exact candidate. Correct only failures
caused by the selected scope and preserve unrelated baseline failures.

## Observation

Observe command, exit status, finding fingerprint, affected owner, candidate
identity, and whether evidence is structural or acceptance-bearing.

## Completion Contract

All scoped checks pass, or any unrelated wider fitness failure is preserved
with evidence and no completion overclaim.

## Stop Conditions

Stop if validation requires application changes, mutable runtime state, a
provider effect, or an invented candidate.

## HITL Conditions

Require owner input for a native contract conflict, unavoidable scope widening,
or acceptance/integration decision.

## Worker Settlement

One objective owner runs validation; there are no delegated workers or retained
worker resources.

## Validation

Use the roadmap validation ladder and bind all receipts to the final source
candidate.

## Retry And Replan

One changed failure fingerprint may receive a bounded correction. Do not retry
an unchanged blocker.

## Blocked External Policy

Record unavailable external acceptance or integration owners; their absence
does not invalidate local source checks or prove completion.

## Transition And Successor

There is no executable successor. Handoff the source candidate and residual
gaps to separate acceptance and integration owners.

## Evidence

- JSON parse and JSON Schema receipts;
- routing-policy, prompt-evaluation, and candidate-coverage test receipts;
- Component algorithm unit and fixture-evaluation receipts;
- end-to-end Composition operability receipt;
- Composition conformance, link, format, diff, and repository fitness receipts;
- final changed-path inventory, bound base identity, and unresolved findings.

## Rollback

Rollback by native owner-aligned units listed in the roadmap; preserve validation
receipts and unrelated source.

## Outputs

The result is a source candidate. Acceptance, integration, publication,
runtime activation, and settlement remain separate owner decisions.

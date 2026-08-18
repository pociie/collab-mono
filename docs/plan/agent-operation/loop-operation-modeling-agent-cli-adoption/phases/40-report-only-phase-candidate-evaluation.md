# Phase 40: Report-Only Phase Candidate Evaluation

- Phase ID: `loop-model-cli-phase-40-phase-candidate`
- Owner: `phase-candidate-tool-owner`
- Predecessor: `loop-model-cli-phase-30-portable-evidence`
- Successor: `loop-model-cli-phase-50-agent-composition`
- Authority effect: `none`

## Purpose And Entry Gate

Expose the already-qualified pure XState topology use case through a CLI
request while preserving domain ownership of authority, approval, settlement,
and evidence freshness. Entry requires Phase 30 portable evidence and the
unchanged pure-XState/provider-substitution checks.

## Owned Scope

- `phase evaluate` input parsing and report presentation;
- conversion of explicit evidence DTOs into domain value objects;
- report-only `wouldTransition` output;
- negative/adversarial CLI tests.

## Execution And Completion

Require all four gate evidence records with exact digest and non-empty reason.
Evaluate the immutable candidate through the application use case. Present
`wouldTransition`, admission failures, gate decisions, and
`stateMutationPerformed: false`; never emit or apply a lifecycle event. Complete
when illegal topology, every gate denial, malformed evidence, provider result
substitution, and allowed-candidate cases are covered.

## Validation

Run domain/application/adapter/composition tests, pure-XState surface check,
portable report checker, and black-box allowed/denied/malformed requests.
Verify zero actor, action, invoke, timer, persistence, retry, Git, ledger, or
runtime imports.

## Retry, Blocker, Rollback, And Evidence

Any state mutation, authority amplification, or ambiguous output is a hard
stop and requires replan. Rollback removes only the CLI subcommand; the pure
application use case and accepted XState adapter remain. Evidence includes
request/output fingerprints, adversarial results, and runtime-surface scan.

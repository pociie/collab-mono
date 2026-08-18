# Phase 3 — Validation And Settlement

Document role: `phase_execution_contract`.

## Entry Gate

- Phase 2 has an immutable report-only packet and evaluation report;
- no external authority or effect has been claimed;
- all produced files and generated effects have identified owners.

## Owned Scope

- run focused tests and CLI fixtures;
- run loop-architecture and repository fitness checks;
- inspect diff, exact commit/tree and generated-output provenance;
- record limitations and worktree settlement.

## Completion Contract

- focused and repository checks pass or have explicit unrelated failures;
- current actual evidence remains blocked at its first missing gate;
- the branch is clean with a reachable contribution;
- settlement distinguishes local implementation validation from independent
  acceptance, external authority, integration and activation.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/assurance-authority-transition-contract/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
```

## Retry, Replan And External Blockers

One correction attempt follows a changed local validation fingerprint. Missing
external policy owner, delegation, issuer, reviewers, risk owner or effect
owner is recorded once with its evidence-digest wake condition.

## Successor And Rollback

There is no automatic effect successor. A separately authorized owner may use
the resulting packet to request eligibility, review, risk or effect decisions.
Rollback preserves the prior commits and evidence; it does not erase history.

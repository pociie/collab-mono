# Phase 20 — Adaptive Resolution Algorithm

## Outcome

Implement a deterministic Adaptive Execution Control algorithm that selects
the smallest eligible resolution route while preserving the hold until the
native owner performs a fresh assessment.

## Owned Changes

- add the algorithm descriptor, research trace, pure implementation, exact
  fixtures, and focused tests;
- enforce precedence for safety/authority, valid Human Decision evidence,
  unchanged-fingerprint stop, local discovery, external evidence, HITL,
  task-local support, and post-settlement RSI;
- emit only report-only request candidates and observations.

## Acceptance Evidence

- exact expected-output digests for representative positive cases;
- typed negative cases, repeatability, input immutability, and order
  invariance;
- research requirements map to concrete fixtures;
- a valid Human Decision yields `reassess_native_owner`, never activation.

## Non-Goals And Stop Conditions

The algorithm does not ask a person, execute discovery, resume work, mutate a
source Artifact, or promote an RSI candidate. An unchanged question or blocker
fingerprint stops equivalent retry.


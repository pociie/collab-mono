# EM4 P2-B2-C immediate consume implementation report

## Decision proposed

`PASS-IMMEDIATE-CONSUME`

The reserved successor path now uses the previously dormant exact cancellation authority,
transition authorizer, and binding-registry consume operation as one synchronous private critical
section. This completes the functional successor transfer selected by the B2 synthesis without
adding a public execution-mode field or exposing private proof vocabulary.

## Implemented behavior

- `PromptRunShadowModeBindingLifetimeOwner` keeps one-shot custody of the exact reservation claim,
  issues the owner-held revision-bound reservation challenge, validates synchronous authorization,
  immediately consumes the binding, and moves the same attached record and allocation entry to the
  successor run.
- `PromptRunShadowModeContinuationTransferCoordinator` issues the exact old/sub-agent/persisted-
  successor cancellation challenge and is the sole production caller of the transition authorizer.
- `PromptRunSubmissionWorkflow` calls transfer only after receiving the exact persisted successor
  and before cancellation-session registration. Reserved and suppression-only paths still never
  stage, create, attach, or discard an ordinary binding candidate.
- Composition creates one transition-authorizer instance and injects the existing issuer/claimant
  facets into the same coordinator and lifetime-owner singletons already used by negotiation,
  readiness, and submission.
- Existing ordinary submission, public replies/events, route preparation, and execution start
  behavior remain unchanged.

## Safety properties proved by tests

- exact object identity and generation/correlation continuity across all owners;
- issue/challenge/authorize/consume/register/start ordering with no asynchronous authorization-to-
  consume gap;
- one-shot, mismatch-non-burning, replay, re-entry, Promise-like, expiry, conflict, and capacity
  behavior;
- same-record/same-allocation move, revision increment, registry-owned attempt epoch, stale
  predecessor capability, and live successor capability;
- pre-consume abandon parity and post-consume cancellation without predecessor revival;
- singleton provider identity and absence of new tokens or public proof surfaces.

## Changed production boundary

- continuation transfer coordinator;
- binding lifetime owner;
- submission workflow;
- transition-authorizer lifecycle comment;
- prompt-run shadow composition.

All remaining changes are adjacent tests plus one existing ChatPrompt integration fixture. Agent
Runtime, Conversation, React, transports, public DTOs, root configuration, and governance
allowlists are unchanged.

The first independent review required one additional evidence-only change: the existing
terminal-lifetime integration suite now drives the complete real reserved-transfer graph through
success, pre-consume rejection, and post-consume registration failure. This remediation changed no
production file.

## Validation

- real-path integration: PASS, 1 file / 8 tests;
- focused B2-C remediation matrix: PASS, 7 files / 189 tests;
- Chat Gateway typecheck, lint, and build: PASS;
- full Chat Gateway test suite: PASS, 284 files / 1,140 tests;
- central governance fitness: PASS;
- whitespace checks: PASS.

Final acceptance is recorded in `114-b2c-immediate-consume-final-review.md`.

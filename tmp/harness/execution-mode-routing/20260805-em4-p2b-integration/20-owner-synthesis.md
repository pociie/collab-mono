# EM4 P2-B Owner Synthesis

## Decision

`PASS-B0-AUTHORIZED / B1-B2-STOP`

Base `7c57ff3` is the accepted dormant binding kernel. Broad P2-B activation is rejected
because the current dormant authorizer still accepts caller-authored prior mode, reason,
session state, workspace, checks, and evidence. The next allowed implementation is only
P2-B0 dormant owner-fact hardening.

P2-B0 must finish with no production registry or authorizer consumer. P2-B1 attachment
and P2-B2 continuation transfer remain stopped until P2-B0 receives an independent
`PASS-DORMANT-OWNER-FACTS`.

## Accepted Sequence

1. **P2-B0 — dormant owner-fact hardening**
   - replace raw authorizer facts with opaque one-shot fresh-derivation and active-
     reservation proofs;
   - derive transition cause from the named selection owner;
   - let fresh readiness own context/capability/budget/workspace facts;
   - let the registry own prior mode, active session, cancellation check, revision,
     reservation, and pre/post evaluation consistency;
   - keep every opening, submission, continuation, cancellation, terminal, approval,
     transport, and React caller dormant.
2. **P2-B1 — lifetime hooks**
   - attach only after the exact persisted orchestrator exists;
   - share only the opaque attempt cancellation capability with the existing cancellation
     session owner;
   - deliver central terminal after successful run save;
   - explicitly retain approval and handoff waits.
3. **P2-B2 — continuation transfer**
   - reserve after the complete continuation command exists and before old terminal
     settlement;
   - derive the successor proof from the prepared successor;
   - evaluate Runtime immediately before atomic consume;
   - preserve existing continuation when any private shadow step fails.

## P2-B0 Required Shape

The authorizer input may contain only opaque process-local capabilities. It must contain
no caller-authored successful boolean, prior/requested mode, reason, session state,
workspace, evidence, decision, budget, or seed material.

The fresh-derivation owner must synchronously prove the actual ordered calls for purpose,
selection, workstream, capability, workspace, posture, and Runtime profile derivation. Its
receipt privately binds the exact successor correlation, sanitized seed, zero-grant
workspace material, owner-derived reason, evidence, and derivation generation.

The registry must issue and one-shot claim a revision/reservation-bound evaluation
challenge. It supplies prior mode and active/cancellation facts, executes the Runtime
evaluation inside a synchronous pre/post checked scope, and mints a transition receipt
only after the same record/revision/reservation remains active. Runtime denial, throw,
stop, cancellation, expiry, replay, re-entry, or correlation drift mints nothing and
leaves no partially consumed reservation.

The following reason ownership is factual, not an allow table:

- accepted trusted selection -> `trusted_session_request`;
- task or confident communication selection -> `automatic_unprivileged`;
- loop selection -> `loop_execution_required`;
- workflow-control/low-confidence communication fallback -> `degraded_fallback`;
- explicit or deep-loop reasons remain unavailable without a separate owner.

Agent Runtime remains the only transition policy evaluator. Gateway must not copy mode-
specific budget ceilings, capability matrices, workspace policy, or reason-to-mode allow
rules.

## Allowed B0 Boundary

- the P2-A private binding port/adapter/authorizer and adjacent tests;
- new private owner-fact contracts/use cases under the prompt-run readiness/lifetime
  application slice;
- `PromptRunShadowModeReadiness` only for a reusable proof-producing private derivation;
- private shadow tokens/providers and provider tests;
- this P2-B evidence directory and the active EM4 addendum.

Agent Runtime, Conversation, Gateway domain, public inbound DTOs, Socket/CLI/RSC, client/
React, publishers/read models/status/inspection, package exports, boundary allowlists,
legacy routing, effective provider/model/tool/workspace behavior, and production lifecycle
call sites are outside B0.

## Acceptance

P2-B0 needs focused tests that prove named owner calls and order, one-shot/foreign/replay/
re-entry behavior, exact correlation, workspace-root provenance, registry pre/post checks,
Runtime deny/throw/stop behavior, and zero production consumers. It must also pass Gateway
typecheck, lint, full tests, build, governance fitness, public-surface scans, Prettier, and
`git diff --check` before independent review.

## Stop Conditions

Return immediately if B0 requires a caller-authored lifecycle/check fact, the old Runtime
route session, a public/internal DTO carrier, a broad event bus, positive workspace
authority, Agent Runtime or Conversation source edits, a second policy catalog, or any
production attachment/continuation call.

# D1 Internal Communication Activation Decision

## Decision

`YES-PENDING-INDEPENDENT-REVIEW` — authorize implementation of the bounded, private,
flag-gated `communication` execution path described below.

This decision applies the user's standing instruction to treat a structurally consistent and
extensible choice as `yes`. It is an internal activation decision only. It is not reusable as
D2, D3, D4, or D5 approval.

## Exact Reviewed Source Base

- source commit: `de8cb47` (`feat(chat-gateway): record legacy auto-route mismatch evidence`)
- workspace-absent enforced-path prerequisite: `0557f8d`
- cumulative EM4 continuation transfer activation: `4637f34`
- plan: `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`

An independent reviewer must evaluate this decision packet and the cited committed bytes before
the activation source slice begins. The final D1 disposition remains STOP until that review
returns `PASS-D1-INTERNAL-ACTIVATION`.

## Evidence Satisfying D1 Entry

- EM4 completed with independent `PASS-CONTINUATION-TRANSFER`.
- Workspace-omitted CLI and Socket requests complete under the unchanged `enforced` posture.
- The actual legacy declaration auto-route fact now has independent
  `PASS-AUTO-ROUTE-EVIDENCE` and can refine only private mismatch evidence.
- Full Gateway tests pass at 284 files / 1,147 tests.
- Gateway typecheck, lint, build, root typecheck, architecture fitness, and the live 11-assertion
  developer-ready smoke pass.
- No effective execution mode is active in the cited source base.

## Authorized Activation Contract

The next source slice may activate only `communication`, and only when every condition below is
true:

1. a Chat Gateway-private environment flag is exactly enabled;
2. the trusted derived purpose and mode are confidently `communication`;
3. the required capability set is exactly `model.generate`;
4. canonical workstreams are empty;
5. workspace status is `not_requested` and enforcement posture remains `enforced`;
6. zero-grant and hard-safety markers are valid;
7. execution is direct model-only with no specialist, worker, declaration auto-route, workflow,
   MCP, tool, approval, artifact/session write, workspace lookup, or filesystem edge;
8. the selected runtime profile remains bounded to the communication budget and cannot be
   overridden by untrusted prompt text;
9. cancellation, request/session correlation, continuation ownership, terminal status, and
   public Socket/CLI output remain compatible;
10. absent, disabled, invalid, unavailable, or mismatched activation input falls back to the
    existing legacy/effective-enforced path without partial activation.

## Explicitly Not Authorized

- `single_task`, `loop`, or `deep_loop` activation;
- workspace-less `development_open` or any other D2 relaxation;
- positive workspace authority or repository mutation covered by D3;
- public Socket/CLI `executionMode` input covered by D4;
- public workflow observation DTOs or React workflow UI covered by D5;
- Conversation routing removal or the wider legacy consumer migration in EM6;
- changes to Agent Runtime policy ownership, public package exports, root configuration,
  boundary maps, governance allowlists, provider/tool policy, or gate configuration.

## Rollback

The activation flag defaults to the legacy path. Disabling or removing it must restore the exact
pre-activation behavior without a migration, persisted public field, or cleanup operation.

## Required Activation Acceptance

Implementation must stop and return if it cannot prove:

- flag-on effective communication and flag-off/invalid parity;
- zero calls to workspace resolver, artifact/MCP/tool/specialist/worker/flow paths;
- `model.generate` as the only capability and enforced zero-write runtime access;
- bounded direct model settings and untrusted override containment;
- public Socket/CLI, cancellation, status, and continuation parity;
- workspace-omitted built-process execution;
- package-scoped and root validation;
- independent `PASS-COMMUNICATION-ACTIVATION` over exact implementation bytes.

## Current Disposition

`PASS-STOP` until an independent reviewer returns `PASS-D1-INTERNAL-ACTIVATION` for the exact
decision commit. D1 does not become effective merely because this request records `YES`.

# EM4-P1 Chat Gateway Private Shadow Return Remediation Report

## Verdict

`PASS-REMEDIATED-BOUNDED` — all six blockers in `20-independent-review.md` have been
remediated without widening P1 into effective routing, public mode input, positive
workspace authority, P2 lifecycle/binding, D1 activation, D5 workflow UI, or legacy
deletion.

This is an owner remediation verdict and requires a different-agent re-review before P2.
No commit was created.

## B1 — Runtime Safety Marker Preservation

`PromptRunShadowModeReadiness` now validates the complete Runtime-owned safety envelope:
top-level and execution-profile `zeroGrant`, `hardSafety`, and `finalEdgeEnforcement`, plus
capability-decision `zeroGrant`. A normal observation copies validated owner values;
Gateway and the recorder no longer invent replacement safe literals.

A forged top-level marker or missing execution/capability-decision marker emits one private
`shadow_profile_derivation_unavailable` observation with the explicit marker tuple
`unavailable / unavailable / unavailable`. Focused coverage includes all three forged
top-level marker kinds and all four missing nested marker paths.

## B2 — Exact Value-Free Recorder Admission

Public `taskRef.id` is now used only in the Conversation purpose command. Trusted-mode,
workstream, and capability readers accept only server-issued `requestRefId`, and the
recorder contract has no `taskRefId` member.

The recorder validates exact own keys and data descriptors before reading input. It also
validates dense plain arrays and rejects extra array properties, symbols, and accessors
without invoking getters. It rejects rather than silently strips task/content/path/
provider/model/authority/principal/secret keys and nested values. Correlation is narrowed
to Gateway-issued `req-*` identities, so `customer_secret_identifier` cannot be retained as
the private correlation key. Explicit reconstruction and recursive freeze remain as
defense-in-depth after admission.

## B3 — Runtime-Owned Policy Version Drift

Gateway no longer owns a `runtime-mode-policy-v1` allowlist. Readiness and recorder accept
bounded value-free policy-version syntax without naming an owner version, so a future
`runtime-mode-policy-v2` is preserved. A malformed or value-bearing version degrades to
the unavailable sentinel instead of being swallowed and silently losing evidence.

## B4 — Production One-Step Rollback

Production composition now exposes the stable private
`PROMPT_RUN_SHADOW_MODE_OBSERVER` token:

```text
PromptRunShadowModeReadiness + PROMPT_RUN_SHADOW_MODE_ENVIRONMENT
  -> PROMPT_RUN_SHADOW_MODE_OBSERVER
  -> PromptRunSubmissionWorkflows
```

`COLLAB_PROMPT_RUN_SHADOW_MODE` has strict bounded semantics:

- absent or exact `enabled`: real observer, preserving the rollout default;
- exact `disabled`: frozen no-op observer;
- any other value: frozen no-op observer (fail closed).

Submission injects the stable token, not the concrete readiness class. Lower P1 providers
remain present, so rollback is one process-setting change rather than a broken DI graph.
The setting is not a SubmitPrompt, CLI, Socket, RSC, status, trace, event, or React field.

Provider tests prove the exact token graph and both switch branches. Opening differential
tests prove real/no-op/throwing observers preserve legacy call order, counts, snapshot
keys/values, and continuation state. Exact public run-publisher envelope tests remain
recursively negative for shadow/mode/profile/workstream/capability/posture fields.

## B5 — Auto-Route Mismatch Deferral

`25-auto-route-mismatch-deferral-decision.md` records the coordinator-approved bounded
deferral. The category remains in the closed pure classifier and direct unit coverage, but
P1 no longer claims integrated emission. Opening has no trusted auto-route fact and P1
does not pull later runtime-claim or structured-route state backward.

Integrated emission and differential evidence belong to the later legacy compatibility/
removal owner slice. D1 remains closed until that evidence proves auto-route reaches
classification only and cannot affect selection, Runtime derivation, effective routing,
or public output.

## B6 — Complete P1 Formatting

Repository Prettier was applied to every modified or untracked P1 product, test, README,
and evidence file, including the seven files missed by the original owner report. The
complete changed-file check and `git diff --check` pass. No unrelated whole-package format
operation was run.

## Validation Evidence

### Focused remediation and P1

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- <10 focused files>
```

Result: `PASS` — typecheck; 10 files, 57 tests. The focused set covers selector, mismatch,
readiness, recorder, opening, shadow composition, submission provider graph, Runtime-mode
composition, CLI negative input, and exact public run-publisher envelopes.

### Compatibility baseline

The exact 11-file command from `05-compatibility-baseline.md` passed after remediation.

Result: `PASS` — 11 files, 46 tests.

### Full package and owner modules

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

Result: `PASS` — Gateway 276 files / 848 tests; Gateway typecheck/lint/build and both owner
typechecks passed.

### Architecture and governance

```sh
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs --strict
node governance/public-surfaces/root-facade-fitness.mjs --strict
node governance/public-surfaces/package-public-import-fitness.mjs --strict
node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict
PYTHONPYCACHEPREFIX=/tmp/orca-em4-p1-remediation-pycache node governance/governance-fitness.mjs
```

Result: `PASS` for every command.

### Format and diff

The complete modified/untracked P1 file set passes repository `prettier --check`, and
`git diff --check` passes.

## Remaining Stop

P2 and D1 remain stopped pending a different-agent `PASS-BOUNDED` re-review. This
remediation creates neither runtime continuation binding nor activation authority, and it
does not make the private recorder readable or publish shadow evidence.

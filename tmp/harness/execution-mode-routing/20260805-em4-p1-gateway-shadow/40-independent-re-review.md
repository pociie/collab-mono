# EM4-P1 Chat Gateway Private Shadow Independent Re-Review

## Verdict

`PASS-BOUNDED` — the current remediation closes B1-B6 from
`20-independent-review.md` while preserving the accepted EM4-P1 boundary. The private
shadow remains report-only: it cannot select the effective route, grant workspace
authority, change provider/model/tool behavior, create a continuation binding, alter a
public contract, or publish mode/workflow evidence.

This verdict accepts EM4-P1 only. It does not authorize P2, D1 activation, public mode
input, workflow observation/UI, positive workspace authority, or legacy route removal.
The bounded auto-route deferral remains a condition of this pass.

## Review Identity And Scope

- reviewer: `/root/em4_p1_compat_baseline`
- base revision: `90b065e`
- reviewed state: current worktree after `35-remediation-hardening-note.md`
- controlling review: `20-independent-review.md`
- remediation inputs:
  - `25-auto-route-mismatch-deferral-decision.md`
  - `30-return-remediation-report.md`
  - `35-remediation-hardening-note.md`
- product source modified by reviewer: no
- commit created by reviewer: no

The re-review inspected the current source and tests rather than relying on the owner
report. It reran the focused P1 suite, the frozen compatibility baseline, the complete
Gateway package, both owner typechecks, architecture/public-surface fitness, governance,
source-negative scans, and formatting over the complete changed/untracked set.

## B1-B6 Disposition

### B1 — PASS: Runtime safety markers are validated and preserved

Readiness validates all seven Runtime-owned markers before recording:

- top-level `zeroGrant`, `hardSafety`, and `finalEdgeEnforcement`;
- execution-profile `zeroGrant`, `hardSafety`, and `finalEdgeEnforcement`; and
- capability-decision `zeroGrant`.

The accepted record copies the validated owner tuple. Any forged, missing, malformed, or
contradictory marker crosses the single catch boundary and produces only
`shadow_profile_derivation_unavailable` with the complete safety tuple set to
`unavailable`. The source condition is exhaustive across all seven fields; focused tests
exercise forged top-level and missing nested/capability-decision cases, in addition to the
normal owner-envelope path.

### B2 — PASS: the recorder admission boundary is exact and value-free

The private correlation supplied to trusted-mode, workstream, capability, and recorder
paths is only the Gateway-issued `req-*` request identity. Public `taskRef.id` remains
available solely to the Conversation purpose command and is absent from the recorder
contract and reconstructed record.

Before reading admitted fields, the recorder requires:

- exactly `Object.prototype` for the observation;
- the exact own string-key set with enumerable data descriptors;
- exactly `Array.prototype` for the three arrays;
- dense index-only arrays with no symbol, accessor, inherited override, or extra key; and
- closed enum/count/safety/version/correlation vocabularies.

It rejects task/content/path/principal/provider/model/authority/secret material rather than
silently stripping it. The hardening tests prove custom object prototypes, Array
subclasses, custom array prototypes, symbols, accessors, and nested array properties are
rejected without invoking malicious inherited behavior. Explicit reconstruction,
capacity bounding, and recursive freezing remain defense in depth.

### B3 — PASS: Runtime policy-version ownership is preserved

Gateway no longer carries a `runtime-mode-policy-v1` allowlist. It admits a bounded
value-free owner version syntax and preserves a future `runtime-mode-policy-v2` value.
Malformed or value-bearing version material degrades to the private unavailable record;
it cannot be silently lost or become a second Gateway policy catalog.

### B4 — PASS: production rollback is one-step and fail-closed

Production composition exposes the stable private `PROMPT_RUN_SHADOW_MODE_OBSERVER` token.
The exact production selector factory implements these semantics:

- absent or exact `enabled` -> real readiness observer;
- exact `disabled` -> frozen no-op observer;
- every other value -> the same frozen no-op observer.

`PromptRunSubmissionWorkflows` receives that stable token, not the concrete readiness
class. The provider tests inspect the exact production token/injection graph and execute
both selector branches. The opening differential then proves real, no-op, and throwing
observers preserve the legacy call order, returned key/value set, route snapshot, workspace
evidence, and continuation snapshot. The exact run-publisher tests recursively exclude
shadow/mode/profile/workstream/capability/posture keys from all public envelopes. Together,
these checks close the original production rollback defect without introducing D4 input.

### B5 — PASS-DEFERRAL: auto-route integrated emission is explicitly deferred

The `/root` remediation coordinator explicitly approved
`25-auto-route-mismatch-deferral-decision.md` as a bounded deferral. P1 retains the closed
`legacy_auto_route_without_mode_authority` classifier category and direct pure coverage,
but accurately states that opening cannot emit it because this boundary has no trusted
legacy auto-route fact.

The integrated fact and its one-way differential belong to the later legacy
compatibility/removal owner slice. Until then, the fixed `autoRouteSelected: false` cannot
affect mode selection, workstreams, capability material, Runtime derivation, or effective
routing. D1 remains closed. The decision authorizes neither P2 nor any public/UI work.

### B6 — PASS: complete changed-file formatting is clean

Repository Prettier passed over all 41 modified or untracked files present before this
report, including product source, tests, README, and evidence documents. `git diff --check`
also passed. The final check after adding this report includes this document as well.

## Boundary Re-Confirmation

The accepted P1 boundaries remain intact:

- Conversation owns purpose through the Gateway Conversation inbound port.
- Agent Runtime owns profile/policy through the Gateway Runtime inbound port and
  composition-only `runtimeModeUseCases()` binding.
- Selector, mismatch, workspace projection, and sanitized material stay pure and private.
- Trusted mode/workstream/capability readers remain empty by default; P1 cannot select
  `deep_loop`.
- Gate posture is orthogonal and does not select mode or create authority.
- Workspace remains `not_requested`, `unavailable`, or `present_untrusted`; no positive
  authority collaborator or mutation was added.
- The effective opening snapshot and legacy route/workspace behavior remain unchanged.
- No P2 cancellation/binding/lifetime source, Agent Runtime source, Conversation source,
  React source, public SubmitPrompt/WebSocket/RSC/status/inspection/trace/event source, or
  package export surface was changed.

Source-negative inspection found `runtimeModeUseCases()` only in the composition provider.
The public-key scan found only the new negative publisher assertion, not a production
publisher field. Existing baseline Runtime read-model imports were not changed by P1 and
all strict public/import fitness checks passed.

## Independent Validation

### Focused remediation/P1 suite

Result: `PASS` — 10 files, 58 tests.

The set covers selector, mismatch, Runtime-envelope readiness, hardened recorder, opening
differential, shadow composition, submission provider wiring, Runtime-mode composition,
CLI rejection, and exact public run-publisher envelopes.

### Frozen compatibility baseline

The exact 11-file command from `05-compatibility-baseline.md` passed.

Result: `PASS` — 11 files, 46 tests.

### Full package and owner modules

- Chat Gateway full test: `PASS` — 276 files, 849 tests.
- Chat Gateway typecheck, lint, and build: `PASS`.
- Conversation typecheck: `PASS`.
- Agent Runtime typecheck: `PASS`.

### Architecture, public surfaces, and governance

All passed:

- `chat-gateway-port-boundary-fitness.mjs`
- strict package-export surface fitness
- strict root-facade fitness
- strict package-public-import fitness
- strict feature-composition-surface fitness
- central `governance-fitness.mjs`

### Formatting and diff

- complete changed/untracked-file Prettier check: `PASS`
- `git diff --check`: `PASS`

## Remaining Stop Conditions

P2 remains stopped until its own selected owner slice and independent review. D1 remains
closed through P2 and also until the later legacy compatibility/removal slice supplies the
trusted bounded auto-route projection and proves it reaches mismatch classification only.
Nothing in this pass approves workspace-less policy relaxation, effective mode routing,
public mode selection, workflow UI telemetry, positive authority, or deletion of legacy
develop/front/back/design/auto-route behavior.

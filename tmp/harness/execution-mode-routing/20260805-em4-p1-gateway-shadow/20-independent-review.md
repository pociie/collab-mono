# EM4-P1 Chat Gateway Private Shadow Independent Review

## Verdict

`RETURN` — the P1 implementation preserves the effective/public route boundary and passes
all executable package/governance checks, but it does not yet satisfy the accepted shadow
evidence contract. Runtime safety markers can be laundered into a false safe observation,
public task identifiers can enter the supposedly value-free recorder, the recorder pins a
Runtime-owned policy version, production composition has no one-step disable path, one
required legacy mismatch is dead in the integrated path, and seven changed files are not
Prettier-clean.

P2 remains stopped. This return does not authorize source remediation by this reviewer,
mode activation, workspace-less gate relaxation, positive authority, public mode input,
workflow UI output, or legacy route removal.

## Review Identity And Scope

- reviewer: `/root/em4_p1_compat_baseline`
- base revision: `90b065e`
- baseline: `05-compatibility-baseline.md`
- owner report: `10-implementation-report.md`
- authoritative inputs:
  - `../20260805-em4-shadow-boundary/20-gateway-shadow-integration-review.md`
  - `../20260805-em4-shadow-boundary/30-policy-security-compatibility-review.md`
  - `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- product source modified by reviewer: no
- commit created: no

The review compared every P1 source/test/report delta with the base commit, inspected the
current Runtime and Conversation collaboration types, ran the focused and compatibility
suites, ran the full Gateway package, and ran package/architecture/governance checks.

## Blocking Findings

### B1. Runtime safety markers are rewritten instead of validated and preserved

Severity: high.

`prompt-run-shadow-mode-readiness.ts:104-127` reads selected Runtime fields but never
checks any of these owner-returned safety markers:

- `shadow.zeroGrant`
- `shadow.hardSafety`
- `shadow.finalEdgeEnforcement`
- `shadow.execution.zeroGrant`
- `shadow.execution.hardSafety`
- `shadow.execution.finalEdgeEnforcement`
- `shadow.capabilityDecision.zeroGrant`

It then constructs the observation with unconditional local literals
`zeroGrant: true`, `hardSafety: 'preserved'`, and
`finalEdgeEnforcement: 'required'` at lines 122-124. The recorder reconstructs those same
literals again at
`in-memory-prompt-run-shadow-mode-observation-recorder.ts:33-35`.

This violates the accepted rule that Gateway may sanitize but must not rewrite Runtime's
zero-grant/hard-safety/final-edge markers. It also means malformed owner material is not
degraded to `shadow_profile_derivation_unavailable`.

An independent runtime probe supplied a forged Runtime envelope whose top-level and nested
markers were false/violated/bypassed. P1 recorded:

```json
{
  "zeroGrant": true,
  "hardSafety": "preserved",
  "finalEdgeEnforcement": "required"
}
```

The current focused fixture itself omits nested execution safety markers and
`capabilityDecision` while casting the object to `DerivedRuntimeExecutionProfile`
(`prompt-run-shadow-mode-readiness.test.ts:65-89`), so the suite cannot detect this defect.

Required remediation:

1. validate every required owner marker and the capability-decision zero-grant marker at
   the injected Runtime boundary;
2. record the validated owner values rather than inventing replacements;
3. degrade any absent, malformed, or contradictory marker to the private unavailable
   category; and
4. add forged/missing nested-marker tests.

### B2. The recorder does not enforce the promised value-free admission boundary

Severity: high.

The public request accepts `taskRef` (`prompt-submission-use-case-ports.ts:18-30`), and the
CLI permits arbitrary `--task <id[:label]>` values. Opening passes that raw public value as
`taskRefId` (`prompt-run-opening-readiness.ts:93-96`). Readiness copies it into both normal
and unavailable observations, and the recorder retains it at
`in-memory-prompt-run-shadow-mode-observation-recorder.ts:20-21`.

The only admission rule is the syntax regex at lines 125-126. That pattern accepts a
value-bearing user ID such as `customer_secret_identifier`; an independent probe confirmed
that exact value is stored in the private record. It is not demonstrated to be an opaque,
server-issued correlation ref.

The recorder also does not reject unknown forbidden keys. Its test deliberately sends
`content: 'secret prompt'`, expects `record()` to succeed, and merely checks that the value
was dropped (`in-memory-prompt-run-shadow-mode-observation-recorder.test.ts:50-51`). The
authoritative review instead requires an explicit recursive key/value rejection boundary
for prompt/path/principal/provider/model/credential/authority/gate/reasoning material.

Required remediation:

- omit public `taskRef.id` from the record or replace it with a demonstrably server-issued
  opaque correlation value;
- validate exact own data keys/descriptors before projection and reject forbidden or extra
  material rather than silently accepting it;
- extend privacy tests with syntactically valid user values, extra keys, nested values,
  accessors, symbols, path-like content, provider/model values, and authority refs.

### B3. Gateway pins an Agent Runtime-owned policy version

Severity: medium-high.

`in-memory-prompt-run-shadow-mode-observation-recorder.ts:54-55` accepts only the literal
`runtime-mode-policy-v1` or `unavailable`. That version is owned by Agent Runtime. A future
valid owner envelope with a new policy version would be rejected by the Gateway recorder;
`safeRecord()` would then swallow the error and lose the observation instead of producing
the required private unavailable evidence.

This is an ownership/drift defect, not a public leak. Gateway should derive the property
type from the approved Runtime inbound result and use a bounded value-free version syntax,
or explicitly degrade an unsupported value before recorder invocation. It must not create
a second policy-version allowlist.

### B4. Production composition has no one-step shadow disable/rollback path

Severity: medium-high.

The observation records say `disable-shadow-observer`, but there is no production flag,
selector, or no-op composition switch:

- `PromptRunOpeningCollaborationInput` and its factory require the concrete
  `PromptRunShadowModeReadiness`;
- `createPromptRunSubmissionWorkflows()` requires it as a positional dependency;
- `PROMPT_RUN_SUBMISSION_PROVIDERS` always injects it; and
- the concrete provider depends on the complete shadow graph.

Removing `PROMPT_RUN_SHADOW_PROVIDERS` therefore breaks DI rather than restoring the
unchanged legacy path. The on/off test uses low-level `PromptRunOpeningReadiness` directly
with its optional default observer; it is not a production-composition differential.

Required remediation: introduce one composition-owned, testable enable/disable selection
whose disabled branch injects the existing no-op observer while all effective providers,
requests, sessions, and outputs remain unchanged. Prove both branches through the actual
composition factory/provider graph. The switch must not be public D4 input.

### B5. The auto-route mismatch category is unreachable from the integrated opening path

Severity: medium.

The closed classifier correctly contains
`legacy_auto_route_without_mode_authority` and checks `legacy.autoRouteSelected`
(`prompt-run-shadow-mismatch-classifier.ts:58-60`). But the only production observation
call at `prompt-run-opening-readiness.ts:98-104` never supplies `autoRouteSelected`.
Readiness defaults it to `false` at `prompt-run-shadow-mode-readiness.ts:99-102`.

Consequently, current legacy `autoRoute` behavior cannot produce the category in P1, while
the owner report claims auto-route facts are compared one way. The current unit test calls
the classifier directly with `true`, so it does not validate integration.

Required remediation: either provide a bounded, value-free legacy auto-route comparison
fact from the actual current owner point without using it for selection, or narrow the P1
claim and obtain an explicit boundary decision deferring that category. Do not feed route,
work-area, alias, or auto-route material into mode/workstream derivation.

### B6. The complete P1 diff is not Prettier-clean

Severity: low but release-blocking for this checkpoint.

Targeted Prettier over every changed/new P1 product/report file failed on seven changed
files:

1. `adapters/inbound/cli/chat-prompt-cli-request.test.ts`
2. `application/ports/inbound/chat-conversation-use-case-ports.ts`
3. `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`
4. `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts`
5. `composition/prompt-run.providers.ts`
6. `composition/runtime.providers.ts`
7. `domain/prompt-run/index.ts`

This contradicts the owner report's targeted Prettier PASS. Format only the P1 files and
rerun `git diff --check`; do not bulk-format unrelated Gateway source.

## Accepted Parts Of The Implementation

The return does not reject the whole design. These boundaries are correctly implemented:

- Conversation purpose is obtained through the existing Gateway Conversation inbound
  port and bound from Conversation composition; the effective governed route provider is
  preserved.
- Runtime profile/transition/normalizer roles cross only the approved Runtime inbound port;
  `runtimeModeUseCases()` appears only in composition production code.
- Pure selector, workspace projection, mismatch vocabulary, and local sanitized material
  live under `domain/prompt-run/shadow-mode/**` without application/SDK imports.
- Purpose mapping is conservative, low confidence and workflow control fall back to
  communication, trusted configuration only narrows, and P1 cannot select `deep_loop`.
- Trusted mode/workstream/capability readers are empty by default. No legacy
  design/develop/front/back/autoRoute value enters selection or Runtime derivation.
- Posture is passed independently, does not select a mode, and no gate campaign material is
  recorded.
- Workspace projection distinguishes `not_requested`, `unavailable`, and
  `present_untrusted`; it has no authority or mutation collaborator and records no path.
- Positive Runtime workspace authority status is rejected into private unavailable flow.
- The exact accepted mismatch vocabulary is present.
- The recorder is fixed-capacity, explicit-projection, deeply frozen, process-private, and
  has no publisher/read port.
- Readiness and replaceable observer exceptions are swallowed; effective opening does not
  enter the failure path.
- Opening snapshot keys remain unchanged and the legacy relative order/count is preserved.
- No P2 cancellation/binding/lifetime source, public SubmitPrompt/WebSocket/RSC/event/
  trace/status/React source, Agent Runtime source, or Conversation source was edited.
- Package public/deep-import fitness reports no new boundary violation.

## Independent Validation

### Focused P1 suite

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  domain/prompt-run/shadow-mode/prompt-run-shadow-mode-selector.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mismatch-classifier.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.test.ts \
  adapters/outbound/memory/in-memory-prompt-run-shadow-mode-observation-recorder.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  composition/prompt-run-shadow.providers.test.ts \
  composition/runtime-mode-shadow.providers.test.ts \
  adapters/inbound/cli/chat-prompt-cli-request.test.ts \
  adapters/outbound/socket/run-gateway-publisher.service.test.ts
```

Result: `PASS` — 9 files, 32 tests.

### Compatibility baseline

The exact 11-file command from `05-compatibility-baseline.md` passed.

Result: `PASS` — 11 files, 46 tests.

### Full package and owner checks

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

Results:

- Gateway full test: `PASS` — 276 files, 827 tests;
- Gateway typecheck/lint/build: `PASS`;
- Conversation and Agent Runtime typechecks: `PASS`.

### Architecture and governance

```sh
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs --strict
node governance/public-surfaces/root-facade-fitness.mjs --strict
node governance/public-surfaces/package-public-import-fitness.mjs --strict
node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict
PYTHONPYCACHEPREFIX=/tmp/orca-em4-p1-independent-review-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS` for all checks.

### Format and diff

- complete P1 targeted Prettier: `FAIL` — seven files listed in B6;
- `git diff --check`: `PASS`.

## Required Re-Review Evidence

Before re-review, provide focused tests proving:

1. forged/missing top-level, execution-level, and capability-decision safety markers
   degrade to `shadow_profile_derivation_unavailable`;
2. public task IDs and syntactically valid value-bearing correlation cannot be retained;
3. extra/forbidden own keys and nested values are explicitly rejected;
4. Runtime policy-version drift cannot become a Gateway-owned policy table or silently
   disappear;
5. actual production composition can switch shadow on/off with identical legacy inputs,
   outputs, public event envelopes, and call counts;
6. actual integrated legacy auto-route evidence reaches mismatch classification only and
   never selection, or an authoritative deferral is recorded; and
7. the whole P1 change set is Prettier-clean.

Re-run focused/baseline/full tests, package/owner typechecks, lint/build, public/port/
governance fitness, targeted Prettier, and `git diff --check`. P2 remains stopped until a
different-agent re-review records `PASS-BOUNDED`.

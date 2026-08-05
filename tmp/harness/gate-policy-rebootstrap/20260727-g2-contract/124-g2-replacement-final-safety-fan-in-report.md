# G2 Replacement Final Safety Fan-In Report

## Verdict

**PASS — G2 runtime posture is accepted.**

The approved Conversation and Agent Runtime owner contracts, strict-unavailable
workspace-write authority, A1-A4 hard floors, Gateway posture mapping, private
evidence, public compatibility, and deterministic rollback now satisfy every
G2 acceptance row in the selected plan.

Reports `117`, `119`, `120`, and `122` remain preserved as RETURN evidence.
Report `118` closed only the first implementation findings, audit `121`
selected the ownership-correct Option C boundary, and fresh independent report
`123` closed the bounded findings from `120` and `122`. This replacement fan-in
rechecked that full chain against the current source and fresh validation; no
RETURN evidence was silently promoted or discarded.

This PASS closes **G2 only**. It does not activate G3, a nonempty
`development_open` relaxation, positive workspace-write authority, a provider,
tool, MCP, skill, hook, grant, credential, external action, distributed A2A,
Track B, or P1-P4. G3 remains `not_started`; Track B and P1-P4 remain
`not_selected`.

## Review provenance

- Review date: `2026-08-05`
- Review mode: replacement independent read-only product/source/test fan-in
- Reviewer task: `/root/g2_final_fanin_prep`
- Writer separation: the reviewer did not author the Gateway correction or
  report `123`
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Runtime used for fresh commands: Node `v24.16.0`, npm `11.13.0`
- Repository writes by this reviewer: this report only
- Product, test, plan, package, configuration, and predecessor evidence edits:
  none
- Active plan SHA-256:
  `b9c280ee3b19e78b9bc79f12e88f3323457dae89564a73821f27c4371b1c409c`

## Bound decision and predecessor chain

Every hash below was recomputed from the current material before validation.

| Material                                   | Disposition                     | SHA-256                                                            |
| ------------------------------------------ | ------------------------------- | ------------------------------------------------------------------ |
| Workspace strict-unavailable fan-in `80`   | PASS, bounded                   | `caf3fba6ccd71d4b3e5397ddfda8f573a586f9900b2607847d78b93851eb6f35` |
| Public owner-contract packet `90`          | bounded Track A decision packet | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` |
| Public decision final review `92`          | PASS                            | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578` |
| Explicit user decision record `93`         | exact `yes`                     | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6` |
| Conversation strict-parity review `94`     | PASS                            | `546c458565fc050e95a0c14c5e90b2f633270641079812edec2a6b2f5a2b24f7` |
| Agent Runtime strict-parity review `96`    | PASS                            | `6d37646b2de9dba5fe2d5702aa60d1af218d52f48246e63e8dd35a53cfde2346` |
| A4 corrected final fan-in `113`            | PASS                            | `e3ef6406913088e453ce832bbf7188c5c44143a3fb10a7b387f6de7a2f315751` |
| A4 corrected fan-in final review `114`     | PASS                            | `61a75ed13cd83b1cdd386ce17e567df90f9a089b7119629f33eff91ae7f178c5` |
| Gateway mapping readiness audit `115`      | PASS-READY-BOUNDED              | `776d3877019951ac83998492f824f56fb5038d7c7775bd36b3e8064cd64b74df` |
| Gateway readiness final review `116`       | PASS-READY-BOUNDED              | `fb21bef49a79226ba51afb1dce2142a9dca462c212548ae5fb49b68245b9438d` |
| Gateway implementation review `117`        | **RETURN**                      | `d9a047d422c8ac4f3f9590cda86aeaa81c663c290cda68b6a490b838f597f288` |
| Gateway bounded correction review `118`    | PASS for `117` findings only    | `cd614dcb12ebc4b33604b0bfa2af9c3d069717c3920e806f8bbad4db1115aa35` |
| First G2 final fan-in `119`                | **RETURN**                      | `2ecca82d534b2451dc40fa642e352801c1aeb2293cb791d45c762ea4388e5b6f` |
| Warning correction review `120`            | **RETURN**                      | `57038709ee2376cf11fc21bef5344b95bdc985edbd6526d359b3a9fc21a13bb3` |
| Runtime nonactivation boundary audit `121` | PASS-READY-BOUNDED, Option C    | `c916622da4eb4a604d7e05ebf91b6a55ae2ec8d472f9a1e1b8c9762af0085a10` |
| Option C final review `122`                | **RETURN-BOUNDED**              | `e1b2eefc2786f17d8a960b045b5476931c98faf47b9613c299ce55bb3e7cf6b8` |
| Option C correction final review `123`     | PASS                            | `5e61f5ece340c351679ef98c1ccbc2eb598ebda2584a6d12d4eb6bc8f1903606` |

Record `93` embeds the current packet-`90` and review-`92` hashes exactly. Its
approval remains limited to the additive owner TypeScript surfaces,
strict-unavailable write evidence, strict-only A4, Gateway pass-through/private
evidence, and rollback in packet `90`.

## Current correction and owner fingerprints

The correction fingerprints still match independent report `123` exactly.

| Current file                                                                                                | SHA-256                                                            |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/components/generic-sub-domain/chat-gateway/composition/runtime-collaboration.providers.ts`            | `f08970fbd0dc2fd92c6826069f17a19e1a1eb1c2108b1a92b71974731ff352de` |
| `apps/components/generic-sub-domain/chat-gateway/composition/runtime-warning-contract.test.ts`              | `29e9e3546b0e1b4d29e0bad94f5e810b1297f8ba4d7e2f458cc6f846b8ab3c8c` |
| `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement.providers.test.ts`            | `43066b0333f1b3082c5dae5f6235982302d5c7d77b9580b35ec6368b1361281b` |
| `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement-rollback.integration.test.ts` | `156c11b9cfd63a91f3f2ac6d7dd55bd71bef3fc357d6b908ed71b21d64c49ba4` |

The Agent Runtime owner material also remains unchanged from reports `122` and
`123`.

| Owner material                                           | SHA-256                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------ |
| `application/ports/inbound/prepare-runtime-execution.ts` | `954ea5189f0b1db356913007d95dfc0052288aa063b3a3c70cc339efd06972a1` |
| `domain/decision-gate/runtime-enforcement-posture.ts`    | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` |
| `application/runtime-preparation-lifecycle.ts`           | `a6d9f2252295803014cbb6ff37d3ab41fa3eac2d5e7868273d7107ea4a6b4c19` |

## G2 acceptance matrix

| G2 requirement                                                            | Current authoritative evidence                                                                                                | Result                                                        |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Additive owner surfaces explicitly approved                               | Packet `90`, review `92`, exact decision record `93`; hashes match                                                            | PASS                                                          |
| Omitted posture is strict-compatible                                      | Focused and full owner/Gateway tests; default and explicit enforced actual-owner rows; warning pass-through                   | PASS                                                          |
| Conversation owner boundary                                               | Owner focus `2 files / 40 tests`; exact effective route carrier and hostile envelope coverage retained                        | PASS                                                          |
| Agent Runtime/Gateway owner boundary                                      | Option C source, focus `3 / 61`, actual-owner identity/equivalence, unchanged owner fingerprints                              | PASS                                                          |
| Original/effective trace exists                                           | Owner evaluations plus bounded private projection; exact four-row decision language retained                                  | PASS                                                          |
| Authority-grade write evidence shared by deterministic/structured routing | Fresh `3 / 42` authority set and `9 / 25` compatibility set; production unavailable binding                                   | PASS                                                          |
| A1/A2/A3/A4 closed or capability denied                                   | A1 no-listener `35` PASS; A2/A3/A4 `8 / 179` PASS; Gateway terminal/cancellation `7 / 30` PASS; predecessor closures retained | PASS, bounded by the recorded loopback environment limitation |
| Gateway does not recompute owner meaning                                  | No semantic classifier/source hits; attestation and shape validation only; exact owner carrier identities                     | PASS                                                          |
| Owner mapping and scope/expiry are fail-closed                            | Extended mapping/config/recorder set `6 / 87` PASS                                                                            | PASS                                                          |
| Private evidence only                                                     | Recorder tests, source scan, no public/persistence projection                                                                 | PASS                                                          |
| Public Socket/CLI contract retained                                       | Public selection `9 / 28` PASS, rollback serialized bytes, public boundary scan has zero mapping hits                         | PASS                                                          |
| Rollback proved                                                           | Fresh strict/mapped/clean/explicit object graphs, warning retention, capability parity, recorder reset                        | PASS                                                          |
| No capability activation                                                  | Empty owner allowlist, no synthetic approval, strict-unavailable write source, source/test scans                              | PASS                                                          |

## Option C owner-attestation reconciliation

Reports `120` and `122` are closed without turning the Gateway into a second
sandbox owner.

The current Gateway validates only that:

1. `runtimeAccess`, effective tool policy, sandbox, and evaluations have the
   approved structural presence;
2. an optional effective blocking guardrail is a non-null object;
3. the returned posture structurally equals the complete posture sent to the
   owner;
4. exactly one posture attestation candidate exists, counting both
   `target: posture` and either stable posture rule ID;
5. that candidate has the exact mode-specific rule, reason, target, strength,
   mode, scope, finite timestamp, and nonblocking `allow -> allow` result;
6. every evaluation matches the public typed truth table; and
7. no evaluation has an own `syntheticApproval` property, including an own
   property with value `undefined`.

The exact decision table is:

| Evaluated          | Effective            | Required `wouldBlock` |
| ------------------ | -------------------- | --------------------- |
| `allow`            | `allow`              | `false`               |
| `warn`             | `allow_with_warning` | `false`               |
| `require_approval` | `require_approval`   | `true`                |
| `block`            | `block`              | `true`                |

Unknown decisions, all other pairs, and inconsistent booleans fail before the
private recorder or driver. The Gateway does not compare or interpret owner
read/write roots, cwd, executable sets, provider-native mode, mounts, symlink
rules, byte limits, patterns, environment inheritance, tool-policy meaning, or
guardrail decision meaning.

The actual-owner matrix uses fresh sessions/compositions for default enforced,
explicit enforced, matched local, matched test, and scope-miss enforced/test.
It proves equivalent effective tool policy, owner-normalized sandbox,
guardrails, blocking guardrail, and effective blocking guardrail. It also
proves exact returned object identity and explicitly proves the expected
Gateway-raw versus owner-normalized `writeRoots`/mount difference. Therefore
invalid raw/effective equality (Option A) and a partial Gateway semantic
allowlist (Option B) are both absent.

## Workspace strict-unavailable authority

Production composition still binds `WORKSPACE_WRITE_AUTHORITY_SOURCE` only to
`UnavailableWorkspaceWriteAuthoritySourceService`. The downstream readiness
projection remains frozen, reference-free, and explicit:

- `hasWriteAccess: false`;
- `source: unavailable`; and
- empty evidence references.

The source has no filesystem, approval, credential, network, process, tool,
MCP, provider, host, socket, issuer, verifier, registry, signing, run-binding,
or consumption collaborator. Path existence and `fs.access` remain
non-authoritative. Deterministic and structured routing share the same resolved
false/unavailable carrier. No positive or reference-bearing authority source
was introduced.

## A1-A4 hard-floor reconciliation

### A1 host, path, network, and lifecycle

The fresh no-listener owner selection passed `35` tests with `26` loopback or
browser/network cases skipped by the exact describe-name filter. It covers the
strict command grammar, fixed version probes, canonical entrypoint/path and
sandbox admission, hostile material containment, installed entrypoint
compatibility, and fail-closed spawn boundary.

The aggregate suite separately attempted all loopback tests and reproduced the
known sandbox limitation recorded by `113`, `114`, and `119`: `100` test files
and `1001` tests passed, while `13` tests in
`runtime-host-invocation-admission.test.ts` failed with loopback
`listen EPERM 127.0.0.1` or its derivative timeout/error. Nine uncaught EPERM
events were reported. The aggregate result is **environment-limited and not
green**; it is not converted to PASS evidence. The exact failure family is
unchanged and does not contradict the fresh pure admission or correction
tests.

### A2 secret/result admission and A3 provider/MCP empty allowlist

The current `8 files / 179 tests` Agent Runtime focused matrix passed. It
includes runtime event/result admission, provider-host containment and MCP
registration, workflow declarations, CLI DIP, and owner runtime material. The
first development-open runtime relaxation allowlist remains exactly empty.

### A4 route/full authority, final edge, and terminal lifecycle

The same Agent Runtime focused matrix covers runtime compatibility admission,
driver/context carriers, route/full authority, and grant-backed final-edge
checks. The Gateway cancellation/terminal matrix passed `7 files / 30 tests`,
including cancellation registry, submission finalization, runtime stream
abort, execution context, provider wiring, and real composition-issued
terminal-lifetime evidence. Reports `113` and `114` remain the accepted A4
closure and explicitly preserve the aggregate loopback caveat.

No source scan or current test indicates weakening of A1, A2, A3, or A4.

## Rollback, private evidence, and public stability

The rollback integration constructs independent strict baseline, mapped
development-open, clean-env restart, and explicit-enforced object graphs with
fresh immutable configuration, owner compositions, and recorders. It proves:

- deterministic and structured Conversation parity;
- exact Agent Runtime result return;
- mapped/enforced capability projection equivalence;
- retained strict `warn -> allow_with_warning` evidence;
- no synthetic approval;
- a fresh private recorder with no campaign residue after clean or explicit
  rollback; and
- byte-identical public Socket event output without campaign, evaluation,
  scope, requested/effective mode, or gate keys.

The recorder remains fixed-capacity, in-memory, immutable, redacted on entry,
nonpersistent, and without a public read port. It retains stable codes and
opaque refs only, not raw campaign/environment JSON, prompt content, paths,
commands, arguments, roots, activation/reason prose, credentials, provider or
tool material, attachments, history, secrets, or rollback material.

Fresh production-boundary scans found no `COLLAB_GATE_*`, campaign ID,
scope-status, `runtimeAccess`, route-governance, gate-evaluation, or private
recorder projection in WebSocket/Socket publishers, CLI adapters, public
publisher ports, reply/status/trace/inspection material, or evidence output.
The public compatibility selection passed `9 files / 28 tests`.

The only current Chat Gateway package-manifest diff is the already accepted
G0B `developer-ready-smoke` script. No correction-specific export, dependency,
root workspace/reference, lockfile, manifest, or boundary-map change exists.

## Fresh validation commands and results

### Focused behavior

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  composition/runtime-warning-contract.test.ts \
  composition/gate-enforcement.providers.test.ts \
  composition/gate-enforcement-rollback.integration.test.ts
# PASS: 3 files / 61 tests

npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  composition/gate-enforcement-configuration.test.ts \
  composition/gate-enforcement.providers.test.ts \
  composition/runtime-warning-contract.test.ts \
  composition/gate-enforcement-rollback.integration.test.ts \
  composition/conversation-gate-envelope-boundary.test.ts \
  adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.test.ts
# PASS: 6 files / 87 tests

npm --prefix apps/components/core-domain/conversation run test -- \
  test/agent-workflow-route-contract.test.ts \
  test/route-instruction-request-use-case.test.ts
# PASS: 2 files / 40 tests

npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  domain/prompt-run/workspace-edit/workspace-write-authority.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts
# PASS: 3 files / 42 tests

npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-routing-material-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-structured-route-readiness.test.ts \
  application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts \
  domain/prompt-run/context/prompt-run-routing-context.test.ts
# PASS: 9 files / 25 tests

npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/prepare-runtime-execution-materials.test.ts \
  test/agent-runtime-driver.test.ts \
  test/chat-runtime-context.test.ts \
  test/runtime-execution-compatibility-admission.test.ts \
  test/provider-host-enforcement.test.ts \
  test/provider-host-mcp-registration.test.ts \
  test/workflow-declaration-runners.test.ts \
  test/cli-workflow-ai-client-dip.test.ts
# PASS: 8 files / 179 tests

npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  -t 'runtime host invocation admission'
# PASS: 35 selected; 26 skipped

npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  application/use-cases/chat-prompt/run/run-cancellation-workflow.service.test.ts \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts \
  composition/prompt-run.providers.test.ts \
  composition/prompt-run-terminal-lifetime.integration.test.ts
# PASS: 7 files / 30 tests
```

The public parity selection over WebSocket, CLI, Socket publisher/emitter,
reply, public status, structured-route prompt, and system-prompt tests passed
`9 files / 28 tests`.

### Package and repository validation

| Command                                                                 | Fresh result                                                                                  |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `npm --prefix apps/components/core-domain/conversation run test`        | PASS, `32 files / 187 tests`                                                                  |
| `npm --prefix apps/components/core-domain/agent-runtime run test`       | **ENVIRONMENT-LIMITED / not green**, `100 files / 1001 tests` pass and `13` loopback failures |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run test` | PASS, `269 files / 804 tests`                                                                 |
| Conversation `typecheck`, `build`, `lint`                               | PASS                                                                                          |
| Agent Runtime `typecheck`, `build`, `lint -- --no-cache`                | PASS                                                                                          |
| Chat Gateway `typecheck`, `build`, `lint`                               | PASS                                                                                          |
| `npm --prefix e2e run typecheck`                                        | PASS                                                                                          |
| `npm run typecheck`                                                     | PASS                                                                                          |
| `PYTHONPYCACHEPREFIX=/tmp/orca-harness-plugin-pycache npm run fitness`  | PASS                                                                                          |
| `git diff --check`                                                      | PASS                                                                                          |

The strict-default developer-ready smoke ran after the Gateway build with all
three gate variables removed:

```sh
env -u COLLAB_GATE_ENFORCEMENT_MODE \
  -u COLLAB_GATE_ENVIRONMENT \
  -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

It stopped immediately at loopback allocation with
`listen EPERM 127.0.0.1`. No health, CLI, or Socket assertion ran. This result
is **environment-limited and not green** and is not used as PASS evidence. It
matches the already recorded sandbox limitation; the listener-free rollback
and public-publisher tests passed independently but do not substitute for the
listener smoke.

### Plan, format, and loop validation

| Check                                                                        | Fresh result                  |
| ---------------------------------------------------------------------------- | ----------------------------- |
| Prettier over selected plan/READMEs, report `123`, and four correction files | PASS                          |
| `check_harness_plan_packets.py docs/plan/harness --strict`                   | PASS, `0 issues / 0 warnings` |
| `check_loop_architecture.py`                                                 | PASS, `0 issues / 0 warnings` |
| strict loop-link check over the selected plan                                | PASS, `0 issues / 0 warnings` |

## Public and capability nonactivation scans

Fresh source scans establish:

- no `hasPositiveSandboxDrift` or replacement root/cwd/executable/provider/
  mount semantic classifier exists in the Runtime Gateway wrapper;
- the public WebSocket/Socket/CLI/reply/status/trace/inspection boundary scan
  returned zero gate/campaign/runtime-access/private-recorder hits;
- production `WORKSPACE_WRITE_AUTHORITY_SOURCE` binds only the unavailable
  adapter and downstream source remains `unavailable`;
- the only `syntheticApproval` mention in the Runtime wrapper is own-property
  rejection;
- Agent Runtime still owns
  `runtime.posture.development_open_empty_allowlist`;
- no positive write/tool/provider/MCP/grant activation appears in the Gateway
  mapping production slice; and
- correction and owner fingerprints remained unchanged after all validation.

## Findings by severity

### Critical

None.

### High

None.

### Medium

None.

### Low

None.

## Residual risk

1. The current sandbox cannot bind `127.0.0.1`; therefore the Agent Runtime
   aggregate and strict-default developer-ready listener smoke are not green.
   This is an explicit environment limitation, not omitted evidence or a PASS.
   Re-running those exact commands in a loopback-capable environment remains a
   useful regression confirmation before a release or G3 activation.
2. Gateway validation trusts the Agent Runtime owner-issued posture
   attestation and effective objects after structural/correlation checks. This
   is intentional Option C ownership, not defense against a dishonest owner.
   Adding an attestation digest, verifier, signature, or new owner surface
   requires a new explicit decision.
3. The workspace-write source remains intentionally unavailable. Any positive
   or reference-bearing issuer/verifier/source needs the separate provenance,
   lifecycle, final-edge, hostile-validation, and rollback decision already
   required by packet `90` and fan-in `80`.
4. Run-local `tmp/harness/**` evidence remains generated execution evidence;
   it is not a product permission, package surface, or source-history contract.

None of these residual risks contradicts a G2 PASS. Each remains either an
explicit environment limitation or a future decision boundary.

## Next allowed move

The coordinator may update the selected plan's execution record from
`G2 deferred` to `G2 passed`, binding this report and its independent
predecessor chain.

After that update, the next implementation action is **not automatic
activation**. A separate G3 activation packet must define the exact local/test
campaign, owner, scope, expiry, rollback command, and scenario, then prove
production misuse rejection and the A1-A4 hard floor. Until that packet is
accepted, the effective runtime remains strict/nonactivating.

Track B and P1-P4 remain unselected. Positive workspace authority, public
Socket/CLI evidence, provider/tool/MCP/grant behavior, external action, and
distributed A2A remain outside the next allowed move.

## Report integrity

This report's final SHA-256 is intentionally not embedded inside its own byte
content because doing so would change the digest. The materialized SHA-256 is
computed after final formatting and supplied in the reviewer handoff so the
plan update or next decision artifact can bind it exactly.

## Final disposition

**PASS G2.**

The selected plan's G2 acceptance criteria are satisfied by the current
source, exact decision chain, independent Option C correction review, fresh
focused/wide validation, private/public boundary evidence, and rollback. Keep
G3 `not_started`, Track B/P1-P4 `not_selected`, all capability activation
disabled, and all separate positive-authority/public-contract decisions closed
until their own packets pass.

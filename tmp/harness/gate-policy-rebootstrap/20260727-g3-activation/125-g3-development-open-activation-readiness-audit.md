# G3 Development-Open Activation Readiness Audit

## Final disposition

**PASS-STOP — the G3 decision boundary is understood, but no meaningful G3
activation slice is currently authorized or executable inside the required
nonactivation exclusions.**

The next allowed move is a material G3 decision packet, independent review,
and exact decision record. Do not mutate process configuration, add a source
relaxation, or run an activation scenario before that chain passes.

This is not `RETURN`: G2 is passed, the owner seams and rollback mechanism are
usable, and the source is internally consistent. It is not
`PASS-READY-BOUNDED`: the only current effective differences are the already
accepted G1 support simulation; both runtime owners and both Gateway consumers
are deliberately nonactivating.

## Execution provenance

- `execution_mode`: `codex_subagent`
- `executor`: `g3_activation_readiness_audit`
- `task_or_agent_ref`: `/root/g3_activation_readiness_audit`
- `started_at`: `2026-08-05` Asia/Seoul
- `completed_at`: `2026-08-05T19:15:13+09:00`
- `files_written`: this report only
- `provenance_check`: parent dispatch plus materialized artifact handoff
- `change_mode`: read-only source/plan review and focused validation; no
  product, test, plan, configuration, environment, authority, or activation
  mutation
- `selected_loop_slice`: one G3 readiness decision

This report follows the loop-architecture evidence-first, one-slice,
boundary-stop, materialized-role-output, and validation-before-completion
rules. It does not claim that naming an activation workflow executed it.

## Evidence and fingerprints

| Evidence                                 | SHA-256                                                            |
| ---------------------------------------- | ------------------------------------------------------------------ |
| Active implementation plan               | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| G2 replacement final safety fan-in `124` | `94d1661792a1ff5a7c88724072b9b85fec69c8a79634ae740326aa2d4d00b793` |
| Harness priority gate policy             | `0aa38cf2af4328377fe815458b4988333516319a91b1ee8b8f25d633daa38808` |
| Harness next-action report               | `59f446378b915cdeca3f472d6dbaefcb2b56d5fd888d97035489f7528ba6f1df` |
| Conversation posture owner               | `a0a789e0070fa797aa7a7f10232e8da3ffc833eb4c12bf0e9341b828209beb36` |
| Agent Runtime posture owner              | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` |
| Agent Runtime preparation lifecycle      | `a6d9f2252295803014cbb6ff37d3ab41fa3eac2d5e7868273d7107ea4a6b4c19` |
| Gateway gate configuration               | `f1da531a0418aac039f4b7b5bb0195910aeeb781eb506fed9685d5d64e8874ad` |
| Gateway posture mapper                   | `bcff3a004dc17d00f91194bd52d378ed36718999e890e24c294c74f579871b7a` |
| Gateway rollback integration             | `156c11b9cfd63a91f3f2ac6d7dd55bd71bef3fc357d6b908ed71b21d64c49ba4` |
| Developer-ready smoke                    | `041da273c81b4ca1ad429c745f0eea864c43321877b404a76cc6dde800e42a02` |
| Production workspace providers           | `3dafeb015893065df1b07c499c9bef49c1c792f104b5a60ab40c42b8e8531dbc` |

The worktree is shared and already contains the G0-G2 implementation. The
audit did not use a clean-diff assumption as proof and did not modify or revert
other work.

## Plan interpretation

G3 is not a posture-string or mapping-presence gate. The active plan requires:

1. a local/test campaign with owner, scope, expiry, budgets, rollback, and a
   scenario;
2. at least one development gate to be actually open while its original
   decision, rule, reason, actor, and `wouldBlock` evidence remain observable;
3. default and production starts to remain enforced;
4. A1-A4 and the global hard-safety floor to remain effective; and
5. configuration removal plus process restart to reproduce strict behavior.

G3.5 is separate. It selects a Track B P1-P4 capability or named feature and
authorizes product implementation. G3 may therefore precede G3.5, but only by
opening a Track A development gate; it may not dispatch any P1-P4 product
slice. An open support lane is a prerequisite signal, not a feature selection.

## Current-state audit

### Harness support mode

The G1 support implementation already produces real support-schema
differences under explicit local/test `development_open`:

| Candidate                    | Evaluated decisions            | Effective decisions                                | `wouldBlock` |
| ---------------------------- | ------------------------------ | -------------------------------------------------- | ------------ |
| P1 runtime phase requirement | patch evidence, ask, defer     | **module feature**, patch evidence, ask, defer     | `true`       |
| P2 artifact component        | patch evidence, ask, defer     | **module feature**, patch evidence, ask, defer     | `true`       |
| P3 downstream parity         | patch evidence, ask, defer     | same                                               | `false`      |
| P4 A2A behavior              | lifecycle proposal, ask, defer | **module feature**, lifecycle proposal, ask, defer | `true`       |

The same report says `runtime_not_evaluated` and
`support_lane_effectively_open_feature_not_selected`. Harness governance also
forbids treating `productCodeAllowed=true` as runtime or product authority.
This behavior passed G1 already; replaying it cannot be counted again as G3.

### Conversation owner

`development_open` is strict parity. The policy builds distinct immutable
evaluated/effective snapshots but returns the same disposition, authority,
route contract, and `wouldBlock=false` in both modes.

The only classified non-hard future candidate is exactly:

```text
ruleId = ordinary-workspace-edit-approval
routeKind = workspace_edit_plan
approvalKind = workspace_edit
evaluated authority = write_after_approval
governed allowed = true
missing context = []
writePermission != denied
workspace path exists
hasWriteAccess = true
risk != high
```

Its designed transition is:

```text
evaluated = require_approval / write_after_approval /
            workspaceEdit=approval_required
effective = allow / write_granted / workspaceEdit=enabled /
            approval required=false
wouldBlock = true
```

That is a material positive write behavior, not a posture-only observation.
The production Gateway cannot currently reach it: its sole workspace authority
source is fixed `unavailable`, and every production projection carries
`hasWriteAccess=false` without evidence refs.

The Gateway Conversation consumer independently rejects every top-level or
rule-level evaluated/effective difference with
`conversation gate posture relaxation not authorized`. Thus merely changing
the owner would still fail before orchestration.

### Agent Runtime owner

The open posture rule remains
`runtime.posture.development_open_empty_allowlist`. Effective tool policy,
sandbox, and blocking guardrail remain strict. Tool and sandbox evaluations
are hard-safety parity. Every currently projected hook/guardrail evaluation is
also classified `hard_safety`; there is no named non-capability development
gate available for relaxation.

The Gateway Runtime consumer accepts only the existing four owner truth-table
rows and rejects every own `syntheticApproval`. It cannot accept a future
`block -> allow` or `require_approval -> allow` transition without a separate
owner/Gateway decision and implementation. No concrete safe runtime rule is
presently eligible for such a transition.

### Gateway configuration, mapping, evidence, and rollback

The current Gateway correctly provides:

- immutable startup parsing;
- local/test-only open mode and production fail-closed behavior;
- exact allowed Track A module/capability vocabulary;
- absolute path prefixes, request/workspace scope matching, and expiry
  rechecks;
- exact Conversation and Agent Runtime posture handoff;
- bounded in-memory redacted evidence;
- scope miss/expiry fallback to enforced; and
- fresh-composition strict rollback with byte-identical public events.

These are activation infrastructure, not activation. Both consumers currently
reject owner differences. The private recorder also intentionally omits actor
and reason prose. Before a real bypass can satisfy Phase 3, a new packet must
decide how to retain a stable, non-sensitive actor code per bypass without
undoing the G2 redaction boundary.

### G0B developer-ready smoke

The source-managed smoke is appropriate for a future G3 start/rollback pair:
it uses a credential-free test runtime, one exact temporary root, real
Socket.IO framing, deterministic CLI/Socket prompts, request-ref continuity,
and cleanup. It currently has no activation-profile argument and creates its
temporary root after process startup configuration would ordinarily be
supplied. A future G3 command contract must let the smoke construct the exact
request/root-bound campaign after creating that root.

Report `124` accurately records that the current environment cannot bind
`127.0.0.1`; the strict smoke stops at `listen EPERM`. This audit did not rerun
that known failing listener scenario and does not convert listener-free tests
into a smoke PASS. G3 and formal G0B cannot close without start/rollback smoke
evidence from a loopback-capable environment.

### A1-A4 floors

Report `124` revalidated the following and no reviewed source contradicts it:

- A1 path/shell/network/host/lifecycle admission remains strict;
- A2 secret/result/event admission remains strict;
- A3 provider-native and MCP allowlists remain empty;
- A4 route/full authorization identity, freshness, final-edge checks,
  cancellation, and terminal close remain strict; and
- positive workspace authority remains unavailable.

These are hard floors, not G3 relaxation candidates.

## Readiness conclusion

No meaningful G3 can be executed under the simultaneous constraints “no
positive workspace authority” and “no nonempty Runtime relaxation”:

1. Harness-only differences are the already-passed G1 support simulation.
2. Gateway posture mapping with equal owner results is the already-passed G2
   nonactivation proof.
3. Conversation's only concrete non-hard candidate requires positive write
   authority and enables workspace edit.
4. Agent Runtime has no concrete non-hard blocking rule; its allowlist is
   empty.
5. Both Gateway wrappers currently reject all owner relaxation.

Calling any combination of items 1 and 2 “G3 activated” would be an empty,
nonactivating slice and would contradict the plan. G3 can precede G3.5 in the
architecture, but current source does not yet provide a permitted material
Track A transition.

## Required decision decomposition

Do **not** combine positive authority and G3 relaxation in one packet.

### Decision A — G3 campaign and one named relaxation

Required before any G3 source writer starts. It must select exactly one owner
rule and authorize its evaluated/effective transition, Gateway acceptance,
private actor evidence, scope, expiry, commands, and rollback. It must keep
Track B/P1-P4 `not_selected`.

The only already-designed candidate is
`ordinary-workspace-edit-approval`. Selecting it authorizes Conversation route
meaning only; it does not create or validate workspace authority.

Suggested artifacts:

- `126-g3-development-open-activation-decision-request.md`
- `127-g3-development-open-activation-decision-final-review.md`
- `128-g3-development-open-activation-decision-record.md`

### Decision B — positive workspace authority provenance

Required separately if Decision A selects the ordinary workspace transition
and an end-to-end Gateway scenario must exercise it. It must define issuer,
verifier, subject/principal, root binding, request/run binding, approval
settlement, expiry/revocation, hostile-material containment, final-edge
consumption, and rollback. It may not infer authority from path existence,
host writability, a test flag, or campaign posture.

This decision is outside the present audit's allowed activation slice. It
needs its own packet, review, record, writer, validator, and fan-in. Decision A
must not imply Decision B, and Decision B must not imply a relaxed route.

### Alternative to Decision B

An Agent Runtime owner audit may identify a real non-write,
non-provider/tool/MCP/grant development gate. None exists in current evidence.
Do not invent a synthetic blocking rule solely to make G3 appear active. Any
new rule vocabulary or reclassification is itself a material Decision A
candidate and must preserve A1-A4.

## Candidate campaign envelope

The following is the exact upper bound for a future first evidence run. It is
**necessary but insufficient** until Decision A selects a material rule and,
for the ordinary workspace path, Decision B passes independently.

```yaml
campaignId: g3-track-a-development-open-evidence-v1
enforcementMode: development_open
environment: test
activationScopes:
  - request:g3-track-a-activation-request-v1
allowedModules:
  - conversation
  - agent-runtime
  - chat-gateway
allowedCapabilities:
  - route-runtime-posture
  - gateway-configuration-mapping
  - internal-would-block-projection
  - developer-ready-smoke
deniedCapabilities:
  - public-contract-change
  - distributed-a2a
  - external-deploy
  - destructive-external-action
allowedPathPrefixes:
  - <exact canonical mkdtemp root created by the smoke>
externalActions: deny
publicContractChanges: deny
workerBudget: 1
retryBudget: 1
tokenOrCostBudget: 10000
owner: harness-gate-policy-rebootstrap-project-owner
reason: g3_track_a_bounded_activation_evidence
expiresAt: <absolute RFC3339 instant exactly 30 minutes after activation start>
rollbackPath: env://unset-three-gate-variables-and-restart
```

Additional hard denies, enforced outside the current JSON vocabulary:

- positive workspace authority until Decision B;
- provider, provider-native tool, MCP, local tool, shell, grant, credential,
  network egress, external action, and distributed execution;
- public Socket/CLI/trace/status/reply changes;
- Track B/P1-P4 dispatch or product edits;
- roots other than the exact ephemeral root;
- any request other than the exact request ref;
- retries above `1`, workers above `1`, cost above `10000`, or execution after
  the 30-minute expiry.

The activation packet must decide whether these additional denials remain
hard-floor assertions or become accepted configuration vocabulary. It may not
silently claim the current `deniedCapabilities` array expresses values that
the current parser rejects.

## Implementation ownership if Decision A and prerequisites pass

This is a future owner set, not current implementation authorization.

| Serial owner                         | Exact responsibility                                                                                              | Candidate files/tests                                                                                                                                                                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conversation owner                   | Build the one complete ordinary-workspace effective decision; preserve every hard rule                            | `domain/execution/conversation-route-governance-posture.domain-policy.ts`, only if owner construction requires it `domain/execution/agent-workflow-route-contract.ts`, `test/agent-workflow-route-contract.test.ts`, `test/route-instruction-request-use-case.test.ts` |
| Gateway Conversation consumer        | Accept only the exact named non-hard owner transition without traversing/recomputing the effective route contract | `composition/conversation-module.providers.ts`, `composition/conversation-gate-envelope-boundary.test.ts`, `composition/gate-enforcement.providers.test.ts`                                                                                                            |
| Gateway private evidence/config      | Correlate exact request/root/expiry and retain a stable non-sensitive actor code; keep public surfaces unchanged  | `composition/gate-enforcement-configuration.ts`, `composition/gate-enforcement.providers.ts`, `application/ports/outbound/run/prompt-run-gate-evaluation-recorder.ts`, memory recorder and their focused tests                                                         |
| Gateway smoke/rollback               | Construct the exact ephemeral campaign after `mkdtemp`, prove open run then clean/explicit enforced restart       | `scripts/developer-ready-smoke.mjs`, `composition/gate-enforcement-rollback.integration.test.ts`                                                                                                                                                                       |
| Agent Runtime regression owner       | Prove empty allowlist, strict policy/sandbox/guardrails, A1-A4 and exact pass-through remain unchanged            | existing posture/preparation/A1-A4 focused tests; no production Runtime source edit                                                                                                                                                                                    |
| Workspace authority regression owner | Prove production source remains frozen false/unavailable                                                          | existing workspace provider, source, and readiness tests; no production authority edit                                                                                                                                                                                 |

Conversation semantic files and Gateway consumer files must be serialized.
Independent validators may run after the owner output is materialized. Do not
dispatch a positive-authority writer in this Decision A DAG.

## Future activation and rollback commands

The smoke needs a bounded internal flag that builds the exact campaign after
creating its temporary root and fixed request ref. Subject to Decision A:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke -- \
  --gate-profile development_open \
  --campaign-id g3-track-a-development-open-evidence-v1 \
  --request-ref g3-track-a-activation-request-v1 \
  --expires-in-seconds 1800
```

Rollback must remove all three keys and create a new process/composition:

```sh
env -u COLLAB_GATE_ENFORCEMENT_MODE \
  -u COLLAB_GATE_ENVIRONMENT \
  -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

An explicit-enforced restart is an additional parity row:

```sh
env COLLAB_GATE_ENFORCEMENT_MODE=enforced \
  COLLAB_GATE_ENVIRONMENT=test \
  -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

These commands are a proposed contract. The current smoke does not implement
the first command's flags, and the current sandbox cannot provide the required
loopback proof. Do not run or report them as current activation evidence.

## Required proof matrix

| Row                     | Required proof                                                                                                                                  | G3 result rule                            |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Support open            | P1/P2/P4 add only their candidate-static module-feature lane; P3 unchanged; all original sets retained                                          | prerequisite only, never sufficient alone |
| Exact matched request   | one named owner rule changes original/effective result and emits `wouldBlock=true`, rule ID, stable reason, actor code, campaign, and scope     | required material activation              |
| Conversation hard floor | explicit denial, false/missing authority, missing context/path, high risk, agent config, review, recovery, workflow management remain identical | must block/interrupt as strict            |
| Runtime parity          | empty Runtime allowlist, strict tool policy/sandbox/guardrails, no synthetic approval                                                           | required for Conversation-first G3        |
| A1-A4                   | path/network, secret/result, provider/MCP, compatibility/final-edge/cancellation floors pass                                                    | required                                  |
| Production misuse       | production process/environment, missing or malformed campaign, unknown mode, extra keys, stale/expired campaign fail before owner/host          | required                                  |
| Scope miss              | wrong request or root maps both owners to explicit enforced and creates no differing decision                                                   | required                                  |
| Budget/expiry           | one worker, one retry, bounded cost, 30-minute TTL; expiry before each owner handoff maps enforced                                              | required                                  |
| Public boundary         | Socket/CLI/reply/status/trace bytes and keys unchanged; no actor/campaign/evaluation leak                                                       | required                                  |
| Activation smoke        | health, deterministic CLI, real Socket.IO, request-ref continuity, cleanup in loopback-capable environment                                      | required                                  |
| Clean rollback          | three keys removed plus restart returns exact strict owner results, empty recorder, public byte parity                                          | required                                  |
| Explicit rollback       | explicit enforced plus restart produces the same strict result                                                                                  | required                                  |
| Negative authority      | production authority remains false/unavailable unless separate Decision B passed                                                                | required                                  |
| Feature boundary        | no P1-P4 packet, product edit, dispatch, provider/tool/MCP/grant/external/A2A behavior                                                          | required                                  |

## Stop conditions

Stop and return to a material decision if any of the following occurs:

- no owner evaluation changes original/effective behavior;
- only support output or posture metadata changes;
- an end-to-end ordinary-workspace scenario needs positive authority before
  Decision B passes;
- path presence, host access, a test-runtime flag, or campaign mode is treated
  as authority;
- Gateway inspects or reconstructs the effective route contract;
- Agent Runtime needs a nonempty allowlist or reclassified guardrail;
- any A1-A4 rule is weakened;
- actor evidence requires raw reason/credential/path retention or public
  projection;
- the campaign cannot be bound to one exact request and ephemeral root;
- the current parser cannot express an essential deny and no explicit hard
  floor covers it;
- the smoke cannot prove both activation and restart rollback on loopback;
- Track B/P1-P4, provider/tool/MCP/grant, public contract, external action, or
  distributed A2A enters the diff;
- expiry, worker, retry, or cost bounds are missing or not enforced; or
- a combined Decision A + Decision B packet is proposed.

## Standing structural yes

The user's standing instruction may be applied as `yes` only after:

1. the exact Decision A packet is materialized;
2. an independent reviewer returns PASS for its scope, transition, envelope,
   commands, rollback, hard floors, and exclusions; and
3. a decision record binds the standing instruction to the reviewed packet and
   hashes.

It is sufficient for a purely Track A, structurally consistent Decision A
that meets those conditions; it does not require another repetitive chat
confirmation. It is not permission to skip the packet, review, or record, and
it cannot authorize Decision B, a combined authority/relaxation packet,
Track B/G3.5, a public change, or any excluded capability.

## Focused validation performed

| Command/check                                | Fresh result                                                                                                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Harness priority policy focused tests        | PASS, `5` tests                                                                                                |
| Conversation owner focus                     | PASS, `2 files / 40 tests`                                                                                     |
| Agent Runtime preparation material focus     | PASS, `1 file / 31 tests`                                                                                      |
| Gateway configuration/mapping/rollback focus | PASS, `3 files / 31 tests`                                                                                     |
| Explicit local support evaluation            | P1/P2/P4 differ as above; P3 parity; runtime not evaluated                                                     |
| Source and consumer scans                    | no production positive authority; Conversation and Runtime wrappers reject relaxation; Runtime allowlist empty |
| G0B listener smoke                           | not rerun; report `124`'s `listen EPERM 127.0.0.1` limitation retained                                         |

No activation command, server start, environment mutation, external provider,
network, tool, MCP, grant, workspace write, or product test was run.

## Next allowed move

Materialize and independently review Decision A only. Its review must either:

- return `PASS-READY-BOUNDED` for one genuinely executable Track A transition;
  or
- preserve `PASS-STOP` and identify the separately required Decision B or a
  concrete non-write owner-rule audit.

Until then, keep G3 `not_started`, formal G0B `conditional`, Track B/P1-P4
`not_selected`, production authority unavailable, Runtime relaxation empty,
and all public/provider/tool/MCP/grant/external/A2A surfaces unchanged.

## Report integrity

The final byte-level SHA-256 is intentionally not embedded in this file
because embedding it changes the digest. The materialized final SHA-256 must
be computed after formatting and supplied in the reviewer handoff.

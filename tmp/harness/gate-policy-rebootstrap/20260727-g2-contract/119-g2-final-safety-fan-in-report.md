# G2 Final Safety Fan-In Report

## Verdict

**RETURN — G2 does not pass.**

The approved owner surfaces, private evidence, strict-unavailable workspace
authority, A1-A4 closures, public Socket/CLI stability, and deterministic
restart rollback are present in the current worktree. However, the Gateway
Runtime handoff rejects one valid strict Agent Runtime owner result:
`evaluatedDecision: 'warn'` with
`effectiveDecision: 'allow_with_warning'`.

That mapping is an established part of the approved Agent Runtime owner
contract and is independent of posture. Rejecting it changes omitted/enforced
behavior and makes the Gateway independently interpret owner decision meaning.
Consequently, two G2 acceptance rows are not closed:

1. omitted posture is not strict-compatible over the complete owner result
   space; and
2. the Gateway owner boundary is not preserved for Runtime warning evidence.

This RETURN does not reopen A1, A2, A3, A4, workspace strict-unavailable
authority, or the accepted Gateway restart/public-boundary work. It does not
authorize G3, `development_open` behavior, positive authority, a provider,
tool, MCP, skill, hook, grant, external action, Track B, or P1-P4.

## Review provenance

- Review date: `2026-08-05`
- Review mode: fresh independent read-only source/evidence review plus current
  validation; this report is the only repository file written by the reviewer
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Active plan SHA-256:
  `b9c280ee3b19e78b9bc79f12e88f3323457dae89564a73821f27c4371b1c409c`
- Current Gateway Runtime handoff SHA-256:
  `f2a924f39ac94d24ae28138c32cccfed1825567bf1b737f8d6d8dd34c6664441`
- Current Agent Runtime lifecycle SHA-256:
  `a6d9f2252295803014cbb6ff37d3ab41fa3eac2d5e7868273d7107ea4a6b4c19`
- No source, test, plan, prior decision, or prior report was edited.

## Bound decision and predecessor chain

All hashes below were recomputed from the current files.

| Material                                 | SHA-256 / disposition                                                                                    |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Public decision packet `90`              | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986`; bounded Track A contract             |
| Public final review `92`                 | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578`; PASS                                 |
| Explicit decision record `93`            | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6`; exact `yes`                          |
| Conversation strict-parity review `94`   | `546c458565fc050e95a0c14c5e90b2f633270641079812edec2a6b2f5a2b24f7`; PASS                                 |
| Agent Runtime strict-parity review `96`  | `6d37646b2de9dba5fe2d5702aa60d1af218d52f48246e63e8dd35a53cfde2346`; PASS                                 |
| Workspace strict-unavailable fan-in `80` | `caf3fba6ccd71d4b3e5397ddfda8f573a586f9900b2607847d78b93851eb6f35`; PASS                                 |
| A4 corrected fan-in `113`                | `e3ef6406913088e453ce832bbf7188c5c44143a3fb10a7b387f6de7a2f315751`; PASS                                 |
| A4 final review `114`                    | `61a75ed13cd83b1cdd386ce17e567df90f9a089b7119629f33eff91ae7f178c5`; PASS                                 |
| Gateway readiness audit `115`            | `776d3877019951ac83998492f824f56fb5038d7c7775bd36b3e8064cd64b74df`; PASS-READY-BOUNDED                   |
| Gateway readiness review `116`           | `fb21bef49a79226ba51afb1dce2142a9dca462c212548ae5fb49b68245b9438d`; PASS-READY-BOUNDED                   |
| Gateway implementation review `117`      | `d9a047d422c8ac4f3f9590cda86aeaa81c663c290cda68b6a490b838f597f288`; RETURN                               |
| Gateway correction review `118`          | `cd614dcb12ebc4b33604b0bfa2af9c3d069717c3920e806f8bbad4db1115aa35`; PASS for the two `117` findings only |

The approval record's packet/review hashes match the current packet `90` and
review `92`. Review `118` correctly closes review `117`'s missing rollback
proof and route-contract traversal findings, but it explicitly leaves the
final G2 fan-in to this review. It is not evidence for the newly identified
Runtime warning compatibility row.

## A1-A4 evidence chain

| Slice                                                               | Current accepted evidence           | Recomputed SHA-256                                                                                                                                                                                         | Fresh current-state evidence                                                                                                | Result        |
| ------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------- |
| A1 host/path/network lifecycle                                      | final reviews `94`, `95`, `97`      | `001b6f0b707ea9d777772b5789a81a32ef5ae9618349dfe1800a5bf67e03af7b`, `52de31ef8dc0b4802c68c1eb06bf861c6f3a3a65d603b0493003362be7947424`, `21eb5b759b2c71841bd83b4b1049112c9866243ee1c2e3e37c4b25cc31e58eff` | pure host-admission selection: `35 passed`, `26 skipped`; aggregate network caveat recorded below                           | PASS, bounded |
| A2 secret/result admission                                          | final review `92`                   | `9f13b786050ff71a8164b693b78e8742451092f99adbecf37b9e81bd438191af`                                                                                                                                         | shared A2/A3/A4 focused Agent Runtime set: `8 files / 179 tests` PASS                                                       | PASS, bounded |
| A3 provider/MCP empty allowlist                                     | final reviews `98`, `99`            | `f06df0fb6d4cc2e539fd23dd39cf477534ddae6d36b886d6b1cc92af3cb23994`, `6db4120adcf3db29eb7769dc0bbb1dda660e1af9cc07e1bdcbe86b41ecb7e4e3`                                                                     | provider-host enforcement, MCP registration, declaration runners included in `8 / 179` PASS                                 | PASS, bounded |
| A4 route/full identity, final edge, terminal/cancellation lifecycle | corrected fan-in/review `113`/`114` | hashes above                                                                                                                                                                                               | Gateway lifecycle/terminal selection: `7 files / 30 tests` PASS; compatibility/driver selections included in `8 / 179` PASS | PASS, bounded |

No RETURN evidence was promoted into these PASS results. A1-A4 remain hard
floors. The present finding is in the later Gateway consumer mapping layer.

## G2 requirement matrix

| G2 acceptance requirement                                                 | Current evidence                                                                                                                                                            | Result                                                                                  |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Additive Conversation/Agent Runtime owner surfaces explicitly approved    | Packet `90`, review `92`, and exact user decision record `93`; current public package export topology is unchanged                                                          | PASS                                                                                    |
| Omitted posture strict-compatible                                         | Agent Runtime omission still materializes enforced posture, but the Gateway wrapper rejects a valid strict owner warning result                                             | **RETURN**                                                                              |
| Conversation owner boundary                                               | Gateway calls the governed owner operation and returns the exact effective route-contract object; hostile opaque-contract test passes without traversal                     | PASS                                                                                    |
| Agent Runtime/Gateway owner boundary                                      | Exact `runtimeAccess`, effective tool policy, sandbox, and guardrail are carried to their consumers, but the Gateway independently rejects an owner-defined warning mapping | **RETURN**                                                                              |
| Original/effective trace                                                  | Owner evaluations contain both decisions; process-private recorder projects both as immutable bounded evidence                                                              | PASS                                                                                    |
| Private evidence only                                                     | Recorder has no public read or persistence port; public/persistent boundary scans contain no gate/campaign/runtime-access projection                                        | PASS                                                                                    |
| Authority-grade write evidence shared by deterministic/structured routing | One resolver result is carried to both routes; production source remains reference-free unavailable and returns `hasWriteAccess: false`                                     | PASS                                                                                    |
| A1/A2/A3/A4 closed or denied                                              | Current chain and focused tests above                                                                                                                                       | PASS, with loopback caveat accurately excluded                                          |
| Gateway does not recompute owner results                                  | Conversation route and final Runtime carriers are identity/pass-through, but Runtime decision-pair validation incorrectly reinterprets owner warning semantics              | **RETURN**                                                                              |
| Public Socket/CLI schema retained                                         | No mapping terms in Socket/CLI/publisher/reply/status/trace/inspection production boundaries; rollback publisher bytes are equal                                            | PASS                                                                                    |
| Rollback proved                                                           | Fresh strict, mapped, clean-restart, and explicit-enforced object graphs reproduce owner/public outcomes and reset the private recorder                                     | PASS for the exercised strict/no-warning scenario; it does not cure the warning blocker |

## Blocking finding

### HIGH — valid strict Runtime warning is rejected at the Gateway boundary

The Agent Runtime owner intentionally represents a guardrail warning as:

```text
evaluatedDecision = warn
effectiveDecision = allow_with_warning
wouldBlock = false
```

This is current owner source behavior in
`application/runtime-preparation-lifecycle.ts:152-176`. The accepted Agent
Runtime final review `96` explicitly preserves the same mapping and says it is
independent of posture. Its focused test accepts exact equality **or** this one
established warning representation.

The Gateway wrapper instead rejects every non-identical decision pair:

```text
runtime-collaboration.providers.ts:270-276
evaluation.evaluatedDecision !== evaluation.effectiveDecision
  -> throw "runtime gate posture relaxation not authorized"
```

The check runs after the owner returns and before the result is recorded or
returned, including when posture omission maps to explicit enforced. Therefore
a warning that was valid before the Gateway mapping slice now fails the entire
preparation. This is neither capability activation nor a strict-to-open
relaxation.

A fresh executable counterexample used the built current provider after the
successful Gateway build. It supplied omitted/enforced mapping, unchanged
strict tool/sandbox material, no synthetic approval, and the valid owner pair
`warn -> allow_with_warning`. The current wrapper threw exactly:

```text
runtime gate posture relaxation not authorized
```

The existing mapping and rollback tests cover only `allow -> allow` and
`block -> block`; they do not exercise this accepted owner-contract row. This
explains why `33` focused tests, the full Gateway suite, and review `118` pass
without detecting the incompatibility.

This contradicts:

- plan G2's omitted-posture strict-compatibility requirement;
- packet `90`'s requirement to use the complete Agent Runtime effective result
  unchanged; and
- packet `90`'s prohibition on computing an effective owner decision at the
  Gateway.

### Bounded correction

The correction can remain inside the already authorized Gateway mapping file
and its focused tests:

1. preserve the owner-defined `warn -> allow_with_warning` pair as a valid
   strict-equivalent representation when checking for an unauthorized
   development relaxation;
2. continue rejecting all other evaluated/effective differences and every
   `syntheticApproval` in this nonactivating slice;
3. add omitted-enforced and matched-local/test tests proving the exact warning
   owner object is returned and privately recorded without reconstruction;
4. extend the fresh-restart rollback test with the warning row; and
5. rerun a fresh independent correction review, then rerun this final G2 fan-in.

The correction must not change Agent Runtime owner code or enums, construct a
Gateway effective decision, add a public field, activate an allowlist, or turn
a `block` into an allow. If a broader interpretation is required, return to an
explicit decision instead of weakening the check.

## Current implementation fingerprints

The corrected Gateway mapping files still match reviews `117`/`118` exactly.

| Current file                                                                        | SHA-256                                                            |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `composition/gate-enforcement-configuration.ts`                                     | `f1da531a0418aac039f4b7b5bb0195910aeeb781eb506fed9685d5d64e8874ad` |
| `composition/gate-enforcement.providers.ts`                                         | `bcff3a004dc17d00f91194bd52d378ed36718999e890e24c294c74f579871b7a` |
| `application/ports/outbound/run/prompt-run-gate-evaluation-recorder.ts`             | `47993545a74ba5d429b8e4419cae6d7f7a60ce57e1bc8203f2bce16b65b57789` |
| `adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.ts` | `a54143e15ddcdf0ea06411dd161ab4e8ad47dd9c3a0c6679c4df2a7587998c8b` |
| `composition/conversation.providers.ts`                                             | `f29c936e56dcccef29685107195e1dee3908e30c8a3ab81330a2b90ced0164f0` |
| `composition/conversation-module.providers.ts`                                      | `24f0f909acdd38c3be1128e3d4e7d2e39db443b08e608021464a55a6ac9da268` |
| `composition/runtime-collaboration.providers.ts`                                    | `f2a924f39ac94d24ae28138c32cccfed1825567bf1b737f8d6d8dd34c6664441` |
| `runtime-manifest/runtime-manifest-preparation.ts`                                  | `c7ef4901dd96ef1c196029a8375075a99d0caf31d93087e8eda36c5a08f0e7de` |
| `runtime-text/runtime-text-execution-context.ts`                                    | `b84389a6cd021c302ba2f74119a959650e4bd2f94c02f1191e2062580bfb872b` |
| `composition/conversation-gate-envelope-boundary.test.ts`                           | `e40191eeb6793bd784dce3a7f6f6088cd76705fadc69255130c707aa15c25bea` |
| `composition/gate-enforcement-rollback.integration.test.ts`                         | `4089d3d71ab7b1bc5c46a6baea0f2f1f7f1acf1daff347e593dea6480e9aa7cf` |
| `composition/gate-enforcement.providers.test.ts`                                    | `dfd50ee48494742298582bdefaab48723a96f884423bce124a5a33816de97e8b` |

## Fresh validation evidence

| Check                                                                    | Current result                                                                                                                    |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Gateway mapping/envelope/rollback/recorder focused set                   | PASS — `5 files / 33 tests`                                                                                                       |
| Gateway workspace deterministic/structured authority set                 | PASS — `3 files / 42 tests`                                                                                                       |
| Gateway terminal/cancellation/A4 set                                     | PASS — `7 files / 30 tests`                                                                                                       |
| Gateway full suite                                                       | PASS — `268 files / 750 tests`                                                                                                    |
| Conversation full suite                                                  | PASS — `32 files / 187 tests`                                                                                                     |
| Agent Runtime A2/A3/A4 focused set                                       | PASS — `8 files / 179 tests`                                                                                                      |
| Agent Runtime pure A1 host-admission selection                           | PASS — `35 selected`; `26 skipped`                                                                                                |
| Agent Runtime aggregate suite                                            | **ENVIRONMENT-LIMITED / not green** — `100 files / 1001 tests` pass, `13` failures in `runtime-host-invocation-admission.test.ts` |
| Conversation typecheck                                                   | PASS                                                                                                                              |
| Agent Runtime typecheck                                                  | PASS                                                                                                                              |
| Gateway typecheck/build/lint                                             | PASS                                                                                                                              |
| Root typecheck                                                           | PASS                                                                                                                              |
| Root fitness with `PYTHONPYCACHEPREFIX=/tmp/orca-harness-plugin-pycache` | PASS                                                                                                                              |
| `git diff --check`                                                       | PASS                                                                                                                              |
| Strict-default developer-ready smoke                                     | **ENVIRONMENT-LIMITED / not green** — immediate `listen EPERM 127.0.0.1` before health/Socket assertions                          |
| Executable strict-warning counterexample                                 | **REPRODUCED** — current Gateway throws `runtime gate posture relaxation not authorized`                                          |

The Agent Runtime aggregate failures are not converted into PASS evidence.
All 13 are in the previously identified loopback/proxy family and arise from
the sandbox's `listen EPERM 127.0.0.1` restriction or derivative timeout. The
strict-default Gateway smoke is reported the same way. The deterministic
fresh-composition rollback test requires no listener and passed, but neither
environment limitation explains the strict-warning counterexample.

## Public and capability nonactivation scans

Current production scans show:

- no `COLLAB_GATE_*`, campaign, scope-status, route-governance,
  `runtimeAccess`, or private-recorder term in Socket/WebSocket publisher,
  public client port, reply, status, trace, or runtime-inspection boundaries;
- no Gateway mapping change to Conversation or Agent Runtime package export
  maps, the module boundary map, root configuration, dependency, or lockfile;
- the only current Chat Gateway package-manifest diff is the pre-existing
  `developer-ready-smoke` script, not a public contract or capability;
- `WORKSPACE_WRITE_AUTHORITY_SOURCE` is still bound to
  `UnavailableWorkspaceWriteAuthoritySourceService`;
- production authority readiness still returns frozen
  `hasWriteAccess: false`, `source: 'unavailable'`, and empty evidence refs;
- Agent Runtime still names the first open posture rule
  `runtime.posture.development_open_empty_allowlist` and clones strict tool,
  sandbox, and guardrail outcomes; and
- focused/full tests show no synthetic approval, positive write authority,
  provider-native tool allowance, MCP/provider registration, or grant
  activation from the Gateway mapping slice.

## Remaining G3 exclusions and next allowed move

G2 remains `deferred`. G3 remains `not_started`; Track B and P1-P4 remain
`not_selected`. No positive or reference-bearing workspace authority source,
provenance mechanism, nonempty relaxation allowlist, public evidence surface,
external action, provider/tool/MCP/skill/hook/grant capability, or distributed
A2A behavior is authorized.

The only next allowed move is one serialized bounded correction of the Runtime
warning compatibility row described above, followed by a different
independent validator and a replacement final G2 fan-in. Passing that
correction would permit G2 to be reconsidered; it would not activate G3.

## Final disposition

**RETURN G2 to the Gateway mapping correction loop.**

Preserve every accepted result from reports `80`, `94`, `96`, `113`, `114`,
and `118`. Do not update the plan to `G2 passed`, do not activate
`development_open`, and do not begin positive provenance/source or G3 work
until the strict-warning correction and a fresh final safety fan-in both pass.

# Gateway Posture Mapping Implementation Final Review

## Verdict

**RETURN — the mapping implementation is nonactivating and its focused/full
Gateway checks pass, but the mandatory rollback proof is not present and one
Conversation boundary check inspects owner-owned route-contract structure.**

This review does not pass the Gateway mapping slice, G2, or G3. It does not
authorize `development_open` behavior, positive workspace-write authority, a
provider/tool/MCP/skill/hook/grant, or a public contract change. The required
correction is bounded to one existing authorized production file and focused
tests; no new public carrier or product capability is needed.

## Review provenance

- Review date: `2026-08-05`
- Mode: fresh independent read-only product review; this report is the only
  file written by the reviewer.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Bound plan SHA-256:
  `b9c280ee3b19e78b9bc79f12e88f3323457dae89564a73821f27c4371b1c409c`
- Decision packet `90` SHA-256:
  `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986`
- Decision review `92` SHA-256:
  `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578`
- Approval record `93` SHA-256:
  `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6`
- Readiness audit `115` SHA-256:
  `776d3877019951ac83998492f824f56fb5038d7c7775bd36b3e8064cd64b74df`
- Readiness final review `116` SHA-256:
  `fb21bef49a79226ba51afb1dce2142a9dca462c212548ae5fb49b68245b9438d`

The hashes of packet `90` and review `92` still match approval record `93`.

## Reviewed implementation fingerprints

| Production file                                                                     | SHA-256                                                            |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `composition/gate-enforcement-configuration.ts`                                     | `f1da531a0418aac039f4b7b5bb0195910aeeb781eb506fed9685d5d64e8874ad` |
| `composition/gate-enforcement.providers.ts`                                         | `bcff3a004dc17d00f91194bd52d378ed36718999e890e24c294c74f579871b7a` |
| `application/ports/outbound/run/prompt-run-gate-evaluation-recorder.ts`             | `47993545a74ba5d429b8e4419cae6d7f7a60ce57e1bc8203f2bce16b65b57789` |
| `adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.ts` | `a54143e15ddcdf0ea06411dd161ab4e8ad47dd9c3a0c6679c4df2a7587998c8b` |
| `composition/conversation.providers.ts`                                             | `f29c936e56dcccef29685107195e1dee3908e30c8a3ab81330a2b90ced0164f0` |
| `composition/conversation-module.providers.ts`                                      | `4c42f2d7043eca42691f5a5722235b6dcca50874b5b1b19ea7027d6f3e38628e` |
| `composition/runtime-collaboration.providers.ts`                                    | `f2a924f39ac94d24ae28138c32cccfed1825567bf1b737f8d6d8dd34c6664441` |
| `runtime-manifest/runtime-manifest-preparation.ts`                                  | `c7ef4901dd96ef1c196029a8375075a99d0caf31d93087e8eda36c5a08f0e7de` |
| `runtime-text/runtime-text-execution-context.ts`                                    | `b84389a6cd021c302ba2f74119a959650e4bd2f94c02f1191e2062580bfb872b` |

The unchanged inbound Conversation port was also inspected at
`3f10c0eafaec32366ee340ff6dea85b6e56e27df8c6ffcf3d065c19c6d0134e8`.
Mapping symbols occur only in the authorized Gateway composition/application/
memory-adapter files. No mapping symbol or new gate field occurs in public
Socket.IO, CLI, trace, status, reply, runtime-inspection, persistence, package,
export, dependency, root-config, manifest, lockfile, or boundary-map source.

## Accepted implementation findings

### Startup configuration and request narrowing

- The adapter reads only the three authorized gate inputs through injected
  environment and clock collaborators and resolves one deeply frozen startup
  value.
- Omission and explicit `enforced` remain enforced. Unknown, `shadow`, `warn`,
  malformed/extra/missing campaign data, contradictory capabilities,
  production-open, expired-at-startup, invalid budget, external action, and
  public-contract widening fail with one value-free error.
- Open mode is restricted to local/test, and expiry is rechecked at every
  owner handoff.
- Module, capability, exact request/workspace activation scope, and normalized
  path-boundary checks narrow the campaign. `node:path.relative` is used; no
  naive string-prefix proof exists.
- A module/capability/root/scope miss or post-start expiry now returns an
  explicit `effectiveMode: 'enforced'` mapping with stable private reason
  codes. The real Agent Runtime scope-miss test confirms the owner receives
  `{ mode: 'enforced', environment: 'test' }`.

### Conversation and Runtime owner handoffs

- Deterministic and structured routing share the same injected per-call
  `ROUTE_INSTRUCTION_REQUEST` adapter.
- The per-call mapper is evaluated before each governed owner call. The
  Gateway returns the exact
  `routeGovernance.effectiveDecision.routeContract` object and retains all
  other current route output fields.
- `governance.wouldBlock` and rule-level `wouldBlock` are fail-closed in the
  nonactivating slice. Thus a future owner-reported strict-to-effective
  relaxation cannot silently become behavior in this slice.
- The Runtime wrapper gets root/surface facts from the existing
  `RUNTIME_EXECUTION_ENVIRONMENT`, passes them to the owner, returns the exact
  owner preparation object, and records only a projection.
- `ManifestPreparationResult` retains the exact owner `runtimeAccess` object.
  Final driver input uses the exact owner `effectiveToolPolicy` and `sandbox`
  objects, while pre-execution interruption uses the owner
  `effectiveBlockingGuardrail`. No Gateway fallback policy is selected.
- Local/test owner tests show evaluated and effective decisions equal, no
  synthetic approval, and no newly allowed workspace-write/provider-native
  tool posture. Existing A3/A4 admission remains the MCP/grant/final-edge
  enforcement owner.

### Private evidence and public boundary

- The recorder is process-private, fixed-capacity, in-memory, immutable, and
  has no public read or persistence port.
- It stores only projected mode/scope codes, opaque refs, rule IDs, decision
  codes, booleans, and timestamps. It does not retain owner route contracts,
  sandbox roots, activation reason/actor/approved roots/rollback ref, prompts,
  commands, provider material, tool results, or credentials.
- The focused recorder test proves bounded FIFO replacement, one logical
  request record joined with runtime evidence, immutability, and the current
  forbidden-value scan.
- Mapping production changes do not edit Socket.IO/CLI/trace/status/reply/
  inspection/persistence source. The Gateway full suite remains green.

## Returning findings

### HIGH — required restart rollback evidence is missing

Audit `115` and review `116` require a **separate mapped-process then
clean-restart pair**. For the same deterministic and structured scenarios it
must prove strict owner outputs after restart, byte-compatible public event
labels/payloads, and an empty fresh private recorder. The current rollback
test at `composition/gate-enforcement-configuration.test.ts:211-221` only
constructs two configuration values and compares `effectiveMode` and their
top-level key lists. It does not:

1. run a mapped Conversation or Agent Runtime owner handoff;
2. construct a fresh clean-env/explicit-enforced composition as restart
   evidence;
3. repeat deterministic and structured scenarios;
4. compare strict owner outputs or `wouldBlock` state;
5. compare any public event label/payload bytes; or
6. prove the new process-private recorder begins empty.

The sandbox's loopback `EPERM` prevents a real health/Socket listener here,
but it does not prevent a deterministic fresh-composition/process test of
owner outputs, public publisher projections, and recorder reset. Audit `115`
explicitly says loopback restrictions cannot be converted into PASS evidence.
Therefore the present test cannot close the rollback acceptance row.

**Minimal correction:** extend
`composition/gate-enforcement.providers.test.ts` or add one focused test under
the same authorized test family that creates (a) a matched local/test mapping
composition and (b) a new clean-env or explicit-enforced composition with a
new recorder, runs the same deterministic and structured routing plus Runtime
preparation inputs through both, and asserts:

- the restarted owner postures are enforced;
- evaluated/effective decisions remain strict and no `wouldBlock` transition
  exists;
- existing public publisher/event snapshots are byte-deep-equal and contain
  no gate/campaign/evaluation keys; and
- the replacement recorder has no retained mapped-process entry before the
  restarted scenario.

If an actual child-process fixture is used, it must consume only the three
approved environment keys and must not add a CLI flag or public field. No
loopback listener is required for this deterministic proof.

### MEDIUM — Gateway inspects structure inside the owner route contract

Audit `115` states that the Gateway may retain the exact effective route
contract but must not spread, patch, merge, **compare, or independently derive
fields inside that contract**. At
`composition/conversation-module.providers.ts:114-117`, the Gateway calls its
own recursive `sameValue` over the evaluated and effective owner route
contracts. The helper at `:169-194` traverses every contract key. This is not
an effective-route rewrite, and the returned object identity is correct, but
it duplicates structural interpretation at the consumer boundary and is
outside the approved pass-through rule.

The material fail-closed fix itself is correct: checking the owner envelope's
top-level `wouldBlock`, disposition/authority, and rule evaluated/effective
codes prevents the strict-only slice from accepting a reported relaxation.
The recursive contract comparison is not needed for that fix and should not
become a second Gateway policy owner.

**Minimal correction:** in
`composition/conversation-module.providers.ts`, remove only the
`sameValue(evaluatedDecision.routeContract, effectiveDecision.routeContract)`
condition and the now-unused local `sameValue` helper. Continue to return the
exact owner effective route-contract object and retain the top-level/rule
strict-parity fail-closed checks. Extend the focused provider test to assert
that strict `wouldBlock`/rule-difference input is rejected at the owner
envelope boundary without traversing or reconstructing route-contract fields.

No owner source, public adapter, ingress DTO, package export, manifest,
dependency, root configuration, or boundary map needs to change for either
correction.

## Validation evidence

| Check                                                                    | Result                                                                                                                                                                                 |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focused mapping/recorder tests                                           | PASS — 3 files, 29 tests                                                                                                                                                               |
| Chat Gateway full suite                                                  | PASS — 266 files, 746 tests                                                                                                                                                            |
| Chat Gateway typecheck                                                   | PASS                                                                                                                                                                                   |
| Chat Gateway build                                                       | PASS                                                                                                                                                                                   |
| Chat Gateway lint                                                        | PASS                                                                                                                                                                                   |
| Conversation full suite                                                  | PASS — 32 files, 187 tests                                                                                                                                                             |
| Conversation typecheck                                                   | PASS                                                                                                                                                                                   |
| Agent Runtime typecheck                                                  | PASS                                                                                                                                                                                   |
| Root typecheck                                                           | PASS                                                                                                                                                                                   |
| Root fitness with `PYTHONPYCACHEPREFIX=/tmp/orca-harness-plugin-pycache` | PASS                                                                                                                                                                                   |
| `git diff --check`                                                       | PASS                                                                                                                                                                                   |
| Agent Runtime full suite                                                 | ENVIRONMENT-LIMITED — 1001 pass, 13 loopback-dependent failures; every failure originates from sandbox `listen EPERM 127.0.0.1` in the previously identified network-proxy test family |
| Mapped-process/clean-restart rollback pair                               | MISSING — RETURN condition                                                                                                                                                             |

The initial root fitness invocation was also environment-limited because
system Python attempted to write bytecode under the sandbox-denied user cache.
Redirecting only the Python bytecode cache to `/tmp` produced a complete PASS;
no product or governance source changed.

## Final disposition

**RETURN the Gateway posture-mapping implementation for the two bounded
corrections above.**

All accepted startup, scope-miss, expiry, owner-result identity, final driver,
private-recorder, nonactivation, strict-unavailable write, and public-boundary
properties remain valid. Do not broaden the correction into G2 fan-in, G3
activation, positive authority, capability work, a new environment input, or
public evidence. After the exact production-boundary deletion and deterministic
rollback proof, a fresh independent validator should re-run the focused
mapping tests, Gateway full/typecheck/build/lint, root typecheck/fitness,
`git diff --check`, and re-evaluate only these two RETURN findings.

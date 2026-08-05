# A4 Authority And Surface-Edge Contract Final Review

## Verdict

**PASS**

Packet `83` is necessary, bounded, owner-correct, and complete enough to return
to the decision record without another design choice. It closes the authority,
carrier, ordering, and final-edge gaps identified by reports `81` and `82`
while preserving A1-A3, keeping every independent pre-preparation legacy model
path unavailable, and authorizing no capability activation.

The user's standing conditional `yes` for a goal-consistent, structurally
sound, and extensible design can honestly resolve this decision without a
fresh interactive round-trip, provided the decision record binds the exact
packet hash reviewed here. Any packet change or implementation need outside
the exact path, public surface, owner, dependency, edge, rollback, exclusion,
or stop-condition set returns to a new decision.

## Review identity and provenance

This is a fresh read-only decision review performed under dispatched task
`task_4e5068c46482` / dispatch `ctx_098f815ec2c5`. The reviewer did not author
packet `83`, report `81`, or report `82`; this report does not edit or approve
product code, tests, packages, exports, governance, the active plan, or packet
`83`.

The review bound these exact materials:

| Material | SHA-256 |
| --- | --- |
| `83-a4-authority-and-surface-edge-contract-decision-request.md` | `10b67294555d1fd00042c2fbcae9998266854fcc81af482f855ced10e7a75e2e` |
| `81-a4-owner-readiness-audit.md` | `5702b5ba4573fa35f86e1bd8d8306c322bca1016a29c54f6f02b7253cc40b24a` |
| `82-a4-final-edge-inventory.md` | `dcf7c4107ca173046f2b558bfa037f14e92506919c88c3d9d6961bce265a2487` |
| `90-public-contract-decision-request.md` | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` |
| `92-public-contract-decision-final-review.md` | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578` |
| `93-public-contract-decision-record.md` | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6` |
| Active implementation plan | `7a0302038774cb9c6376c14d1d85666548475ceef1db5bc05a0c2e7c03b9929f` |
| `docs/architecture/module-operating-model.md` | `21e6233dc7b667bed4a13e2f025f7ca177427e4659660e165b83158fb36f16f2` |
| `config/project-structure/module-boundary-map.mjs` | `8edc4e9f28c0110efcd7590bf85816ee6e460d2ed2bc280b2d65ef7bf519e2` |
| Agent Runtime `package.json` | `ce0073e6e172c072ceb83d529feccbb7cf1ab43f52a12d490aa1deb2bce54d71` |
| Agent Runtime composition barrel | `3a482f0d8c2922c164200e941db83d1e447ccf3964558a387dab611c6e6a1226` |
| Agent Runtime runtime-orchestration entry | `b59bfc170b772547a8dd0fc0132fb9e5f379af90b3654df12fcaa77ec1951ba0` |

The packet's self-declared `packet_date` is `2026-07-28`, while this review's
authoritative current date is `2026-07-27`. That one-day future-dated metadata
is a provenance anomaly, not a design or scope ambiguity: the exact bytes are
unambiguously bound by SHA-256, and no conclusion in this review depends on
the date field. The decision record should bind the hash rather than infer
identity from the date.

## Independent findings

### Necessary and minimal

The correction is necessary. Current source has no
`RuntimeExecutionCompatibilitySnapshot`, `configurationRevision`,
`approvalSettlementRevision`, or compatibility-authority implementation.
Current `ConfigurationSnapshot` contains configuration identity and material
but no authoritative revision; current `ApprovalSnapshot` has only a mutable
`granted` boolean and no settlement identity, revocation, or expiry. The
current Gateway also constructs `runtimeModelAdapters()` independently for
`MODEL_CLIENT_FACTORY` and `AGENT_RUNTIME_DRIVER_FACTORY`, while preparation
is constructed separately. Reports `81` and `82` therefore identified real,
current gaps rather than hypothetical extension work.

The selected correction is minimal relative to those gaps:

- four new Agent Runtime files isolate the domain authority model, application
  port, in-memory adapter, and preflight;
- the existing preparation composition becomes the sole scope root and builds
  its model adapters against the same private authority;
- Gateway reuses its existing preparation-composition token and carries only
  the exact prepared snapshot, never the authority mutation surface;
- the standalone `runtimeModelAdapters()` function remains available but is
  intentionally unable to accept a prepared snapshot from another scope;
- no persistence service, singleton, ambient context, new package subpath,
  dependency, manifest, boundary-map edit, or Gateway authority is introduced;
  and
- the independent pre-preparation legacy family is denied rather than widened
  with a synthetic snapshot.

This is the unique bounded option within the stated constraints. Gateway
ownership is owner-wrong; a module global, `AsyncLocalStorage`, or copied
carrier breaks scope and identity; persistence is broader than the approved
restart semantics; adding compatibility to chat input widens a protected
public contract; and allowing the independent legacy family requires a new
preparation lifecycle. Denying every surface would avoid authority design but
would not preserve the already reachable zero-grant model surfaces that A4 is
supposed to constrain rather than newly activate.

### Owner and composition scope

Ownership matches the operating model. Agent Runtime already owns execution
configuration, approval meaning, model-driver selection, host invocation, and
runtime policy. Its application layer therefore correctly owns the
`RuntimeExecutionCompatibilityAuthority` port, its domain owns the revision
and settlement language, and its adapter layer owns the in-memory mechanism.
Chat Gateway remains a composition/pass-through consumer.

The scope is explicitly an instance created once by
`runtimeExecutionPreparationUseCases()`, not a process singleton. The same
composition result contains `prepareRuntimeExecution` and
`runtimeModelAdapters`; both close over one private authority. Exact snapshot
object identity is registered in an instance-private `WeakMap`, and restart or
composition disposal drops registrations and counters. The packet expressly
forbids globals, ambient carriers, consumer registries, Gateway-issued
lookalikes, copies, and reserialization. Those constraints make concurrency
and cross-scope failure behavior explicit and testable.

### Authoritative revision, settlement, revoke, and expiry freshness

The configuration sequence is authoritative and monotonic: the scope owner
allocates positive safe integers, publishes only canonical decimal strings,
never derives authority from content or time, never reuses a value within the
scope, and invalidates the preceding configuration revision on replacement.
Equal content still advances the revision. Cross-restart continuity is
explicitly excluded and safely enforced by object registration, not by hoping
that counters differ after restart.

The independent settlement sequence is also authoritative and monotonic.
Every approval-required grant begins `open`; `granted` is the only allowing
state; `revoked` and `expired` are terminal for that settlement; forbidden or
repeated transitions are rejected; and every set, grant, revoke, expiry
materialization, or configuration replacement advances the settlement
revision. The authority checks its injected clock and materializes a due
expiry before issuance and before every final-edge comparison. A legacy
`ApprovalSnapshot.granted: true`, detached object, Gateway boolean, or caller
assertion cannot create authority. Because the slice exposes no production
grant/revoke operation, approval-required grants remain unavailable.

The final check observes exact registered identity, both current revisions,
same-scope identity, exact edge identity, strict allow/equality, grant
existence and kind where relevant, current granted settlement, and current
revoke/expiry state in one authority observation. This is sufficient to make
configuration replacement, revocation, and expiry immediately effective.

### Zero-grant surface edges

The discriminated `surface` versus `grant` edge union resolves a genuine
modeling defect. Driver creation, driver execution, provider support, SDK Agent
construction, model-host invocation, mechanism probing, and workflow-client
construction are execution surfaces; they are not evidence that a tool, MCP,
skill, or hook grant exists. A zero-grant configuration therefore correctly
uses `coveredGrantRefs: []` while still carrying exact surface-edge records.
No synthetic grant, copied grant, or permissive wildcard is needed.

Grant-backed edges remain exact by `grantRef`, `grantKind`, `edgeKind`, and
opaque owner-defined `subjectRef`, and they additionally require a current
granted settlement. The surface/grant split preserves strict subject coverage
without conflating ordinary model execution with capabilities that remain
denied.

## Report-82 gap closure

| Report-82 gap | Packet-83 closure | Review result |
| --- | --- | --- |
| R1: no authoritative configuration or settlement revision, revoke, or expiry source | Agent Runtime composition-scoped owner sequences, private transition state, injected clock, terminal revoke/expiry, and exact current checks | Closed |
| R2: production-reachable legacy `MODEL_CLIENT_FACTORY` family had no A4 carrier | Independent Gateway legacy callers omit the carrier and become strict-unavailable before test fake, resolver, probe, constructor, process, SDK, parser, or interaction; nested local client receives the same scope through the accepted driver builder | Closed |
| R3: A1 ordering could not prove A4 freshness immediately before host stages | Exact order is A4 local-tool precheck, existing A1 admission, A4 current post-admission check, then one single-use host stage; process, proxy, browser, redirect, and network stages are separately covered | Closed |
| R4: support constructors and model/process/browser/network edges were incomplete | Distinct surface edges cover mechanism probe, provider support construction, SDK Agent construction, model host, stream, run, and workflow-client construction; distinct grant edges cover local process/proxy/browser/network plus all MCP lifecycle stages, hooks, skills, and provider tools | Closed |
| Local-client carrier missing without changing `WorkflowAIChatInput` | The selected local driver builder captures the exact snapshot and shared authority in the nested client factory; public chat input remains unchanged | Closed |
| Negative cases could reach resolver/selector/test fake or first iterator work | Base and requested checks precede resolver/selector; selected check precedes builder; stream checks on first advancement and run checks before collection/delegation | Closed |

The taxonomy is exhaustive for the report-82 inventory: outer create
base/requested/selected; driver stream/run; workflow-client create; provider
mechanism and support; SDK Agent and model host; provider tools; MCP registry,
server/client/transport/connect/tool stages; skills; assistant and runtime
policy hooks; and local-tool invoke/proxy/process/browser/network stages. The
stop conditions require a new decision if any additional constructor,
callback, process, browser, network, transport, connect, tool, hook, or
irreversible edge is discovered.

## A1-A3 ordering and zero-invocation proof obligations

The proposal preserves rather than redefines the earlier floors:

- A1 admission files and policy semantics stay protected. Existing immutable
  admitted command and network values are reused. Every host stage gets an A4
  check before A1 work, A1 admission, a second freshness check immediately
  after admission, and a single use before the next stage. A revision change
  during admission therefore blocks before host invocation.
- A2 secret-bearing input, event, and result admission remains in place.
  Before-hook, model-host, after-hook, and after-result edges stay distinct;
  the A4 addition may not reorder or weaken result admission.
- A3 exact provider mechanism/version attestation and empty provider-native
  tool/MCP registration remain first-order. A4 cannot turn an empty A3
  registry into a callable capability.

The required negative matrix is appropriately stronger than type acceptance:
missing, malformed, copied, reserialized, mutated, cross-scope, stale,
blocked, open, revoked, expired, wrong-edge, wrong-grant, and wrong-subject
inputs must invoke zero resolver, selector, test fake, projector, delegate,
probe, SDK/provider constructor, process, listener, browser, navigation,
network, hook, registry, connect, tool, or model host. Stream validation on
first advancement and separate `run` plus nested stream validation close the
usual lazy-iterator and wrapper bypasses.

## Exact file authority and layering

The four proposed new paths are correctly placed:

- domain authority language under `domain/execution-configuration/`;
- outbound authority contract under `application/ports/outbound/`;
- in-memory implementation under `adapters/outbound/runtime-execution/`; and
- orchestration preflight under `application/`.

The ten existing Agent Runtime owner/preparation/composition/public-entry files
are the minimum surfaces needed to materialize, project, carry, and export the
approved types. The eighteen listed driver, legacy model, local-host,
framework, hook, and MCP paths match the current edge inventory. The protected
A1 policy/admission files remain outside the edit set, with an explicit stop if
their semantics would need to change.

The seven Gateway production files are limited to same-composition reuse,
presence blocking, and snapshot pass-through. The four current independent
legacy callers are classified but explicitly protected from semantic edits;
they continue omitting the carrier and follow their existing unavailable/null
paths. Agent Runtime and Gateway writers are serialized, with an independent
Agent Runtime validation required before Gateway work begins.

Current-path inspection found all listed existing production and test anchors.
Only the four intentionally new authority/preflight files and the one new
focused compatibility-admission test are absent, as expected before approval.
No production file outside the enumerated families is needed by the selected
design.

## Public compatibility

The current Agent Runtime package already exports only `.`, `./inbound`,
`./read-model`, `./runtime-orchestration`, and `./composition`; the boundary
map already permits the existing `RuntimeExecutionPreparationUseCases`,
`RuntimeModelAdapters`, `runtimeExecutionPreparationUseCases`, and
`runtimeModelAdapters` composition names. Packet `83` adds no export-map key,
named composition export, package name, dependency, manifest, lockfile, root
configuration, governance rule, or boundary-map entry.

The public TypeScript change is explicit and bounded: the preparation result
gains a required deeply frozen compatibility snapshot, runtime orchestration
exports the named A4 types, and the existing composition interface gains the
`runtimeModelAdapters` member. Existing repository consumers obtain that
interface from `runtimeExecutionPreparationUseCases()`; inspection found no
independent object-literal implementation that would need a new authority
choice. External structural mock implementers could need to add the new
member, which is a normal source-level risk of the approved additive
composition contract, not an unacknowledged transport or runtime break.

`WorkflowAIChatInput`, `WorkflowAIClientInput`, socket payloads, CLI output,
status, trace, reply, and event shapes remain unchanged. The optional Gateway
carriers are confined to the driver request/execution path and the explicitly
strict-unavailable legacy server request. Existing omission behavior is
defined, tested, and fail-closed.

## Tests, rollback, and exclusions

The authorized tests cover the owner model, preparation material, public
projection, driver factory, driver lifecycle, workflow clients, host
admission, provider/framework/MCP edges, hooks, and Gateway pass-through and
legacy denial. The one new Agent Runtime test is justified because the
identity, monotonic revision, transition, hostile-object, scope, and
zero-invocation matrix is a distinct contract rather than an incidental
adapter case. All fixtures are prohibited from using real providers,
credentials, processes, browsers, network hosts, nonempty provider-tool/MCP
registrations, positive workspace provenance, or `development_open`.

Rollback is coherent with the in-memory authority: disable every affected
surface and grant-backed edge at composition, dispose the scope/restart, prove
old objects unregistered, keep independent legacy paths unavailable, and
prove all provider/host edges fail before invocation. No durable cleanup is
needed because no durable state is authorized. Reverting checks while leaving
hosts callable is explicitly forbidden.

The exclusions are complete and material. This packet does not authorize a
provider, tool, MCP, skill, hook, grant, approval mutation endpoint,
credential, workspace write, external action, distributed A2A behavior,
`development_open`, relaxation allowlist, persistence, singleton, ambient
carrier, public transport change, dependency/configuration change, or legacy
positive-path restoration. G2 and G3 remain unchanged and deferred.

## Capability disposition

No capability is activated by this decision. Surface-edge approval preserves
already reachable zero-grant model surfaces under a new fail-closed A4 check;
it does not create a provider/tool/MCP/skill/hook grant. Every
approval-required grant starts open, no production settlement mutation is
wired, A3 registrations remain empty, and independent legacy model-client
paths become stricter. A positive capability, nonempty registration, public
approval flow, or restoration of an independent legacy caller is a stop and a
new decision.

## Residual risk

- The authority is intentionally process-local. Restart-surviving authority
  would require a separately approved durable adapter and lifecycle.
- The exported composition interface gains a required member. In-repository
  consumers are factory-derived, but unknown external TypeScript object-literal
  mocks may require a source update.
- Edge completeness remains a repository-evolution obligation. The explicit
  source-presence guards and stop-on-new-edge rule are therefore essential,
  not optional test polish.
- The packet's future-dated metadata should not be copied as decision identity;
  the exact SHA-256 must be used.

None of these residuals requires a new choice for the bounded in-memory A4
slice. They are either explicitly selected lifecycle limits or implementation
validation obligations.

## Decision disposition

The independent result is unconditional **PASS** for packet SHA-256
`10b67294555d1fd00042c2fbcae9998266854fcc81af482f855ced10e7a75e2e`.
The standing conditional `yes` may now be recorded against that exact hash
without a fresh interactive choice. The record must continue to say that the
decision authorizes only the serialized A4 implementation and independent
validation; it does not authorize capability activation, Gateway authority,
legacy positive-path restoration, or G2 fan-in.

## Review commands

Read-only review commands included:

```text
sed -n ... 81-a4-owner-readiness-audit.md
sed -n ... 82-a4-final-edge-inventory.md
sed -n ... 83-a4-authority-and-surface-edge-contract-decision-request.md
sed -n ... 90-public-contract-decision-request.md
sed -n ... 92-public-contract-decision-final-review.md
sed -n ... 93-public-contract-decision-record.md
sed -n ... docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md
sed -n ... docs/architecture/module-operating-model.md
rg --files ...
rg -n ...
shasum -a 256 ...
git status --short
git diff --name-only
git diff --cached --name-only
```

Artifact-only validation is completed after formatting with:

```text
npx prettier --write tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/84-a4-authority-and-surface-edge-contract-final-review.md
npx prettier --check tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/84-a4-authority-and-surface-edge-contract-final-review.md
git diff --no-index --check /dev/null tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/84-a4-authority-and-surface-edge-contract-final-review.md
shasum -a 256 tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/84-a4-authority-and-surface-edge-contract-final-review.md
```

# G2 Public Owner-Contract Decision Final Review

## review_status

`PASS`

Corrected decision packet 90 is now standalone and exact enough for a user
`yes` or `no` decision without hidden implementation scope. All report-91
high and medium findings are closed, while every report-91 accepted safety,
ownership, compatibility, exclusion, validation, rollback, and rejection
property remains intact.

This review does not record or imply approval. It authorizes no implementation
or capability, does not pass G2, and does not activate
`development_open`.

## execution_provenance

- Review date: `2026-07-27`
- Task / dispatch: `task_3996607fcae6` / `ctx_070f31d274d4`
- Reviewer terminal:
  `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- Coordinator:
  `term_6fc0f0da-fd44-479b-9d2c-050360d04b6f`
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Review mode: independent, read-only except for this report
- Corrected packet reviewed without modification:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/90-public-contract-decision-request.md`
- Prior review:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/91-public-contract-decision-review.md`
- Current source rechecked:
  - Agent Runtime preparation input/result and public driver types
  - Agent Runtime model-driver creation input, factory, and composition adapter
  - Gateway runtime-model port, server adapter, composition binding,
    preparation result, execution context, driver creation, and direct stream
    invocation
  - current SDK Agent, MCP registry/constructor/connect, local-tool, and
    policy-hook anchors cited by the corrected taxonomy
- No product, test, plan, decision packet, prior report, public contract,
  manifest, export map, boundary map, root configuration, dependency, or
  lockfile was edited.

## report_91_corrections

### H1 — exact A4 public surface

`CLOSED`

Packet 90 now defines every referenced proposed public type, including
`RuntimeSyntheticDevelopmentApprovalSnapshot` and
`RuntimeExecutionCompatibilitySnapshot`.

The exact additive fields and cardinality are named:

- `RuntimeExecutionPreparation.runtimeAccess` is required;
- `RuntimeExecutionPreparation.executionCompatibility` is required;
- `CreateAgentRuntimeDriverInput.executionCompatibility` is migration-optional;
- `ServerAgentRuntimeDriverRequest.executionCompatibility` is
  migration-optional; and
- `AgentRuntimeDriverExecutionInput.executionCompatibility` is
  migration-optional.

The two required preparation outputs are always owner-produced. Optional
carrier omission is source compatibility only and becomes the fixed
`runtime_execution_compatibility_missing` block before model resolution,
provider probe, outer driver or SDK Agent construction, delegate
stream/run, local host, hook, transport, connect, or tool invocation.
Omission never accepts a grant-backed edge.

The carrier representation is exact: Gateway and Agent Runtime carry the same
deeply immutable public `RuntimeExecutionCompatibilitySnapshot` instance.
Gateway copies neither fields nor meaning. A final-edge private check result is
ephemeral, is not a carrier, and cannot replace the public snapshot.
Object-identity, configuration, settlement, edge, expiry, and revocation
freshness checks remain Agent Runtime-owned.

The optional synthetic-development snapshot is fully defined and constrained
to audit evidence. It is omitted for enforced posture and throughout the first
empty-relaxation slice; unauthorized presence is malformed and blocks. It is
never approval, grant settlement, workspace-write authority, or host
authorization.

### H2 — current pre-create and pre-stream carrier path

`CLOSED`

The corrected authorized path list matches the current call order:

```text
PrepareRuntimeExecution
  -> ManifestPreparationResult retains executionCompatibility
  -> RuntimeTextExecutionContext.driverRequest() carries it pre-create
  -> AgentRuntimeDriverFactoryPort / server-ai-clients pass it unchanged
  -> RuntimeModelAdapters.createAgentRuntimeDriver
  -> Agent Runtime factory checks it before resolution/probe/build
  -> RuntimeTextExecutionContext.driverExecutionInput() carries it again
  -> runtime-text-response-generation calls driver.stream(...)
  -> driver checks it before delegate iteration
```

Current source confirms driver creation occurs at
`runtime-text-response-generation.ts:42` and direct stream invocation at
`:55`, with both request shapes assembled at
`runtime-text-execution-context.ts:90-124`.

Packet 90 now names the required carrier files:

- Agent Runtime
  `composition/runtime-model-adapters.ts`,
  `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`, the
  three current runtime drivers, and the relevant final-host files; and
- Gateway
  `runtime-model-client.ts`, `server-ai-clients.ts`,
  `runtime-adapter.providers.ts`, `runtime-text-execution-context.ts`,
  `runtime-text-response-generation.ts`, and the upstream
  `runtime-manifest-preparation.ts` result.

Each Gateway carrier file is pass-through-only. It may check presence for
fail-closed settlement but cannot manufacture a snapshot, evaluate grants,
compare grant refs, alter reason codes, reinterpret owner evidence, or select a
fallback. Any additional required path returns to an explicit decision gate.

### M1 — exhaustive A4 edge taxonomy

`CLOSED`

The corrected union and normative table assign independent stable edge kinds
to:

- outer driver creation;
- public driver stream and run;
- SDK Agent construction distinct from outer driver construction;
- provider-native tool invocation;
- MCP registry lookup, server construction, client construction, transport
  construction, connect, and tool invocation;
- local tool invocation after A1 admission;
- executable skill dispatch;
- assistant-hook dispatch; and
- runtime-policy-hook dispatch, including before-tool and after-result.

`grantRef`, `grantKind`, `edgeKind`, and `subjectRef` form one edge identity.
Sharing a grant or subject cannot collapse checks. Each listed stage requires
its own covered-edge record and immediate freshness check, and every rejected
case requires zero host calls.

The mapping matches current anchors: outer driver construction precedes
resolution/probe/build; OpenAI/Strands and legacy SDK Agent construction is
separate; OpenAI/Strands MCP registries have distinct lookup,
server/client/transport/connect stages; local curl/browser calls have a
pre-host boundary; and runtime policy hooks have distinct dispatch boundaries.
Provider-native and MCP tool callbacks remain unreachable under the accepted A3
empty allowlists. Read-only skill material loading and absent executable
assistant-hook dispatch are explicitly not inferred as authorized execution.

Any new provider callback, constructor, registry, transport, connection,
process, browser, network, tool, skill, hook, or irreversible edge is a stop
condition. It cannot be folded into an adjacent edge kind.

## report_91_accepted_properties_reconfirmed

| Property                                                                                | Result |
| --------------------------------------------------------------------------------------- | ------ |
| Packet awaits an explicit decision and records none                                     | PASS   |
| Silence, campaign state, support evidence, or merge cannot approve                      | PASS   |
| A `yes` approves only later bounded contract work                                       | PASS   |
| No implementation or G2/G3 activation follows from the packet itself                    | PASS   |
| Existing Conversation composition path/name is reused                                   | PASS   |
| Existing Agent Runtime inbound/runtime-orchestration/composition paths are reused       | PASS   |
| No new package export path or named composition export                                  | PASS   |
| Omitted Conversation posture is enforced                                                | PASS   |
| Omitted runtime-access input produces an owner-built enforced result                    | PASS   |
| First Agent Runtime relaxation allowlist is exactly empty                               | PASS   |
| Conversation strict operation remains unchanged                                         | PASS   |
| Runtime access retains original/effective owner evidence                                | PASS   |
| Workspace write requires authorization plus verified normalized root                    | PASS   |
| Path presence and `fs.access` alone are rejected as authority                           | PASS   |
| Deterministic and structured routing share one immutable write result                   | PASS   |
| Gateway performs validation/narrowing/pass-through/private recording only               | PASS   |
| Gateway cannot recompute route, runtime, grant, or approval meaning                     | PASS   |
| A4 is strict-only and creates no approval                                               | PASS   |
| Missing/malformed/stale/mismatched/revoked/expired material blocks                      | PASS   |
| A1/A2/A3 hard floors and A3 empty provider/MCP allowlists remain                        | PASS   |
| One-writer, serialized A4, independent-validator DAG remains                            | PASS   |
| Focused/full owner, Gateway, fitness, scope, non-leak, and zero-call validation remains | PASS   |
| Rollback preserves A4 checks and disables the capability/surface                        | PASS   |
| Public socket, CLI payload, trace/status/reply shapes remain unchanged                  | PASS   |
| No root config, manifest, dependency, lockfile, or boundary-map change                  | PASS   |
| No provider, tool, MCP, grant, credential, external, or A2A activation                  | PASS   |
| Track B and P1-P4 remain unselected                                                     | PASS   |
| Explicit `no` consequence retains denial/defer and requires a new proposal              | PASS   |

## findings_by_severity

### critical

None.

### high

None.

### medium

None.

### low

None.

### informational

- The concrete authority-grade workspace-write adapter remains intentionally
  unresolved. This is disclosed, bounded to a later implementation packet, and
  guarded by a stop condition if no existing authorized boundary exists.
- The decision remains a contract decision only. A later `yes`, if recorded by
  the authorized user, still requires separately dispatched implementation,
  independent validation, final safety/contract fan-in, and a distinct G3
  activation decision before any behavior is relaxed.

## final_decision

**PASS corrected packet 90 as sufficient for a user `yes` or `no` public
owner-contract decision.**

This PASS closes report 91 only. It is not the user's decision, does not record
approval, does not authorize implementation, does not pass G2, and does not
activate any capability.

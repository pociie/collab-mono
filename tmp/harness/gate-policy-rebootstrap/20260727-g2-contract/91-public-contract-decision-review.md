# G2 Public Owner-Contract Decision Review

## review_status

`RETURN`

The decision request is not yet sufficient for an informed, self-contained
user `yes` or `no`. Its safety posture, ownership model, strict omission
semantics, exclusions, rollback direction, and rejection consequence are
clear, but the exact A4 public handoff is incomplete and the authorized file
families do not cover the current Gateway-to-driver creation path that must
carry the authorization.

This review records no approval, authorizes no implementation, and activates no
capability. G2 remains deferred.

## execution_provenance

- Review date: `2026-07-27`
- Task / dispatch: `task_3b882c8e6fe4` / `ctx_6989fae2bd0e`
- Reviewer terminal:
  `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- Coordinator:
  `term_6fc0f0da-fd44-479b-9d2c-050360d04b6f`
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Review mode: independent, read-only except for this report
- Decision packet reviewed without modification:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/90-public-contract-decision-request.md`
- No product source, test, plan, prior report, package manifest, export map,
  boundary map, root configuration, dependency, lockfile, or public contract
  was edited.

## evidence_reviewed

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Contract findings:
  - `10-conversation-contract-finding.md`
  - `20-agent-runtime-contract-finding.md`
  - `30-gateway-contract-finding.md`
  - `80-g2-fan-in-report.md`
- Safety evidence:
  - `10-agent-runtime-hard-safety-finding.md`
  - `99-a3-readiness-containment-final-revalidation.md`
- Current Conversation package exports, `inbound.ts`, composition index, and
  `composition/instruction-routing.ts`
- Current Agent Runtime package exports, `inbound.ts`,
  `runtime-orchestration.ts`, composition index,
  `composition/runtime-execution-preparation.ts`,
  `composition/runtime-model-adapters.ts`, preparation input/result, driver
  input/factory, runtime preparation ordering, provider drivers, local-tool,
  policy-hook, and MCP anchors
- Current Chat Gateway Conversation/runtime composition providers, public-owner
  port aliases, runtime preparation projection, runtime model adapter port,
  server adapter, driver creation, execution-input construction, and direct
  stream invocation
- `config/project-structure/module-boundary-map.mjs`

## accepted_packet_properties

The following parts are decision-grade and require no correction:

- The packet says explicitly that it is awaiting a user decision and neither
  records nor implies approval.
- A `yes` is separated from implementation, G2 passage, G3 activation, a
  campaign start, and any capability activation.
- Conversation and Agent Runtime changes use existing `./composition`,
  `./inbound`, and `./runtime-orchestration` paths. No new package export path
  or named composition export is required.
- Omitted Conversation posture and omitted Agent Runtime runtime-access input
  converge on strict enforced behavior.
- The first Agent Runtime development-relaxation allowlist is exactly empty.
  Valid local/test posture therefore changes no tool, sandbox, hook, grant,
  provider, MCP, or host behavior.
- The Conversation seam preserves the current
  `routeInstructionRequest`; the governed operation is additive and owner
  computed.
- `WorkspaceWriteAccessEvidence` correctly requires authorization plus a
  verified normalized root. Path presence and `fs.access` alone are explicitly
  rejected, absence is false, deterministic and structured routing share one
  immutable result, and evidence refs are value-free.
- Gateway ownership is limited to validation, narrowing, pass-through,
  fail-closed settlement, and private recording. Route, runtime, grant, and
  approval meaning remain with their owners.
- Public socket, CLI payload, trace, status, inspection, reply, export-map,
  boundary-map, root-config, dependency, manifest, lockfile, Track B, P1-P4,
  external, provider, MCP, credential, and distributed-A2A changes are
  explicitly excluded.
- The one-writer/independent-validator DAG is safe in principle, and A4
  materialization and final-edge consumption are correctly serialized under
  one Agent Runtime owner.
- Validation includes owner packages, the adjacent Gateway, fitness,
  formatting/scope checks, strict parity, fail-closed cases, zero host calls,
  value-free evidence, unchanged public events, and rollback.
- Rollback does not remove A4 enforcement while an edge remains callable; it
  disables the capability or surface and restores strict owner outputs after
  immutable configuration removal or explicit enforced mode plus restart.
- A `no` has an explicit consequence: no additive surface or write-authority
  correction, all grant-backed capabilities and end-to-end
  `development_open` remain denied, G2 remains deferred, and a materially
  different proposal requires a new decision.
- Report 99 closes A3 hostile readiness containment without opening the empty
  provider-native or MCP allowlists. The packet preserves that result and the
  A1/A2/A3 hard floors.

## findings_by_severity

### critical

None.

### high

#### H1 — the exact A4 additive public surface is not declared

The packet defines `RuntimeExecutionCompatibilitySnapshot`, then says the
preparation result, `AgentRuntimeDriverExecutionInput`, and final-host inputs
carry it. It never declares:

- the property name and cardinality on `RuntimeExecutionPreparation`;
- the property name and cardinality on
  `AgentRuntimeDriverExecutionInput`;
- the property or argument by which the authorization reaches driver creation;
  or
- whether the preparation and driver fields carry the public snapshot itself
  or a distinct opaque authorization type.

This is a public-contract blocker, not an implementation detail. Current source
has no such fields:

- `application/ports/inbound/prepare-runtime-execution.ts` ends the preparation
  result at `traceProjection`;
- `application/ports/outbound/agent-runtime-driver.ts:79-98` defines the
  execution input without compatibility material; and
- the current model-driver creation input in
  `adapters/outbound/model-execution/agent-runtime-driver-factory.ts:42-48`
  contains provider/surface selection only.

The packet also references
`RuntimeSyntheticDevelopmentApprovalSnapshot` in the proposed public runtime
evaluation but never defines it. Finding 20 defined that type, but the decision
request promises approval of the shape “described exactly in this packet.”
Requiring a user to reconstruct an omitted public type from a prior review
packet is hidden contract scope.

Required bounded correction to decision packet 90:

1. declare the exact additive preparation-result field;
2. declare the exact additive driver-execution field;
3. declare the exact driver-creation authorization input and whether it is the
   same immutable value or an owner-issued opaque derivative;
4. define every referenced public type, including
   `RuntimeSyntheticDevelopmentApprovalSnapshot`, or remove that optional
   future-activation field from this strict-only approval; and
5. state required versus optional cardinality and the exact
   owner-produced-denial behavior for every omission during migration.

Until those signatures are explicit, a `yes` could be implemented with
different public shapes and different omission behavior while still claiming
conformance.

#### H2 — the authorized path families cannot carry A4 through the current driver-creation edge

The current callable Gateway path is:

```text
runtime preparation
  -> runtime-text-response-generation.ts:42 creates the driver
  -> runtime-text-execution-context.ts:104-124 creates execution input
  -> runtime-text-response-generation.ts:55 calls driver.stream(...)
```

Driver creation crosses these current anchors:

- Gateway
  `application/ports/outbound/runtime/runtime-model-client.ts`;
- Gateway `adapters/outbound/model/server-ai-clients.ts:155-170,197-228`;
- Gateway `composition/runtime-adapter.providers.ts:53-57`;
- Agent Runtime `composition/runtime-model-adapters.ts:14-42`; and
- Agent Runtime
  `adapters/outbound/model-execution/agent-runtime-driver-factory.ts:256-302`.

The packet authorizes broad existing Gateway composition-provider and
runtime-manifest/preparation files, but not the runtime-model port,
`server-ai-clients.ts`, `runtime-text-execution-context.ts`, or
`runtime-text-response-generation.ts`. The preparation result cannot enforce
the required pre-driver-build check by appearing only later in
`AgentRuntimeDriverExecutionInput`: the driver has already been created.

The packet's own rule says an outside-family requirement must return to an
explicit decision gate. Therefore a `yes` to the current packet would
immediately encounter a known stop condition.

Required bounded correction to decision packet 90:

- add the exact minimal current Gateway and Agent Runtime carrier files and
  their sole pass-through purpose to the authorized path list; or
- specify an ownership-correct design that binds owner authorization before
  driver construction without touching those files, and prove that design
  against the current call order.

The correction must not authorize Gateway evaluation, approval inference, or
fallback.

### medium

#### M1 — A4 edge prose is broader than its exact edge-kind union

The prose requires checks before registry lookup, server/client construction,
transport construction, SDK-agent construction, connect, and MCP tool
invocation. The exact `RuntimeGrantBackedEdgeRef.edgeKind` union provides only
`driver_create` and `mcp_construct` for several distinct construction stages.

That can be safe only if the packet gives a normative mapping proving that
multiple same-kind records with distinct opaque `subjectRef` values cover each
stage independently. It currently does not. In particular, OpenAI and Strands
SDK `Agent` construction occurs inside runtime execution, after the outer
driver object exists, so it cannot silently be treated as the already-completed
outer driver creation check.

Required bounded correction:

- either add distinct stable edge kinds for SDK-agent construction, MCP
  registry lookup, MCP client/server construction, and MCP transport
  construction; or
- define an exhaustive one-to-many mapping from each current final edge to the
  existing union and require independent covered-edge records and freshness
  checks for each subject.

Discovery of any additional edge must remain a stop condition.

### low

None.

### informational

- The concrete authority-grade workspace-write adapter is intentionally
  unresolved, but this is disclosed rather than hidden: the packet requires a
  separate implementation packet and stops if no existing authorized boundary
  exists.
- The packet's decision to leave Conversation's first possible relaxation
  inactive is narrower than finding 10 and the active plan's future candidate.
  That narrowing is safe and clearly stated.
- The boundary map already permits the current composition names and subpaths;
  no boundary-map change is justified by the proposed owner seams.

## decision_criteria_result

| Criterion                                           | Result                                                      |
| --------------------------------------------------- | ----------------------------------------------------------- |
| Does not imply approval                             | PASS                                                        |
| Does not activate capability                        | PASS                                                        |
| Conversation additive surface exact enough          | PASS                                                        |
| Agent Runtime posture/result surface self-contained | RETURN — undefined referenced type                          |
| A4 additive public surface exact                    | RETURN — carrier fields and creation input absent           |
| Authority-grade write evidence                      | PASS                                                        |
| A4 final-edge completeness                          | RETURN — carrier path missing; edge-kind mapping incomplete |
| Strict omission                                     | PASS                                                        |
| Empty first relaxation allowlist                    | PASS                                                        |
| No socket/export-path/Track B/P1-P4 scope           | PASS                                                        |
| Safe DAG and owner separation                       | PASS in design; RETURN for known file-scope mismatch        |
| Validation and rollback                             | PASS                                                        |
| Explicit reject consequence                         | PASS                                                        |
| Sufficient standalone yes/no packet                 | RETURN                                                      |

## required_minimal_packet_correction

Edit only decision packet 90 in a new authorized decision-packet correction:

1. make the A4 public TypeScript shape self-contained and name every additive
   field on preparation, driver creation, and driver invocation;
2. define or remove the undefined synthetic-approval snapshot;
3. reconcile the authorized file list with the current pre-create and
   pre-stream carrier path; and
4. make the A4 edge-kind-to-current-host mapping exhaustive.

No product edit, public implementation, socket change, export-path change,
capability activation, Track B/P1-P4 selection, or approval record is needed
to make those packet corrections.

## recommendation

**RETURN decision packet 90 for the bounded corrections above.**

Do not present the current packet as a final approval question because a `yes`
would not identify the exact A4 public signatures or authorize the known
carrier path needed to enforce them. After correction, an independent reviewer
should re-check only the revised signatures, path list, and final-edge mapping;
all accepted strict, ownership, exclusion, validation, rollback, and rejection
language can remain unchanged.

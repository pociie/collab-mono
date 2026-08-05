# EM1 Agent Runtime Owner Finding

## Verdict

`PASS` — Agent Runtime can own the four execution modes, effective runtime-profile
derivation, canonical workstreams, capability and transition policy, bounded execution
budgets, effective workflow-pattern semantics, and final-edge enforcement without depending
on Conversation or changing a public transport contract in the first implementation slice.

This PASS is binding only with the ownership and compatibility conditions in this packet.
It authorizes EM2 and the internal, non-activated EM3 contract slice after the EM1 fan-in
also passes. It does not authorize effective mode routing, public mode input, live workflow
observation, `development_open` scope changes, positive workspace authority, provider/tool
activation, worker execution, or workspace mutation.

## Run Identity And Reviewed Evidence

- `run_id`: `20260805-em1-owner-contract`
- `task_ref`: `/root/em1_runtime_review`
- `executor`: `Codex Agent Runtime owner reviewer`
- `reviewed_at`: `2026-08-05T21:37:06+09:00`
- `branch`: `judangs/orca-harness-plugin`
- `revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `baseline_commit`: `241771a docs(harness): record execution mode routing baseline`
- `product_files_written`: `none`
- `files_written`: `tmp/harness/execution-mode-routing/20260805-em1-owner-contract/30-runtime-owner-finding.md`

Reviewed packets and SHA-256 provenance:

| Evidence                                            | SHA-256                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `20260805-em0-baseline/00-shared-evidence.md`       | `056ef4a22c492ad8862c11ec89fd6b4a1d81e3fc5b39c84538c825433617c99e` |
| `20260805-em0-baseline/01-consumer-inventory.md`    | `f3d0d539580b62ae00822dd08349860456fd01dcdfd3bd910f734071853ca3be` |
| `20260805-em0-baseline/90-em0-validation-report.md` | `18efee984799a6f6bbcd9e66744b540ece586c1abbdb7b8c59bf24a255f41141` |
| active implementation plan                          | `931d74fcb5cd415f7ed1380b64b26faf5ba5b0fcf5631e5e4b065c18c7d292ea` |

The current HEAD is the requested baseline commit. `git diff --name-only 241771a --
apps/components/core-domain/agent-runtime` returned no product drift before this finding was
written. The EM0 packet records the pre-packet source revision `046c8a6`; commit `241771a`
adds baseline documentation and does not change the reviewed Agent Runtime product source.

## Owner Boundary Finding

The following interpretation resolves the one wording ambiguity in the active plan:

- Chat Gateway selects a requested mode using trusted input, continuation binding, harness
  defaults, and Conversation purpose. It translates that request into the Agent Runtime
  inbound contract.
- Agent Runtime owns the versioned mode-policy catalog, validates the requested mode,
  derives the effective profile and execution envelope, evaluates allowed transitions, and
  applies runtime capability and budget policy.
- “Gateway mode-to-runtime-profile anti-corruption mapping” means mapping Gateway evidence
  into a Runtime request and projecting the Runtime result. It must not mean that Gateway
  independently derives model tier, reasoning effort, topology, worker/retry/loop limits,
  or workspace requirements.
- Owner policy supplies effective gate decisions and an authority owner supplies verified
  workspace capability. Agent Runtime consumes those decisions, never issues authority,
  and rechecks hard safety at preparation and the final external edge.

If the EM1 fan-in leaves profile derivation dual-owned by Gateway and Agent Runtime, this
finding changes to `RETURN`.

## Contract Ownership Matrix

| Contract                    | Agent Runtime ownership                                                                                                                             | Required caller boundary                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `HarnessExecutionMode`      | Own the closed `communication`, `single_task`, `loop`, `deep_loop` vocabulary and validation.                                                       | Gateway may request/select a value but cannot define extra modes.                                   |
| effective mode profile      | Own versioned catalog lookup and derivation of model tier, reasoning effort, workflow shape, workspace requirement, and immutable limits.           | Gateway passes trusted evidence and consumes the result.                                            |
| canonical workstream        | Own `planning`, `design`, `implementation`, `frontend_implementation`, `backend_implementation`, and `review` semantics and mode composition rules. | Gateway may request evidence-backed workstreams only after mode selection.                          |
| capability request/decision | Own runtime capability vocabulary, fail-closed validation, allowed/degraded/denied sets, and effective execution envelope.                          | Capability requests grant no tool, host, network, filesystem, or workspace authority.               |
| transition                  | Own allowed transition graph, reason requirements, and mandatory re-evaluation of context, cancellation, capabilities, and budgets.                 | Gateway owns session binding and invokes the evaluator; it cannot mutate a bound mode directly.     |
| budget                      | Own maximum context, token, cost, worker, retry, loop, review-round, parallelism, and fan-in limits plus narrowing rules.                           | Caller and personal/team settings may only request or narrow values.                                |
| gate posture                | Keep the existing Runtime posture validation and hard-safety composition; do not treat posture as a mode.                                           | Owner policy/Gateway supplies the mapped posture and campaign evidence.                             |
| workspace capability        | Consume explicit `not_requested`, unavailable, untrusted, read-authorized, or write-authorized state and enforce its edge conditions.               | Agent Runtime must not mint authority or infer it from a path, route, mode, workstream, or posture. |
| workflow pattern            | Own the distinction between a recommendation, selected plan, materialized workflow, and actually running topology.                                  | Gateway and React project only owner-supplied state and edges.                                      |
| observation read model      | Own immutable mode, loop, phase, task, agent, dependency, fan-in, and follow-up runtime observations.                                               | Public transport projection waits for D5 and must be value-safe.                                    |

## Fit With Current Agent Runtime Domain

The four-mode contract fits the existing domain with additive migration rather than a new
cross-domain dependency:

1. `runtime-session/runtime-execution-plan.ts` already owns runtime route, assigned agent,
   model choice, workspace requirement, output contract, orchestration scope, readiness,
   and an immutable execution-plan projection. It is the compatibility bridge, not the new
   mode selector.
2. The file already declares a class named `RuntimeExecutionProfile`. The new mode-policy
   value must therefore use a non-colliding name such as `RuntimeModeProfile` or deliberately
   evolve the existing class with complete consumer migration. A second exported
   `RuntimeExecutionProfile` is rejected.
3. `model-execution/model-settings-resolver.ts` and
   `model-execution/agent-execution-selection.ts` already resolve concrete provider/model,
   reasoning, and execution surface. The mode profile may constrain these inputs but may
   not bypass provider availability, credential, host, or surface admission.
4. `runtime-context-budget.ts` supplies bounded context accounting, while dynamic workflow
   policy and A2A reviewer policies already carry spawn, parallelism, worker, review-round,
   revision, aggregation, and synthesis controls. EM3 should compose these as separately
   named immutable budgets rather than replacing them with one untyped number.
5. `runtime-route-session.ts` provides an opaque, zero-grant session and enumerates route
   and full-execution edges. Mode/session binding may attach to that lifecycle, but copying
   mode or session-visible values must remain capability-free.

No Conversation import is required. The boundary map already forbids
`@collab/feature-agent-runtime` from depending on `@collab/feature-conversation`, and the
reverse dependency is also forbidden.

## Legacy Alias Normalization

Current `dynamic-workflow-materialization.ts` maps agent `scope` labels directly to output
kinds. In particular, `front` and `frontend` widen to both `workspace_edit_plan` and
`design_feedback`; `backend`, `engineer`, and `implementation` map to
`workspace_edit_plan`; and `design`, `ui`, `ux`, and related labels map to
`design_feedback`. This behavior is adjacent to effective candidate materialization and is
not yet a safe canonical workstream normalizer.

The compatibility normalizer is accepted only under all of these conditions:

- It is a pure Agent Runtime boundary that returns a canonical workstream plus provenance;
  it cannot read or return mode, model, topology, gate posture, workspace state, authority,
  provider, tool, or agent selection.
- `develop`, `development`, and `developer` normalize only to `implementation`.
- `front` and `frontend` normalize only to `frontend_implementation`; they do not also
  infer `design`.
- `back` and `backend` normalize only to `backend_implementation`.
- `design` and `ui` normalize to `design` only when the input field is explicitly a legacy
  capability/workstream field. Prompt text and route/target fields are not normalization
  inputs.
- Generic `implementation` is never expanded to both frontend and backend. Refinement
  requires separate explicit capability evidence.
- Unknown or malformed aliases fail closed or remain unclassified; they do not fall back
  to a privileged output kind.
- The normalized label is advisory until capability policy admits it inside an already
  selected mode. It cannot independently cause agent dispatch or dynamic materialization.
- Compatibility evidence records source field, original alias category, canonical result,
  normalizer policy version, and deprecation status without recording prompt or path values.
- The owner and removal milestone are recorded. The legacy branch is removed after EM6
  consumer parity; it is not a permanent second vocabulary.

The current `outputKindsFor(scope)` behavior is therefore `compatibility-only` and must not
be reused as the EM3 normalizer unchanged.

## Dynamic Workflow Pattern And Read-Model Finding

The six Loop Architecture patterns in `dynamic-workflow-plan.ts` and `read-model.ts` are
consistent with the active plan and should remain the single Runtime-owned vocabulary:
`pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, and
`hierarchical_delegation`.

Current safeguards are valuable and must be preserved:

- phase architecture hints and requirement evidence are explicitly `report_only`;
- architecture selection declares `runtimeBehaviorBoundary: 'planning_output_only'`;
- Loop Architecture skill-package selection declares
  `permissionBoundary: 'planning_only_no_runtime_permission'`;
- A2A runtime boundary, scheduler, and driver preflight snapshots remain `report_only`,
  expose empty grant kinds, and report that execution has not started;
- pattern planning carries parallelism, aggregation, conflict, synthesis-owner, and
  anti-pattern guardrails.

The current `DynamicWorkflowPlanStatus` vocabulary includes `materialized`, `running`, and
`completed`, but status vocabulary alone is not proof of a live execution. A D5 observation
may expose an effective pattern only when it is correlated to a validated materialized plan,
an active run/session, owner-supplied task/agent states, and explicit dependency edges.
Otherwise it must remain `report_only`. React and Gateway must never infer running,
parallelism, fan-in, loop completion, or follow-up relations from timestamps or plan shape.

## Keep, Move, Compatibility-Only, Remove

| Current material                                                                         | Disposition                     | Binding rationale                                                                                                   |
| ---------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| runtime model/provider/surface resolution                                                | keep                            | Runtime-owned execution policy; mode profile narrows its inputs.                                                    |
| runtime tool, host, network, sandbox, secret, gate, and compatibility preflight          | keep                            | These are hard enforcement boundaries and remain independent of mode.                                               |
| opaque route session and full-edge taxonomy                                              | keep                            | Required for cancellation/closure and final-edge compatibility checks; zero grant remains invariant.                |
| context budget and dynamic spawn/parallelism controls                                    | keep and compose                | Reuse as typed budget components under the versioned mode policy.                                                   |
| six pattern vocabulary and phase requirement read models                                 | keep                            | Runtime is the correct owner; preserve immutable cloning and `report_only` provenance.                              |
| A2A reviewer boundary/scheduler/preflight proposals                                      | keep as report-only             | They provide future deep-loop controls but do not authorize workers today.                                          |
| existing route-derived `RuntimeExecutionProfile`                                         | compatibility-only              | Existing assembled route view; do not confuse it with the new mode-policy profile.                                  |
| `RuntimeExecutionPreparationInput.route`, `workAreaIds`, `boundFlowIds`, `primaryFlowId` | compatibility-only              | Required until Gateway consumers migrate; must not become mode/workstream authority.                                |
| route-derived `RuntimeWorkspaceRequirement`                                              | compatibility-only              | It currently treats route/path presence as requirement evidence; replace effective decisions with capability state. |
| `outputKindsFor(scope)` legacy alias mapping                                             | compatibility-only, then remove | Keep only for parity while canonical normalizer and consumers migrate.                                              |
| Conversation-owned topology/model/tool/runtime policy fields                             | move to Runtime                 | Runtime derives effective execution behavior through explicit inbound contracts.                                    |
| Gateway-owned effective profile derivation                                               | remove/reject                   | Gateway maps request evidence only; profile business policy has one owner.                                          |
| alias, route, target, work area, or prompt selecting mode/topology/authority             | remove                          | Violates the orthogonal mode/workstream/posture/authority contract.                                                 |

## Public Surface And Dependency Conditions

- EM3 uses existing explicit `./inbound` and `./read-model` package subpaths. No transport
  DTO, Socket event, CLI flag, React DTO, root facade, package export-map, or neutral shared
  contract package is required.
- The inbound surface should expose a use-case request/result rather than domain internals.
  The read-model surface should expose immutable serializable projections only.
- Runtime domain and application code must not import Conversation, Chat Gateway, React,
  NestJS, SDK adapters, filesystem implementations, process environment, or transport DTOs.
- Concrete provider, SDK, host, sandbox, storage, and clock implementations remain behind
  outbound ports/composition. Mode policy itself stays pure TypeScript.
- Public workflow snapshot/delta transport waits for D5. Public explicit mode input waits
  for D4. An internal Runtime read model does not implicitly approve either gate.
- Existing root package exports stay narrow. If implementation proves a new package subpath
  is necessary, stop and obtain the structural/public-surface decision instead of adding a
  convenience export.

## Hard Safety And Final-Edge Enforcement

The existing Runtime posture policy defaults omitted posture to strict `enforced`, rejects
unknown/malformed posture material, denies production `development_open`, and validates
campaign activation and expiry. Runtime access preparation preserves tool, sandbox, and
hook guardrails as hard safety, and route/full-execution compatibility is asserted through
an opaque session at enumerated later edges.

All four modes and both postures must preserve these invariants:

- mode/profile/workstream/capability values are zero-grant policy material;
- hard-safety evaluated `block` remains effective `block` under `development_open`;
- provider, SDK, CLI, MCP, native tool, network, sandbox, secret, and filesystem admissions
  execute after mode derivation and immediately before their external edge where applicable;
- cancellation, expiry, consumed authority, route-session closure, and target mismatch are
  rechecked at transition and final mutation/external edges;
- an `allow_degraded` outcome stops before every denied capability and cannot be reported as
  full completion;
- no mode reconstructs or refreshes positive authority from a path, prior decision, alias,
  session identity, or development campaign.

Current Runtime `development_open` requires a concrete approved workspace root during
access preflight. Workspace-less posture semantics are therefore not implemented and are
not authorized by this finding. D2 must introduce a separately typed request/session scope
for development gates without weakening the existing workspace-root checks for any
workspace capability.

## Accepted Findings

1. The four-mode vocabulary and the mode/workstream/posture separation are accepted.
2. Runtime ownership of versioned profile derivation, transitions, topology, and bounded
   budgets is accepted.
3. Gateway selection plus Runtime validation/derivation is accepted as the dependency-safe
   anti-corruption flow.
4. Canonical workstreams are accepted only inside a selected mode and after capability
   evaluation.
5. Existing pattern/read-model assets are accepted as reusable Runtime-owned planning
   evidence with their report-only boundaries preserved.
6. Existing hard-safety and opaque-session/full-edge enforcement remain mandatory for every
   mode.
7. EM3 may add internal domain/application contracts and focused unit tests without
   activating Gateway routing or changing public transport.

## Rejected Findings

1. Gateway independently deriving the effective runtime profile or duplicating the Runtime
   policy catalog.
2. Reusing the existing route-derived `RuntimeExecutionProfile` name for a second mode
   concept without an explicit migration.
3. Reusing `outputKindsFor(scope)` unchanged as canonical workstream normalization.
4. Any alias, route, target, work area, prompt token, `development_open` posture, or
   workspace path acting as routing or authority evidence.
5. Treating report-only phase hints, architecture selection, A2A scheduler slots, or status
   labels as active worker execution.
6. Allowing personal/team settings or explicit reasoning hints to widen mode budgets,
   provider/tool access, hard safety, or authority.
7. Public Socket/CLI/request/React changes as part of EM3.

## Unresolved Items And Later Gates

These are deliberately unresolved but do not block D0 because the cited later gate must
settle them before activation:

| Item                                                                                   | Required resolution gate                                  |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| final non-colliding name and policy version for the new mode profile                   | EM3 implementation review                                 |
| exact numeric token/cost/worker/retry/loop/parallelism limits                          | EM3 tests and policy catalog review                       |
| transition reason codes and session-binding persistence shape                          | EM3/EM4 compatibility review                              |
| legacy alias owner metadata and removal release/date                                   | EM3 definition, removal by EM6                            |
| replacement of route/path-derived workspace requirement with explicit capability state | D1/D2 shadow and activation evidence                      |
| workspace-less `development_open` request/session scope                                | D2 policy/security decision                               |
| effective loop/task/agent observation and ordered delta schema                         | D5 public read-model decision                             |
| actual deep-loop worker lifecycle and final-edge worker execution                      | later effective activation with explicit runtime controls |

No unresolved item may be filled by a permissive default. Missing or malformed material
must select the existing strict/compatibility behavior or stop.

## Stop Conditions And Runtime Vetoes

Stop the implementation slice and return to owner fan-in if any of these becomes true:

- Gateway and Runtime both derive model tier, reasoning, topology, workspace requirement,
  or execution budgets.
- Agent Runtime or Conversation imports the other package.
- mode/profile derivation changes an effective final-edge decision or activates provider,
  tool, MCP, shell, network, worker, or workspace behavior during EM3.
- mode, workstream, posture, route, alias, or path becomes positive authority evidence.
- a cancelled, expired, closed, or already-consumed session/authority can transition or
  execute.
- hard-safety results can be degraded, warned through, or synthetically approved.
- existing report-only pattern or A2A material is projected as materialized/running.
- collections are mutable, malformed input does not fail closed, or policy version is absent.
- the first slice requires a public transport, export-map, root-facade, or neutral shared
  contract change.
- default behavior changes before Gateway shadow comparison and D1 PASS.

These conditions are Agent Runtime vetoes, not warnings.

## Residual Risk

- The existing broad preparation input carries route, work areas, flows, model hints,
  workspace path, runtime access, and dynamic workflow material together. Without a narrow
  mode-profile use case, legacy fields could remain accidentally authoritative.
- The current alias mapping can widen frontend scope into design output and sits close to
  materialization, so a mechanical rename would preserve the wrong behavior.
- The existing `RuntimeExecutionProfile` name can cause conceptual and export confusion.
- Pattern planning is richer than effective execution observation; a UI projection built
  too early could overstate actual concurrency or agent activity.
- Current `development_open` is workspace-root-bound, while D2 contemplates workspace-less
  request/session development gates. That change has security impact and must not ride along
  with EM3.
- Dynamic and A2A workflow controls are presently report-only in important branches. Their
  apparent readiness must not be interpreted as runtime worker permission.

These risks are bounded by shadow-first activation, explicit D2/D4/D5 gates, compatibility
parity, and the stop conditions above.

## Provenance Check And Commands

Commands used for the owner review included:

```sh
git status --short --branch
git rev-parse HEAD
git show -s --format='%H %s' 241771a
git diff --name-only 241771a -- apps/components/core-domain/agent-runtime
rg -n "front|frontend|back|backend|develop|implementation|design|ui" \
  apps/components/core-domain/agent-runtime/domain/workflow-declaration
rg -n "development_open|RuntimeEnforcementMode|final|authority|budget|worker|retry|loop" \
  apps/components/core-domain/agent-runtime
rg -n "PhaseArchitecturePattern|report_only|materialized|running" \
  apps/components/core-domain/agent-runtime
shasum -a 256 \
  tmp/harness/execution-mode-routing/20260805-em0-baseline/00-shared-evidence.md \
  tmp/harness/execution-mode-routing/20260805-em0-baseline/01-consumer-inventory.md \
  tmp/harness/execution-mode-routing/20260805-em0-baseline/90-em0-validation-report.md \
  docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md
npx prettier --check \
  tmp/harness/execution-mode-routing/20260805-em1-owner-contract/30-runtime-owner-finding.md
```

Provenance result: `PASS`. Evidence hashes match the reviewed bytes, the requested baseline
is current, no Agent Runtime product file was modified, and this packet records only the
Runtime owner review.

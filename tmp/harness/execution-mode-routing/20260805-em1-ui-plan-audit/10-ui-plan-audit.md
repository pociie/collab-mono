# EM1 Workflow UI Plan Audit

## Verdict

`PASS` after bounded plan correction. The active plan now traces the latest workflow UI
requirements from owner observation data through D5, EM7, EM8, deterministic acceptance
tests, validation scenarios, and completion criteria.

This audit approves planning coverage only. It does not approve D5, change a public
contract, implement the Gateway/React UI, or grant execution/workspace authority.

## Provenance

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_gateway_review`
- `task_or_agent_ref`: `/root/em1_gateway_review` UI plan audit continuation
- `reviewed_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `started_at`: `2026-08-05T21:44:00+09:00`
- `completed_at`: `2026-08-05T21:51:00+09:00`
- `evidence_inspected`:
  - active plan observation/UI contract;
  - D5, EM7, EM8, validation matrix, and completion criteria;
  - Loop Architecture root and pre-route workflow resolution pattern/binding rules.
- `files_written`:
  - `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`;
  - this audit report.
- `provenance_check`: no product source, runtime behavior, public DTO, test implementation,
  or commit changed

## Audit Requirements And Result

| Requirement                                | Before correction                                                                         | Correction                                                              | Result |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------ |
| real-time workflow for each mode           | mode presentation, ordered deltas, live/stale motion already present                      | linked to deterministic mode fixtures and traceability                  | PASS   |
| Loop Architecture plan/loop/task hierarchy | loop/phase/task present; plan scope absent                                                | added plan DTO, plan-to-loop refs, full breadcrumb, and hierarchy tests | PASS   |
| selected architecture pattern              | six patterns, source/state, phase nesting present                                         | added stable pattern refs at phase/task boundaries                      | PASS   |
| pattern-specific operating information     | visual grammar listed information but DTO could not carry it                              | added discriminated pattern-operation observation for all six patterns  | PASS   |
| single and parallel topology               | explicit parallel edges and fan-in present                                                | added single/fan-out/fan-in deterministic acceptance details            | PASS   |
| currently executing agents and motion      | status, active flag, state-specific motion and accessibility present                      | linked all state transitions to deterministic and reduced-motion tests  | PASS   |
| predecessor/follow-up loops                | explicit predecessor/successor and parent refs present                                    | linked to fixtures, breadcrumbs, validation, and DoD                    | PASS   |
| read-only observation/authority separation | privacy exclusion present but command separation was implicit                             | added one-way/no-command rules and negative tests                       | PASS   |
| stale/out-of-order/unknown handling        | gap/reconnect/unknown-version mentioned; older and unknown required values underspecified | added deterministic duplicate/older/gap/version/value/ref handling      | PASS   |
| acceptance traceability                    | EM7/EM8 tests, visual evidence, and DoD existed separately                                | added requirement-to-owner/gate/phase/test/DoD matrix                   | PASS   |

## Accepted Planning Contract

- Runtime owns immutable plan, loop, phase, task, pattern-operation, agent, and explicit
  relationship observations.
- Gateway publishes only the D5-approved, sanitized, versioned snapshot/delta projection.
- React normalizes that projection into a UI-only view model and never selects a mode,
  pattern, topology, or agent.
- `plan > loop > phase > task` is the visual and semantic scope hierarchy. Parent,
  predecessor, successor, nested, branch, fan-in, feedback, and handoff relations come from
  refs rather than time or array order.
- Each of the six Loop Architecture patterns carries the operating data required to render
  it truthfully: order/dependency, parallel cap and aggregation, specialist selection,
  validation iteration/stop, supervisor worker/synthesis state, or hierarchical
  ownership/aggregation/escalation.
- Only owner-observed `running` agents and active edges animate. Text, icon, keyboard,
  screen-reader, and reduced-motion equivalents remain mandatory.
- Observation is read-only correlation material. It cannot authorize dispatch, approval,
  resume, mode selection, tools, provider access, or workspace operations.
- Duplicate/older/out-of-order/gapped/unknown/invalid material fails safely without
  fabricating or rolling back live execution.

## Rejected Alternatives

- Rendering a plan summary as a loop or a task card as the loop boundary.
- Inferring parallelism, follow-up loops, handoffs, or activity from timestamps, array
  position, or animation timing.
- Using one generic orchestrator tree for all six patterns.
- Filling missing pattern metadata in React from labels or prompt text.
- Treating `report_only` pattern recommendations as materialized/running work.
- Replaying an observation ref into an approval, dispatch, resume, or authority command.
- Claiming UI acceptance from build output, screenshots, or visual smoke alone.

## Stop And Veto Conditions

- D5 schema or event work begins without public read-model, privacy, compatibility, and
  reconnect approval.
- React needs an owner semantic that is absent from the observation contract.
- Any plan/loop/phase/task or pattern relationship must be inferred from time/order.
- Missing, invalid, stale, or unknown observation data leaves active animation running.
- Observation DTOs include prompts, raw reasoning, paths, credentials, policy evidence,
  authority material, or command capability.
- Pattern renderers omit their required operating information or flatten nested patterns.
- UI tests omit deterministic projection/state tests, accessibility, reduced motion,
  sequence recovery, or no-command assertions.

## Unresolved And Residual Risk

- `unresolved`: exact D5 transport/event names and schema version negotiation remain a D5
  decision, as intended.
- `unresolved`: the React package still needs a bounded test harness selection before EM8
  can claim completion.
- `residual_risk`: existing legacy run/status/trace events can tempt React to reconstruct
  owner semantics during migration; the plan keeps them compatibility-only.
- `residual_risk`: visual fixtures can look correct while refs or stream transitions are
  wrong; deterministic contract and view-model tests remain mandatory.
- `residual_risk`: very large hierarchical or parallel graphs need responsive/virtualized
  behavior without hiding scope or status semantics; EM8 responsive acceptance remains
  required.

## Traceability Conclusion

Every requested UI capability now has:

1. an owner-supplied observation field or explicit relationship;
2. a D5/EM7 projection obligation;
3. an EM8 rendering and accessibility obligation;
4. deterministic contract/component acceptance evidence;
5. a validation-matrix scenario;
6. a matching completion criterion.

The plan is therefore sufficient to continue through D5, EM7, and EM8 without allowing the
UI to become a routing or authority owner.

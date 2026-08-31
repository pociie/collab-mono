# AI Execution Mode Transition Contract

## Purpose

This provider-neutral, report-only package evaluates requested transitions
between the six AI execution operating shapes. It distinguishes primary-ladder
promotion/demotion from the orthogonal `session_control` branch and keeps mode
classification, policy decision, effect authority and observed-state
reconciliation separate.

It does not deploy software, roll out a release, activate control strength,
select a live mode, mutate a session, grant a tool capability, authorize an
effect, advance a phase or settle a resource.

## Layout

```text
ai-execution-mode-transition-contract/
  README.md
  schemas/ai-execution-mode-transition.schema.json
  examples/promote-communication-to-loop.pre-transition.json
  scripts/ai_execution_mode_transition.cjs
  scripts/check_ai_execution_mode_transition.cjs
  scripts/test_ai_execution_mode_transition.cjs
```

## Canonical Topology

```text
communication -> investigation -> single_task -> loop -> orchestration
       |                |              |            |             |
       +----------------+--------------+------------+-------------+
                                      suspend
                                         v
                                  session_control
                                         |
                              resume saved primary mode
```

The primary ladder orders structural operating shape only. It does not order
risk, model quality, control strength or authority. `session_control` is not a
sixth promotion level.

`transitionTargets` in the existing operation catalog are reassessment
candidates. They are not atomic effect edges. This contract derives executable
evidence paths from the primary ladder and the session branch.

## Packet

`ai-execution-mode-transition/v1` binds:

- exact mode, operation and routing catalog digests;
- objective identity/revision/digest;
- source mode, objective revision, state revision and evidence;
- event, requested kind/target and expected source revision;
- selected, eligible, incomplete and rejected modes plus unknowns;
- the complete canonical transition path;
- context, plan, capability, authority, admission and resource-settlement
  guards;
- session identity/revision/action/saved primary mode when applicable;
- a separate observation for `post_transition` evaluation;
- a canonical packet digest.

The schema is
[`schemas/ai-execution-mode-transition.schema.json`](schemas/ai-execution-mode-transition.schema.json).

Eligible, incomplete and rejected mode sets form one complete, disjoint
partition of all six modes. The selected mode must be eligible. This prevents
an omitted or multiply classified mode from disappearing behind the requested
target.

## Transition Kinds

| Kind         | Rule                                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| `reaffirm`   | source and target are identical; path contains one mode                                                          |
| `promote`    | target is higher on the primary ladder; path includes every adjacent boundary                                    |
| `demote`     | target is lower on the primary ladder; reverse path includes every adjacent boundary and settlement is satisfied |
| `reclassify` | changed facts select another primary mode; path is the canonical adjacent route                                  |
| `suspend`    | a primary mode enters `session_control` and records the suspended mode                                           |
| `resume`     | `session_control` returns to exactly the suspended primary mode                                                  |

A farther target may be requested in one macrostep. Intermediate path vertices
are evidence boundaries; they do not claim useful work ran in each mode.

## Decision Order

1. `invalid_transition_packet` for malformed or digest-inconsistent input.
2. `stale_transition_request` when expected and observed source revisions
   differ.
3. `reclassification_required` when classification does not select the
   requested target.
4. `transition_not_permitted` for a hard blocker, illegal path, self-granted
   authority or invalid session branch.
5. `require_context` for missing/unknown required guards or classification
   unknowns.
6. `report_only_transition_candidate` for a complete `pre_transition` packet.
7. `transition_reconciliation_required` when post-transition observation is
   absent, divergent or not newer.
8. `transition_observed` when the target is separately observed at the same
   objective revision and a newer state revision.

Every result has `authorityEffect: none` and `acceptedAsEvidence: false`.

## Guard Policy

- `communication` requires no execution authority but demotion into it must
  prove affected resources settled.
- `investigation` requires bounded context and read capability; mutation
  admission is not applicable.
- `single_task`, `loop` and `orchestration` require context, plan, capability,
  authority, admission and settlement guards.
- observing a session requires context, capability and authority. Mutating a
  session also requires plan and admission guards.
- `missing` and `unknown` never mean satisfied. Hard blocker codes are never
  offset by complete advisory fields.

## Concurrency And Reconciliation

`request.expectedSourceRevision` must equal `source.stateRevision`. An effect
owner performs a separate compare-and-set against the runtime state. The
report-only checker validates supplied evidence only and cannot make that
external operation atomic.

For `post_transition`, the observer reports a newer revision, the effective
mode, objective revision and convergence. A decision or effect receipt cannot
stand in for observation.

## Check

```sh
node artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-transition/scripts/check_ai_execution_mode_transition.cjs \
  --input <transition-packet.json> [--pretty] [--expect <decision>]
```

Run tests with:

```sh
node artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-transition/scripts/test_ai_execution_mode_transition.cjs
```

## Privacy And Authority

Tracked examples use opaque refs. Packets must not contain raw prompts,
transcripts, credentials, private reasoning, absolute local paths or replayable
provider handles. Runtime-local selectors stay in an approved local execution
envelope.

The checker proves deterministic consistency of supplied evidence only. It
does not authenticate claims or provide independent acceptance.

## Relationships

- [AI Execution Mode Transition Governance](../../../../knowledge/operations/ai-execution-mode-transition-governance.md)
- [AI Execution Mode Operation Governance](../ai-execution-mode-operation-governance.md)
- [Instruction Execution Admission Contract](../../../assessment/engineering-gate/instruction-execution-admission/contract.md)
- `assurance-control-transition-contract` is a separate activation-assurance
  dependency; it is not required by this report-only transition candidate.

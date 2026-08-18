# Phase 50: Agent Composition And Operation Flow

- Phase ID: `loop-model-cli-phase-50-agent-composition`
- Owner: `agent-operation-loop-owner`
- Predecessor: `loop-model-cli-phase-40-phase-candidate`
- Successor: `loop-model-cli-phase-60-validation-settlement`
- Authority effect: `none`

## Purpose And Entry Gate

Compose per-prompt routing, bounded context selection, CLI inspection,
independent validation, evidence handoff, and settlement without making the
tool available by implication. Entry requires validated Skill/tool/profile
artifacts and executable CLI capability evidence.

## Owned Scope

- `loop-operation-model-inspection` reusable operation package;
- inspector, validator, and evidence-integration bindings;
- selection, activation, completion, invalidation, and fallback rules;
- bounded observability fields.

## Execution And Completion

Route every request through six-mode pre-route first. Select the inspector only
for explicit document-graph or phase-candidate evidence. Bind the Skill and
tool in the resolved assignment, run against an immutable target, normalize the
report, and send it to a distinct validator and evidence-integration owner.
Complete when the loop records rejected capability candidates, exact outputs,
partial/negative results, and settlement without implying acceptance.

## Validation

Run loop fitness, agent composition checks, reference/link checks, and four
forward scenarios: communication without the Skill, graph investigation,
denied phase candidate, and unavailable CLI. Verify the selected mode does not
widen the agent binding and exact `/task-assignment` remains the only automatic
team-routing trigger.

## Retry, Blocker, Rollback, And Evidence

One capability refresh and one distinct correction are allowed. Repeated stale
capability, target drift, or missing independent validator stops activation.
Rollback unbinds the operation package while retaining the reusable Skill and
tool contract as inactive evidence. Evidence includes route decision,
assignment/tool context refs, normalized report, validation packet, and
settlement disposition.

# Reusable Plan Operation Extraction

- Input: `reusable-plan-operation-extraction-request/v1`
- Output: `reusable-plan-operation-resolution/v1`
- Owner: Plan Execution Readiness Loop
- Status: report only
- Authority effect: none

This contract turns durable intent from one plan into a bounded operation
candidate against the repository's currently discovered source structure. It
does not select a phase, activate a runtime, or treat a historical phase as the
current owner map.

The request binds four independent inputs:

1. the plan identity, complete objective ids, and reusable plan-wide bindings;
2. a current-source structure digest plus responsibility-to-owner bindings;
3. the objective, evidence, and responsibility subset required by this
   operation; and
4. optional prior evidence with its own source revision and claimed owners.

The resolver first validates the plan and current-source identities. It then
checks that every required responsibility has a currently discovered native
owner. Prior evidence is classified only after that owner set has been fixed:

- `candidate_supporting` means the evidence has the exact current source
  revision and names only currently bound owners;
- `historical_only` means its source revision or owner identity differs; and
- `require_context` means applicability cannot be established.

None of these dispositions selects routing, Workflow, Agent Architecture,
Agent Swarm, provider, authority, or effect. A `ready_for_routing` result means
only that the current bounded scope can enter pre-route resolution and later
readiness checks. It is not execution admission.

## Invariants

- no selected phase is an input or output;
- current owner bindings come only from current-source discovery;
- phase documents may appear only as prior-evidence provenance;
- plan-wide bindings describe intent and constraints, not runtime state;
- provider class is a projection request and has no semantic-owner or
  architecture-selection effect;
- unresolved, stale, and conflicting applicability remains visible; and
- every result has `phaseBindingRequired: false` and `authorityEffect: none`.

## Stop Conditions

Return `require_current_source` when current discovery is incomplete or a
required responsibility has no current owner. Reject malformed, non-portable,
duplicate, or out-of-plan identities. Do not repair those cases by copying a
phase-local topology, queue, lane, model, timeout, or provider setting.

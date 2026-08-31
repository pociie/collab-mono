---
name: reusable-plan-operation-extraction
description: Use when Codex must reuse a broad plan or roadmap after the repository structure has changed, derive a bounded current operation without selecting a historical phase, classify prior phase evidence for current applicability, or hand a plan-derived engineering workset to current routing, readiness, simulation, and evaluation owners.
---

# Reusable Plan Operation Extraction

Turn durable plan intent into one current-structure operation candidate. This
Skill guides the procedure; the Plan Execution Readiness Loop and native
Artifacts retain semantic ownership.

## Required Inputs

- exact plan and roadmap revision/digest;
- plan-wide objective ids, invariants, reusable bindings, stop conditions, and
  evidence classes;
- current repository structure evidence and responsibility-to-owner bindings;
- one bounded operation scope; and
- optional prior evidence with source revision, digest, phase provenance, and
  claimed owner refs.

## Procedure

1. Read the whole selected plan's roadmap and plan-wide bindings. Treat phase
   files as construction history or evidence, not as the operation entrypoint.
2. Separate durable intent from phase-local implementation, provider facts,
   mutable runtime state, and prior results.
3. Re-discover the current owner of every required responsibility from current
   source. Bind content digests and structure evidence; do not repair a missing
   owner by copying an older path or topology.
4. Define one bounded operation id, selected plan objectives, evidence classes,
   and required responsibility ids. Do not select a phase.
5. Materialize `reusable-plan-operation-extraction-request/v1` and run:

   ```sh
   python3 artifacts/agent-loop/document/plan-execution-readiness/reusable-operation-extraction/scripts/resolve_reusable_plan_operation.py \
     <request.json> --pretty
   ```

6. Stop on `require_current_source`. Preserve every missing owner or incomplete
   discovery blocker and update the source binding rather than weakening it.
7. For `ready_for_routing`, invoke current pre-route resolution once per bounded
   requirement scope. Resolve reusable Artifacts, Workflow Pattern, Agent
   Architecture, Agent Swarm, and coordination only through currently bound
   owners.
8. Run ordinary readiness, Working Memory binding, provider qualification,
   operation, independent validation, and settlement in that order. A provider
   adapter cannot select native structure.
9. Classify settled findings against the current source revision before any
   reusable-source improvement. A successful old phase or provider run is
   supporting evidence only.

## Evidence Classification

- `candidate_supporting`: exact source revision and current owner identity;
  independent validation is still required.
- `historical_only`: source revision or owner identity changed; retain the
  result but never use its phase-local topology, queue, lane, capacity, model,
  timeout, or provider settings as current defaults.
- `require_context`: evidence applicability identity is incomplete.

## Output And Handoff

The output is `reusable-plan-operation-resolution/v1`. It must have
`phaseBindingRequired: false`, bind the current structure digest and native
owners, preserve evidence dispositions, and grant no authority. Pass it to the
current routing/readiness owner. When the scope requests an engineering
Workset, the Simulation Loop consumes the resulting frozen round; it does not
consume a phase as its semantic baseline.

## Stop Conditions

- current source discovery is incomplete;
- a required responsibility has no current native owner;
- selected objectives are not declared by the bound plan;
- prior evidence is being used to replace current routing or owner discovery;
- a phase-local queue or topology is being generalized without a current native
  selection decision; or
- runtime, effect, instruction-admission, acceptance, or settlement authority
  is being inferred from the resolution.

## Validation

```sh
python3 artifacts/agent-loop/document/plan-execution-readiness/reusable-operation-extraction/scripts/test_resolve_reusable_plan_operation.py
```

Also run the current Codex Skill validator against this Skill directory when it
is available in the operating environment.

# Loop Operation Model Inspection Governance Structure

## Purpose

This package makes the private loop-operation-modeling CLI available through a
bounded, report-only agent workflow. It composes route selection, exact-target
context, capability admission, inspection, independent validation, portable
handoff, and settlement without activating a runtime or canonical phase state.

## Artifact Layout

```text
loop-operation-model-inspection/
  loop.yaml
  loop-operation-model-inspection-governance-structure.md
  tool-adapter-manifest.json
  schemas/
  examples/
  scripts/
```

Runtime assignments, executable paths, command arguments, and raw output remain
under the caller's local `.collab/memory/**` or execution-envelope boundary.
Reusable package files contain no live run state.

## Operating Flow

1. Run six-mode pre-route and select the smallest complete mode.
2. Select this operation only for an explicit document-graph or pure
   phase-candidate question.
3. Curate an exact target revision and bounded input set.
4. Resolve the versioned tool profile and adapter manifest.
5. Prove a prepared executable without building inside a read-only assignment.
6. Bind the inspector profile, Skill, tool capability, output validator, and
   stop conditions in the runtime assignment.
7. Execute one inspection and emit `loop-operation-model-report/v1`.
8. Independently validate the same fingerprint.
9. Hand off only portable accepted evidence; preserve negative, deferred, and
   unresolved outcomes.
10. Settle the executable/build output, assignment, report, validator, and
    handoff resources.

## Role Separation And Responsibility Boundaries

- The router owns mode evidence and does not execute the CLI.
- The coordinator owns ordering and settlement, not inspection or acceptance.
- The inspector owns one bounded report and no mutation.
- The quality reviewer owns independent report validation and no correction.
- The document integration owner owns portable handoff integrity and no source
  commit, phase transition, or candidate acceptance.
- Candidate and phase owners consume the evidence through their own governing
  contracts.

The Skill supplies procedure. The tool manifest supplies capability and effect
facts. The runtime assignment supplies exact target and narrowed authority. No
one layer can substitute for another.

## Guaranteed And Discovered References

Guaranteed local references are the loop manifest, this entry document, the
CLI Skill, tool-adapter manifest, request/report schemas, examples, and
deterministic checker in this source package, plus the referenced common
loop-architecture contracts.

Discovered evidence is supplied per run: the user request, route decision,
target revision, explicit document/request inputs, prepared executable and
version observation, assignment, raw local result, validator evidence, and
settlement status. Discovered evidence never becomes a reusable package file
or an authority source merely because it was observed.

## Six-Mode Binding

`investigation`, `single_task`, `loop`, and `orchestration` may select the
operation when their structural facts independently qualify. `communication`
does not need executable evidence, while `session_control` belongs to a
separate control branch. The CLI never selects or promotes the mode.

## Evidence And Privacy

Portable evidence contains the tool/version, operation, exact target ref,
input fingerprint, normalized result, limitations, and three fixed fences:

- `authorityEffect: none`;
- `stateMutationPerformed: false`;
- `runtimeIntegrationAuthorized: false`.

Raw source URIs, absolute paths, resolved executable paths, environment data,
prompts, transcripts, private reasoning, credentials, runtime handles, and
replayable approvals are prohibited from portable output.

## Governance And Guardrails

Governance defines the pre-route, bind, admit, inspect, validate, hand off, and
settle order plus each role's output contract. Guardrails reject unsafe inputs
or transitions within that order: implicit workspace discovery, unprepared
execution, target drift, raw-path publication, provider result substitution,
self-validation, state mutation, and runtime integration.

## Failure And Recovery

- A valid negative report uses exit `1` and remains reviewable evidence.
- Invocation, malformed input, stale capability, or invalid output uses exit
  `2` and does not become a domain result.
- Target drift invalidates the report and requires a fresh candidate.
- Missing prepared executable is `capability_unproven`; it does not trigger an
  automatic build in a read-only lane.
- One capability refresh may precede replan. Repeating the same failure
  fingerprint opens no equivalent task.

## Validation

```sh
python3 artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_tool_adapter_manifest.py \
  --input artifacts/agent-loop/meta/loop-operation-model-inspection/tool-adapter-manifest.json
node artifacts/agent-loop/meta/loop-operation-model-inspection/scripts/test_check_loop_operation_model.cjs
python3 artifacts/agent-loop/spec/scripts/check_loop_package.py \
  artifacts/agent-loop/meta/loop-operation-model-inspection
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py \
  artifacts/agent-loop/meta/loop-operation-model-inspection
node artifacts/agents/spec/scripts/check_agent_composition.cjs --json
```

Package and root checks follow the selected phase validation ladder. Passing
checks never grants acceptance or runtime integration.

## Update And Promotion

Update the tool profile, Skill, manifest, schema, checker, examples, package
surface, and agent binding together when their semantics change. Promotion
beyond report-only requires a different selected plan, exact runtime owners,
shadow/parity evidence, rollback, independent acceptance, and explicit human
authority. This package cannot promote itself.

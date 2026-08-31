# Harness Phase Contract Governance Structure

## Purpose

This package owns reusable report-only harness phase contracts for loop
architecture work.

It gives loop agents a stable vocabulary for phase pattern selection, agent
capability binding, artifact integration, communication policy, configuration
resolution, interruption, lifecycle mapping, rollback, transition, and
observation. The package does not authorize product runtime behavior by itself.

## Context Boundary

Use this package when a loop needs to describe or review phase-level workflow
material before implementation.

This package owns:

- the package entry and usage route in `README.md`;
- phase vocabulary JSON files under `vocabularies/`;
- report-only operational snapshot and transition-record schemas under
  `schemas/`;
- the reusable per-phase plan template under `templates/`;
- the report-only phase operation protocol under `references/`;
- generic examples under `examples/`;
- advisory phase report scripts under `scripts/`.

This package does not own:

- module runtime behavior;
- `chat-gateway`, `conversation`, or `agent-runtime` fixtures;
- current work queues or promotion decisions;
- mutation of run state, Tasks, worktrees, or Git refs;
- historical task evidence.

## Role Separation

### Governance

Governance describes how phase contracts are represented and reused.

It covers:

- vocabulary ownership;
- report-only status;
- example placement;
- script ownership;
- registry maintenance.

### Guardrails

Guardrails describe what this package must not cross.

They cover:

- hidden runtime gates;
- module-specific ownership drift;
- promotion of advisory findings without lifecycle hardening;
- old task history presented as current contract material.

## Governance

When this package is used:

1. Start from the active loop or module evidence.
2. Select the smallest vocabulary needed for the phase decision.
3. Run advisory scripts only to produce review evidence.
4. Treat findings as report-only unless a separate lifecycle decision promotes
   them.
5. Keep module-owned fixtures in the module that consumes them.
6. Keep roadmap ordering, phase execution contracts, mutable snapshots, and
   transition decisions as separate artifacts.
7. Bind operational decisions to exact plan, phase-document, snapshot,
   candidate, validation, and integration digests where they apply.
8. Bind non-default HITL dispositions to an exact decision reference. An
   approved decision for an older plan revision or snapshot cannot authorize a
   changed transition.

## Guardrails

- Do not use vocabulary membership as proof of product behavior.
- Do not add module-specific examples unless they are generic enough to reuse
  across loops.
- Do not link current task plans as guaranteed references.
- Do not hide validation requirements in report-only scripts.
- Do not store active run output or temporary `tmp/harness` evidence here.
- Do not let an advisory checker create, dispatch, retry, stop, acknowledge, or
  release work.
- Do not create a new Task for an unchanged external-blocker digest or a closed
  retry fingerprint.

## Operational Phase References

- [Package entry](./contract.md)
- [Phase Operation Protocol](./references/phase-operation-protocol.md)
- [Phase Runtime Projection](./references/phase-runtime-projection.md)
- [Phase Execution Plan Template](./templates/phase-execution-plan.md)
- [Phase Runtime Observation Schema](./schemas/phase-runtime-observation.schema.json)
- [Phase Operation Snapshot Schema](./schemas/phase-operation-snapshot.schema.json)
- [Phase Transition Record Schema](./schemas/phase-transition-record.schema.json)
- [Phase Transition Record v2 Schema](./schemas/phase-transition-record-v2.schema.json)
- [phase_operation_decision.py](./scripts/phase_operation_decision.py)
- [phase_runtime_projection.py](./scripts/phase_runtime_projection.py)
- [phase_transition_record_report.py](./scripts/phase_transition_record_report.py)
- [check_phase_plan_documents.py](./scripts/check_phase_plan_documents.py)

## Guaranteed Local References

Vocabularies:

- [Phase Pattern Selection Vocabulary](./vocabularies/phase-pattern-selection-vocabulary.json)
- [Phase Agent Capability Vocabulary](./vocabularies/phase-agent-capability-vocabulary.json)
- [Phase Artifact Integration Vocabulary](./vocabularies/phase-artifact-integration-vocabulary.json)
- [Phase Communication Policy Vocabulary](./vocabularies/phase-communication-policy-vocabulary.json)
- [Phase Configuration Resolution Vocabulary](./vocabularies/phase-configuration-resolution-vocabulary.json)
- [Phase Interruption Vocabulary](./vocabularies/phase-interruption-vocabulary.json)
- [Phase Lifecycle Envelope Vocabulary](./vocabularies/phase-lifecycle-envelope-vocabulary.json)
- [Phase Lifecycle Prompt Run Mapping Vocabulary](./vocabularies/phase-lifecycle-prompt-run-mapping-vocabulary.json)
- [Phase Lifecycle Rollback Vocabulary](./vocabularies/phase-lifecycle-rollback-vocabulary.json)
- [Phase Lifecycle Transition Vocabulary](./vocabularies/phase-lifecycle-transition-vocabulary.json)
- [Phase Observation Vocabulary](./vocabularies/phase-observation-vocabulary.json)

Advisory scripts:

- [phase_pattern_selection_report.py](./scripts/phase_pattern_selection_report.py)
- [phase_agent_capability_report.py](./scripts/phase_agent_capability_report.py)
- [phase_artifact_integration_report.py](./scripts/phase_artifact_integration_report.py)
- [phase_communication_policy_report.py](./scripts/phase_communication_policy_report.py)
- [phase_configuration_resolution_report.py](./scripts/phase_configuration_resolution_report.py)
- [phase_interruption_report.py](./scripts/phase_interruption_report.py)
- [phase_lifecycle_envelope_report.py](./scripts/phase_lifecycle_envelope_report.py)
- [phase_lifecycle_prompt_run_mapping_report.py](./scripts/phase_lifecycle_prompt_run_mapping_report.py)
- [phase_lifecycle_rollback_report.py](./scripts/phase_lifecycle_rollback_report.py)
- [phase_lifecycle_transition_report.py](./scripts/phase_lifecycle_transition_report.py)
- [phase_observation_mapping_report.py](./scripts/phase_observation_mapping_report.py)
- [phase_observation_coverage_summary.py](./scripts/phase_observation_coverage_summary.py)

## Discovered Source Evidence

Workers should discover current evidence at runtime, including:

- module package boundaries;
- active plan documents;
- current TypeScript runner paths;
- phase-bound Task metadata and per-resource worker/terminal evidence;
- validation output;
- module-owned fixtures under `apps/**/test/fixtures/harness/`;
- E2E scenarios under `e2e/resources/`.

## Update Rules

Update this package when:

- a reusable phase vocabulary changes;
- a phase report script needs a new current owner path;
- module-specific examples are extracted into generic phase examples;
- lifecycle hardening changes which report-only checks can become stronger
  gates.

## Publication And Fitness

The loop artifact registry routes users to this package entry. The central
harness fitness entrypoint verifies the required protocol, schema, template,
and checker surfaces and executes their regression suite plus the selected-plan
checker. Documentation describes the same contract that these deterministic
checks enforce; new required phase-plan fields must update the template, all
selected plan documents, checker, and regression fixtures together.

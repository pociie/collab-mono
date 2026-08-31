# Requirement Realization Agent Context

## Purpose

This context owns reusable Agent profiles and the static Agent Architecture for
classifying, constructing, reviewing, validating, and integrating one bounded
requirement. The canonical context router is [composition.json](composition.json).

The profiles and architecture conform to the
[Reusable Agent Artifact Specification](../spec/README.md). Profiles own one
stable responsibility, evidence input, output, decision bounds, stops,
escalation, and reporting behavior. The Agent Architecture owns role topology,
independence, handoff, aggregation, dissent, and per-resource settlement.

## Boundaries

This context does not own Requirement or Concern meaning, high-level Workflow
topology, Gate definitions or placement, Agent Swarm operation policy, Loop
lifecycle, runtime assignments, provider selection, prompt bodies,
credentials, acceptance, or integration authority. It references those owners
from `composition.json` without copying their definitions.

The profiles are provider-neutral and may be reused by a different framework
when its requirement, output, authority, and validation contracts match. A
consumer-specific Loop name therefore does not appear in this context's domain
or Agent identities.

## Layout

```text
artifacts/agents/requirement-realization/
  composition.json
  agents/*.yaml
  architectures/requirement-realization.pipeline.json
```

## Instruction Quality

Profiles reference bounded stable procedures and keep assembled prompts,
task-local instructions, private reasoning, and runtime handles out of source.
Framework governance references may constrain a binding but do not change the
profile's reusable domain identity.

## Validation

```sh
node artifacts/agents/spec/scripts/check_agent_spec.cjs
node --test artifacts/agents/spec/scripts/test_agent_spec.cjs
node artifacts/agents/spec/scripts/check_agent_composition.cjs
```

Passing checks proves source-contract consistency only. It does not activate a
profile, create an assignment, or grant authority.

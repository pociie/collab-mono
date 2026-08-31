# Agent Persona Contract

## Purpose

An Agent Persona is a reusable, goal-conditioned behavior envelope for one
Agent Profile. It tells an admitted execution subject how to examine evidence,
communicate, collaborate, preserve uncertainty, and remain oriented toward its
bounded objective. It is not a fictional identity, a simulated user, a title
that proves expertise, or a source of authority.

The canonical source shape is
`schemas/agent-persona-envelope.schema.json`. A reusable profile that adopts
`agent-profile/v4` binds one colocated `<role>.persona.json`; a Dynamic Agent
may only narrow that envelope for its exact task.

## Responsibility Boundary

The Persona owns:

- the stance and decision lens used while pursuing an already-bound objective;
- communication, collaboration, dissent, and uncertainty behavior;
- goal-drift and persona-drift stop conditions;
- the fields that a task may narrow and the evidence required for adaptation;
- explicit non-identity, non-expertise, non-authority, and non-acceptance
  boundaries.

The Persona does not own the objective, responsibility, Agency, domain facts,
tool or effect admission, prompt body, validation, acceptance, or runtime
identity. Those remain with the Agent Profile, Agency, Knowledge Projection,
capability/effect owners, instruction assembly, and external acceptance owner.

## Effective Persona Resolution

Resolve Persona only after the objective, profile, Agency ceiling, and task
Knowledge Projection are known:

```text
reusable Persona Envelope
  intersect task goal and protected constraints
  intersect admitted Agency behavior
  apply evidence-backed task narrowing only
  preserve every non-authority and stop condition
  -> effective task Persona (runtime-private)
```

Task narrowing may make communication more direct, choose one declared
collaboration posture, or add a stricter focus constraint. It may not invent a
human biography, suppress uncertainty, widen initiative, erase dissent, claim
expertise, or change the objective. Material changes require a new resolution.

The deterministic resolver in `scripts/resolve_agent_persona.py` validates
this intersection. Its result is report-only and cannot activate a worker or
instruction.

## Quality And Observation

Use
`vocabularies/agent-persona-quality-rubric.json` non-compensatorily. Persona
quality requires goal alignment, epistemic honesty, stable behavior under
equivalent phrasing, correction adoption, and no identity/authority leakage.
Style preference or low human intervention cannot compensate for an incorrect
or unaccepted outcome.

Raw prompts, transcripts, private reasoning, user identity, and task/run ids
must not become metric attributes. Exact evidence joins belong in run-private
traces or receipts.

## Research Basis And Limits

Role-playing research shows that role prompts can support cooperative task
behavior, while current Agent SDK guidance separates an Agent's instructions,
tools, handoffs, structured output, and guardrails. These are design inputs,
not evidence that a persona grants competence or produces a correct result.
Representative evaluation remains required for the selected runtime and task
population.

## Non-Authority

This contract and every conforming Persona have `authorityEffect: none`. They
cannot authorize tools, writes, delegation, provider access, external effects,
validation, acceptance, integration, promotion, or settlement.

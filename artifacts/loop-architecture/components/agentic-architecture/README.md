# Agentic Architecture

## Responsibility

Resolve the framework-level Agentic Architecture for routed work by qualifying
the least structurally expensive Workflow pattern and its matching coordination
policy. The decision describes execution shape; it does not become a reusable
inter-Loop Workflow composition or an Agent Architecture profile.

Structural cost is not an identity-based preference. When more than one
eligible pattern shares the minimum cost, the decision holds with
`ambiguous_minimum_structural_cost`; it does not select whichever pattern id
sorts first. The caller must supply a native, evidence-backed discriminator or
narrow the candidate set.

The Component consumes the selected Work Pattern Context decision so pattern
activation evidence remains traceable to task-domain and work-shape
observations. It does not own domain meaning, semantic rubric assessment, or a
task-local pattern hypothesis.

## Owned Capability

- `component.json`: route, reuse-plan, Agentic Architecture decision, selected
  pattern, selected coordination-policy, and digest-bound qualified dynamic
  candidate input ports;
- `patterns/`: independently selectable Workflow-pattern policy units owned by
  this Agentic Architecture capability;
- `compliance/requirements.json`: qualification and fallback constraints;
- `research/workflow-pattern-qualification.research.json`: reusable-pattern
  evidence joined to implementation requirements and cases;
- `algorithms/workflow-pattern-qualification/`: pure Python selector and its
  local verification surface.

## Does Not Own

Individual Loop requirements, Agent role definitions, Agent Swarm membership,
runtime worker activation, acceptance, or effect authority.

A qualified run-private candidate may satisfy a pre-operation pattern evidence
gap only when its binding is digest-bound and carries independent evidence
references. It cannot stand in for Subject acknowledgement, execution output,
terminal reward, or another post-operation receipt.

Reusable inter-Loop Workflow compositions remain under `artifacts/workflows/**`.
Agent role topology remains under `artifacts/agents/**`. This component chooses
the compatible framework execution shape between those owners without copying
either source.

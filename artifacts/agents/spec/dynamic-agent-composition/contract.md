# Dynamic Agent Composition Contract

## Purpose

This report-only package defines compatible `dynamic-agent-blueprint/v1`, the
legacy Agency-aware `dynamic-agent-blueprint/v2`, and the Subject/Persona-aware
`dynamic-agent-blueprint/v3`. It is the provider-neutral record used when no
registered Agent Profile covers one bounded task responsibility.

The blueprint is a synthesis decision, not a prompt and not a worker. It binds
an inherited responsibility archetype to narrowed authority, persona,
reconstructable instructions, an accepted Knowledge Projection, task tradeoff
criteria, capabilities, output/validation, provenance, expiry, and promotion
disposition.

Version 2 retains compatibility fields for task-narrowed objective ownership, local planning,
initiative, qualified Plugin candidates, material-change reassessment, finite
delegation, retained outcome accountability, independent validation, external
acceptance, and settlement. It narrows the reusable Agent Agency Envelope and
never widens authority.

Version 3 resolves one reusable Agent Persona against the exact task goal and
effective Agency. It does not bind a home domain, vocabulary subset, planning,
capability-selection, or delegation policy. Its instruction source chain
references one digest-bound Requirement Context Handoff decision produced for
the current task and receiver. This keeps the Dynamic Agent reusable across
domains and execution architectures.

## Package Layout

```text
dynamic-agent-composition-contract/
  README.md
  schemas/dynamic-agent-blueprint.schema.json
  vocabularies/dynamic-agent-vocabulary.json
  examples/dynamic-agent-blueprint.example.json
  fixtures/
  scripts/check_dynamic_agent_blueprint.cjs
  scripts/test_check_dynamic_agent_blueprint.cjs
```

## Lifecycle

1. Resolve task semantics and the registered-profile catalog.
2. Record considered profiles and a real coverage gap.
3. Inherit one framework responsibility class and authority ceiling.
4. Narrow effective decision, tool, write, delegation, commit, and integration
   boundaries.
5. Bind a goal-conditioned Persona, digest-bound requirement-context decision,
   accepted Projection, decision policy, capabilities, output, validator,
   acceptance owner, and expiry.
6. For v2, intersect the reusable Agency envelope with task, Architecture,
   Swarm, Plugin, runtime, and effect envelopes; preserve the Agent as the
   bounded execution subject and keep acceptance external.
7. For v3, task-narrow the Persona inside effective Agency and consume the
   pattern-independent Requirement Context Handoff Meta Loop decision. The
   Meta Loop and Gate, not this blueprint, resolve concern slices, cross-context
   translation, semantic validation, and receiver acknowledgement.
8. For material model instructions, validate one
   `prompt-engineering-contract/v1` whose consumer ref resolves to the
   blueprint and whose layers cannot widen it.
9. Validate the exact blueprint, store its sanitized immutable representation
   in the current `.collab/artifacts/**` bundle, and materialize instructions
   only in a private runtime assignment under `.collab/memory/**`.
10. Expire, revise, quarantine, or propose promotion after evidence is captured
    through the composition improvement review.

The source-managed contract and sanitized fixtures live here. Run-specific
sanitized blueprints and validation artifacts belong under
`.collab/artifacts/**`; mutable assignments, claim leases, model choices,
approvals, and recovery state belong under `.collab/memory/**`.

## Required Invariants

- `authorityEffect` is `none` for the blueprint, persona, and knowledge use.
- No considered registered profile may be marked `covered`; a covered profile
  must be reused instead.
- Effective authority is a subset of the inherited ceiling.
- The author and independent validator are distinct.
- Persona explicitly disclaims permission, expertise, truth, and acceptance.
- Instruction layers are ordered and reference source revisions or digests.
- Material instruction design binds the Prompt Engineering Contract by ref;
  the blueprint remains the authority, capability, output, and lifecycle owner.
- Required/protected claim roles are allowed, and selected claim refs exist.
- Authority and material conflict are non-compensatory decision gates.
- Lifecycle mode is `ephemeral` and automatic promotion is false.
- Integrity uses a canonical SHA-256 digest with the digest field omitted.
- A v2 Agency cannot exceed effective delegation, Tool, write, commit, or
  integration boundaries; material change requires reassessment.
- A v3 Persona cannot widen Agency or imply identity, expertise, authority,
  truth, permission, human preference evidence, or acceptance.
- A v3 blueprint cannot embed a Domain Language or semantic-handoff policy. It
  references the exact task-bound requirement-context decision, and every
  subsequent handoff is independently re-resolved for its actual receiver.

## Usage

```bash
node artifacts/agents/spec/dynamic-agent-composition/scripts/check_dynamic_agent_blueprint.cjs \
  artifacts/agents/spec/dynamic-agent-composition/examples/dynamic-agent-blueprint.example.json

node --test \
  artifacts/agents/spec/dynamic-agent-composition/scripts/test_check_dynamic_agent_blueprint.cjs
```

The checker validates declared shape and deterministic local invariants. It
does not prove semantic truth, model competence, profile coverage, Projection
quality, or runtime policy enforcement.

## Related Governance

- [Agent Knowledge-role Governance](../agent-knowledge-role-governance.md)
- [Agent Composition Binding Contract](../agent-composition-binding-contract.md)
- [Reusable Agent Artifact Specification](../../../agents/spec/README.md)
- [Knowledge Context Contract](../../../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)
- [Requirement Context Handoff Contract](../../../agent-loop/meta/requirement-context-handoff/contract.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [Runtime Artifact Bundle Contract](../../../agent-loop/spec/runtime-artifact-bundle/contract.md)

## Adoption

This package is report-only. Hard enforcement requires runtime pilots,
false-positive review, owner acceptance, migration and rollback, and a separate
lifecycle transition.

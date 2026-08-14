# Dynamic Agent Composition Contract

## Purpose

This report-only package defines `dynamic-agent-blueprint/v1`, the
provider-neutral record used when no registered agent profile covers one
bounded task responsibility.

The blueprint is a synthesis decision, not a prompt and not a worker. It binds
an inherited responsibility archetype to narrowed authority, persona,
reconstructable instructions, an accepted Knowledge Projection, task tradeoff
criteria, capabilities, output/validation, provenance, expiry, and promotion
disposition.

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
5. Bind persona, accepted Projection, decision policy, capabilities, output,
   validator, acceptance owner, and expiry.
6. For material model instructions, validate one
   `prompt-engineering-contract/v1` whose consumer ref resolves to the
   blueprint and whose layers cannot widen it.
7. Validate the exact blueprint, store its sanitized immutable representation
   in the current `.collab/artifacts/**` bundle, and materialize instructions
   only in a private runtime assignment under `.collab/memory/**`.
8. Expire, revise, quarantine, or propose promotion after evidence is captured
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

## Usage

```bash
node artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/check_dynamic_agent_blueprint.cjs \
  artifacts/loop-architecture/package/dynamic-agent-composition-contract/examples/dynamic-agent-blueprint.example.json

node --test \
  artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/test_check_dynamic_agent_blueprint.cjs
```

The checker validates declared shape and deterministic local invariants. It
does not prove semantic truth, model competence, profile coverage, Projection
quality, or runtime policy enforcement.

## Related Governance

- [Agent Knowledge-role Governance](../../core/agent-knowledge-role-governance.md)
- [Agent Composition Binding Contract](../agent-composition-binding-contract.md)
- [Agent Role Profile Contract](../agent-role-profile-contract.md)
- [Knowledge Context Contract](../knowledge-context-contract/README.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Runtime Artifact Bundle Contract](../runtime-artifact-bundle-contract/README.md)

## Adoption

This package is report-only. Hard enforcement requires runtime pilots,
false-positive review, owner acceptance, migration and rollback, and a separate
lifecycle transition.

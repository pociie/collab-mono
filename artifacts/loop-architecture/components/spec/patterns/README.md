# Architecture Pattern Specification

`architecture-pattern/v1` is the common envelope for routing, Workflow, and
coordination policies. The domain-specific native filenames are
`routing-policy.json`, `workflow-pattern.json`, and `coordination-policy.json`.

Pattern policy is Component-local:

```text
components/execution-routing/patterns/**/routing-policy.json
components/agentic-architecture/patterns/**/workflow-pattern.json
components/agent-architecture-coordination/patterns/**/coordination-policy.json
```

This directory owns only the shared envelope, schema, and report-only checker.
It does not own a policy catalog or any Pattern decision meaning.

All patterns require one identity, owner, purpose, inputs, outputs, invariants,
failure states, stop conditions, an exact owning `componentRef`, and
`authorityEffect: none`.

- Routing binds one route-resolution algorithm.
- Workflow binds one qualification algorithm and one coordination policy.
- Coordination binds one closure algorithm and owns delivery, acknowledgement,
  agreement, dissent, escalation, and settlement requirements.

Run:

```sh
node artifacts/loop-architecture/components/spec/patterns/scripts/check_architecture_patterns.cjs
node artifacts/loop-architecture/components/spec/patterns/scripts/test_architecture_patterns.cjs
```

The checker is report-only. It rejects central pattern catalogs, a pattern
bound to the wrong framework component, an algorithm owned by a different
component, a descriptor outside its owning Component's `patterns/**` root,
unresolved or kind-mismatched semantic refs, package catalogs used as native
refs, inline runtime state, provider commands, and authority effects.

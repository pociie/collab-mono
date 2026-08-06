# Agent Composition Resolution

Use this reference before dispatching role-based work or applying a user's
runtime agent preference.

## Resolution Order

1. Load the responsibility, authority and human-gate vocabulary from
   `artifacts/loop-architecture/package/agent-responsibility-catalog.json`.
2. Read the selected loop's `agentComposition` declaration.
3. Resolve only the project profiles named in `projectSources` through
   `artifacts/agents/agent-authority-map.json`.
4. Apply loop-local profile specialization without widening the inherited
   authority envelope.
5. Apply a user runtime selection only to choose a provider or narrow tools,
   autonomy, context and execution preferences.
6. Materialize each selected binding as one `.collab/memory` assignment with
   non-overlapping claims and record the complete source chain.

## Required Checks

For every selected binding, verify:

- responsibility class, authority mode, outcome and output contract;
- parent and independent validator when required;
- decision scopes and explicit non-authority;
- delegation depth, child count and self-claim policy;
- commit or integration boundary;
- escalation triggers and unresolved human gates;
- the runtime assignment narrowed or preserved every inherited field.

The coordinator mode must agree with the bindings. In `coordination_only` mode,
the orchestrator may route work and verify global invariants, but it may not
reimplement delegated output, replace a validator or create the integration
commit. A domain lead may accept its bounded subtree. The named integration
owner performs final branch or PR integration within its explicit boundary.

## Stop Conditions

Stop dispatch and return to pre-route resolution when a profile is missing,
responsibility is ambiguous, write claims overlap, validator independence is
lost, coordinator mode conflicts with commit authority, or a user selection
would widen project policy. Route product direction, security exceptions, data
migrations, destructive operations and other declared gates to the named human
or orchestrator gate.

# Agent Role Profile Compatibility Route

> Compatibility router — canonical specification:
> [Reusable Agent Artifact Specification](../../agents/spec/README.md).

## Canonical Owner

`artifacts/agents/spec/**` owns the reusable Agent Profile, Agent Architecture,
and Agent Context source shapes. The framework responsibility catalog and Loop
composition binding remain separate owners.

## Compatibility

This path remains for bounded existing consumers. It owns no profile fields,
role semantics, Agent Architecture topology, runtime assignment, or authority.

## Retirement Gate

Delete after current consumers use the Agent specification directly, historical
references remain navigable, rollback is ready, and the migration is
independently validated and accepted by the owner.

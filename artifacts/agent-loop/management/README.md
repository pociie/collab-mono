# Agent Loop Management

`management/` contains reusable Loops whose functional outcome is maintaining
policy applicability, control strength, exceptions, drift, invalidation, or
lifecycle state for other reusable artifacts. A management Loop never executes
the managed artifact's functional work and never gains acceptance or promotion
authority from its scope.

The current native owner is
[Loop Governance Management](loop-governance-management/governance.md). New
management concerns must be added as independent Loop units with their own
requirement, policy, ports, roles, Checkers, Hooks, Gates, and settlement—not as
members of a central catalog.

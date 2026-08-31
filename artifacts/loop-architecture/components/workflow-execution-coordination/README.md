# Workflow Execution Coordination

This component deterministically derives one ready frontier, active set, held
set, waiting set, and convergence disposition from an immutable reusable
Workflow revision plus normalized observations.

Its graph snapshot is supplied by the reusable Workflow owner. Each node's
topology binding records `ready`, `pending`, `hold`, or `not_required`, so a
one-owner Workflow does not need a synthetic Agent coordination plan. The
snapshot cannot be used to rewrite the Workflow or reinterpret a coordination
policy.

The Workflow remains the sole owner of Loop nodes, typed edges, joins, entry,
terminal outputs, and convergence. This component cannot add or reorder nodes,
activate a provider, manufacture completion, or grant authority. Exact Agent
Architecture, Agent Swarm, Workflow-pattern, and coordination-policy
compatibility is admitted through each node's topology binding before that node
can enter the ready frontier.

For multi-phase or recovery work, the component can also project a
runtime-owned terminal and checkpoint boundary into the four-field completion
contract consumed by Execution Routing. The projection requires exact source
digests and terminal settlement evidence. It never treats provider success as
Workflow completion and never grants phase, execution, acceptance, or
settlement authority.

External execution is coordinated through a separate lifecycle decision. A
launcher process, provider child, and Workflow item are not the same resource.
Once a submitted or running child is observed, the child retains exact attempt
ownership until its identity is adopted and its terminal result is settled.
Launcher exit cannot authorize retry or advance another item while that child
is pending. A retryable launch disposition is available only when current
evidence proves that no provider child owns the attempt.

# Workflow Pattern Operation Governance

This Work Loop owns the provider-neutral handoff and evidence boundary for one
already selected Workflow Pattern. It content-binds native Composition
decisions, emits the Subject operation request, observes the late-bound Subject
roles, preserves typed packets and the v2 Workflow execution record, validates
the v2 operation receipt, and settles every declared resource.

The Loop's fixed Agent Architecture contains only an operation coordinator and
an independent operation-evidence validator. Neither belongs to the Subject
topology. Subject actors are instantiated by the consuming runtime from the
selected reusable Agent Architecture and optional Agent Swarm. The coordinator
cannot select their route or reasoning profile, instantiate them, author their
packets, validate itself, accept an outcome, or create provider effects.

Selection, activation, operation, completion, acceptance, and convergence are
separate. Benchmark success and provider traces are observations only.

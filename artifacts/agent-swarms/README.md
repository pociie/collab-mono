# Reusable Agent Swarms

`artifacts/agent-swarms/<domain>/<unit>/swarm.json` owns reusable operation
policy for selecting and coordinating roles from one Agent Architecture. It
defines bounded membership, qualification, concurrency, dispatch, aggregation,
dissent, stop, recovery, and per-resource settlement.

Each native descriptor also exposes `topologyCompatibility`: compatible
execution modes, Workflow-pattern-to-coordination-policy bindings, exact
activatable responsibility classes, selection signals, disqualifiers, and a
stable structural cost. Loop Architecture may project this metadata into a
request-scoped candidate set only after a runtime adapter separately proves
availability and qualification.

Each Workflow-pattern binding owns a bounded `agreementPolicy`. This makes the
Swarm reusable without asking Harbor, an Agent provider, or another adapter to
invent participants, approval thresholds, veto and abstention semantics,
evidence obligations, dissent handling, or timeout disposition. The Loop
Architecture coordination Component owns the deterministic algorithm that
evaluates those declared inputs.

An Agent Swarm does not define individual Agent responsibilities, static role
topology, Workflow stages, Loop lifecycle, live workers, assignments, provider
handles, credentials, or authority. Those belong respectively to Agent
profiles, Agent Architecture, Workflow, Loop, and runtime state.
Agent agreement also does not mean semantic truth, accepted output, ownership
transfer, or replicated-control consensus.

The reusable shape and its report-only checker live under [`spec/`](spec/).

Current native examples remain separate by domain responsibility:

- `evidence-governance/engineering-workset-simulation` selects bounded
  Workset materialization, execution-observation, and evidence-validation
  roles without absorbing the separate Controller Architecture;
- `evidence-governance/persistent-engineering-workset-lanes` preserves five
  lane role instances, one independent settlement validator, and a configured
  twelve-Agent hierarchy ceiling while adapting separately to runtime-observed
  capacity. Its referenced Agent Architecture owns the
  `hierarchical_delegation` parent-child graph; the Swarm does not redefine the
  per-lane Simulation, structure-intervention, or terminal-reward owners;
- `requirement-realization/functional-requirement-realization` dynamically
  selects bounded implementation and validation roles for one requirement;
- `research/component-algorithm-research` dynamically selects the smallest
  local-first evidence team, admits external scouting only for a proven gap,
  and preserves an independent source-evidence validator.

Loop Architecture injects these descriptors as candidates. It may select and
coordinate a compatible Swarm, but it does not absorb either Swarm's role,
dispatch, aggregation, or settlement policy.

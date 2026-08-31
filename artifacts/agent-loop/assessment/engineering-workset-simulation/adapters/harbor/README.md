# Harbor Adapter

This adapter translates the Engineering Workset Simulation Loop's portable
request and evidence ports to Harbor task packages, installed agents, model
kwargs, RewardKit/verifier results, artifacts, and Docker cleanup.

It owns Harbor compatibility only. Route, Workflow, Agent Architecture,
Agent Swarm, Gate, reusable Artifact, rubric, improvement, acceptance, and
effect semantics remain in their native Artifact families.

- `qualification/` validates pinned Harbor, RewardKit, model, isolation,
  privacy, cleanup, and non-secret Codex credential-mechanism preflight
  capabilities. Platform and network-policy preflights stop an incompatible
  image or unenforceable task/Agent/verifier/step policy before environment
  construction; changing egress-control configuration requires a fresh,
  digest-bound observation.
- `materialization/` builds deterministic run-private tasks with an optional
  read-only Artifact projection and validates portable trial observations;
  v4 observations keep controller topology, subject Agent Architecture,
  subject Agent Swarm, responsibility, and transition meaning separate.
- Harbor steps may persist the provider-neutral combination plan, quality
  intervention, structural observation, candidate, resumed result, and
  validation decision as run-private files. The adapter cannot choose their
  semantics, mutate tracked Artifacts, or replace autonomous subject roles.
- A mid-operation checkpoint requires an admitted custom Subject Agent or
  provider callback that can consume the provider-neutral amendment and
  transition decisions. A generic one-shot Harbor Agent cannot claim live
  intervention, mode/topology transition, or work reallocation; the adapter
  records that capability as unavailable and either continues only when the
  native decision permits a no-topology fallback or holds the arm.
- A generic Harbor Agent is a benchmark-only arm. A topology-bearing arm is
  token-eligible only when the native selection exactly matches its candidate
  Architecture, coordination policy, optional Swarm, and a digest-bound
  Subject-operation capability observation.
- mutable downloads, task bodies, prompts, trajectories, jobs, and provider
  handles remain under `.collab/memory/**`.

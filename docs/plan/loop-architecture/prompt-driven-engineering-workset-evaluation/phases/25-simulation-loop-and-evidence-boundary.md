# Phase 25 — Simulation Loop And Evidence Boundary

## Goal

Separate external workset-provider operation from reusable Artifact and Loop
Architecture meaning. Bind every run to the reusable Working Memory Loop and
emit one provider-neutral, metadata-only simulation evidence envelope that an
independent Engineering Evaluation Loop can consume.

## Entry Fence

- accepted Workset v1 task and population identity;
- exact source, license, environment, verifier, provider-adapter and host
  platform facts;
- one objective-scoped Working Memory Loop binding; and
- explicit privacy, retention, invalidation, stop, budget and resource
  settlement boundaries.

## Responsibility Split

| Responsibility                                                                                         | Owner                                       |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| namespace, cursor, checkpoint, retention and invalidation binding                                      | Working Memory Loop                         |
| provider/platform qualification, Oracle-first admission, trials, privacy and exact resource settlement | Engineering Workset Simulation Loop         |
| Harbor task, CLI, RewardKit, trajectory and Docker mechanics                                           | Simulation Loop `adapters/harbor/**`        |
| inter-Loop execution order and evidence handoff                                                        | `artifacts/workflows/**`                    |
| benchmark, Artifact and architecture rubric interpretation                                             | Engineering Evaluation Loop                 |
| routing, Workflow-pattern, architecture and coordination algorithms                                    | `artifacts/loop-architecture/components/**` |
| Artifact meaning and bounded improvement                                                               | each native Artifact/Improvement Loop owner |

No provider result, benchmark reward, file presence or model confidence grants
acceptance, source mutation, Artifact adoption or improvement authority.

## Deliverables

- `engineering-workset-simulation` Loop, requirement, policy and operation
  skill;
- provider-neutral simulation-evidence schema, direct checker and negative
  tests;
- Harbor qualification and materialization adapters below the Simulation Loop;
- Working Memory → Simulation → Engineering Evaluation Workflow; and
- architecture, structure, knowledge and runbook references that preserve the
  same ownership boundary.

## Acceptance

- the Simulation Loop checker rejects a model arm before provider, platform and
  complete frozen-population Oracle qualification;
- benchmark eligibility requires settled resources;
- architecture interpretation additionally requires an Artifact-aware
  observation and cannot be inferred from reward alone;
- provider, platform, source, license, task, environment, verifier, model,
  Artifact, Composition, Workflow, Architecture, Swarm, evaluator and
  settlement failures remain distinct;
- raw prompts, trajectories, hidden verifier bodies, credentials, runtime
  handles and private reasoning remain under the bound `.collab/memory/**`
  namespace; and
- the Workflow checker confirms Working Memory, Simulation and Evaluation
  order without importing product Agent Runtime or Chat Gateway.

## Validation

```text
python3 artifacts/agent-loop/assessment/engineering-workset-simulation/scripts/test_simulation_evidence.py
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop artifacts/agent-loop/assessment/engineering-workset-simulation/loop.yaml --json
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop artifacts/agent-loop/assessment/engineering-evaluation/simulation-evidence.loop.yaml --json
node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs artifacts/workflows/engineering-evaluation/external-workset-artifact-evaluation/workflow.json --json
```

## Stop And Replan

Stop if a provider-specific field enters the reusable evidence contract, the
memory binding is replaced by an ad hoc path, a failed Oracle is filtered from
the frozen population, a resource remains unsettled, or evaluation begins to
own provider retries. Preserve a typed negative qualification record and replan
under the exact native owner rather than moving the responsibility into Loop
Architecture.

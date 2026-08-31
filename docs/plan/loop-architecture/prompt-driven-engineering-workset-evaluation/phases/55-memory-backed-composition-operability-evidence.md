# Phase 55 — Memory-Backed Composition Operability Evidence

## Goal

Prove that one Artifact-aware evaluation operation can bind working memory,
reuse a Workflow, select and operate an exact Agent Architecture and Agent
Swarm tuple, preserve attributed parallel contributions, close coordination,
evaluate non-compensatorily, and settle every resource.

This phase closes the evidence gap exposed when diagnosis passed but the root
reward remained zero because Component Composition operation had no end-to-end
proof.

## Entry Fence

- one frozen prompt-derived engineering task and source revision;
- exact reusable Artifact selection report with selected and rejected refs;
- `working-memory-binding/v1` namespace, cursor, checkpoints, retention,
  invalidation, and digest;
- exact Workflow-pattern, coordination-policy, Agent Architecture, and Agent
  Swarm tuple;
- qualified provider and verifier environment;
- no product Agent Runtime or Chat Gateway dependency.

## Work

1. Compose the working-memory and composition-operability observation Loops
   through `workflow-composition/v2` under `artifacts/workflows/**`.
2. Use the default Loop Architecture Component Composition to qualify the
   Pattern, extract the reusable Swarm, select the topology, resolve the
   coordination plan, close coordination, and resolve the Workflow frontier.
3. Realize the selected Swarm with its exact roles, dependencies, maximum
   concurrency, revision limit, acknowledgement, aggregation, dissent, and
   settlement policy. Provider Run, Task, and Dispatch ids remain
   non-authoritative evidence.
4. Keep mutable checkpoints and contributor packets in the active
   `.collab/memory/<work>/<run>/` namespace.
5. Validate a metadata-only `composition-operability-evidence/v1`; publish only
   the sanitized immutable projection under `.collab/artifacts/**`. Recompute
   its canonical envelope digest rather than accepting a digest-shaped value.
6. Apply the mandatory all-pass reducer. Preserve each failed dimension and
   owner route; never compensate a mandatory failure with diagnosis or model
   quality.
7. Independently review privacy, topology closure, validator separation, and
   exact resource reconciliation.

## Deliverables

- native observation Loop with requirement, policy, ports, local lifecycle,
  Gate and checker bindings;
- memory-backed Workflow with an exact Pattern–policy–Architecture–Swarm
  topology binding;
- deterministic Composition-level topology-operability test;
- evidence schema, checker, adversarial tests, and sanitized example;
- runtime-private checkpoint/contributor layout and immutable projection rule;
- independent validation and per-resource settlement record.

## Acceptance

- Pattern qualification, Swarm extraction, topology selection, coordination
  planning, coordination closure, and Workflow frontier converge for the same
  exact tuple;
- every selected contributor has a unique Task and Dispatch ref, attributed
  packet, digest, terminal state, and resource disposition;
- the validator did not author or repair the evidence candidate;
- every mandatory dimension passes and root reward is one, or the evidence is
  retained with root reward zero and exact failure classes;
- mutable memory and immutable evidence remain separate and tracked evidence
  contains no prompt, transcript, private reasoning, secret, credential,
  replayable handle, terminal handle, or absolute local path;
- a separate Harbor verifier receives the exact qualified source refs or an
  equivalent deterministic receipt needed to execute the Composition proof;
  the candidate report alone cannot make a hidden verifier source-complete;
- memory, worker completion, Git, provider, or file state is not used as
  acceptance or settlement authority.

## Validation

```sh
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs

node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs \
  artifacts/workflows/loop-assurance/memory-backed-composition-operability/workflow.json

python3 -m unittest \
  artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/test_research_topology_operability.py

python3 -m unittest \
  artifacts/agent-loop/observation/composition-operability-evidence/scripts/test_composition_operability_evidence.py

python3 artifacts/agent-loop/execution-preparation/working-memory/scripts/check_working_memory_binding.py \
  .collab/memory/<work>/<run>/working-memory-binding.json --pretty

python3 artifacts/agent-loop/observation/composition-operability-evidence/scripts/check_composition_operability_evidence.py \
  .collab/artifacts/<work>/<run>/composition-operability-evidence.json --pretty
```

## Stop And Replan

Stop on scope or digest drift, an unavailable or incompatible topology member,
more concurrency than the Swarm allows, shared mutable contributor output,
missing acknowledgement or attribution, author-validator collapse, an
unsettled resource, privacy failure, or repeated unchanged failure fingerprint.
Do not raise the root reward by deleting a mandatory dimension or substituting
provider/control-plane state for native evidence.

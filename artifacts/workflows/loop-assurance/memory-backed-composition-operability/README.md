# Memory-Backed Composition Operability Workflow

## Purpose

This report-only `workflow-composition/v2` joins two reusable Loops:

```text
working-memory binding
  -> exact Pattern–policy–Agent Architecture–Agent Swarm operation
  -> attributed parallel fan-in
  -> deterministic and non-compensatory evidence validation
  -> per-resource settlement observation
```

The Workflow owns only the inter-Loop input binding, edge, join, exact topology
tuple, output, and convergence. The working-memory Loop owns namespace and
recovery binding. The composition-operability observation Loop owns the
evidence envelope and all-pass reducer. Loop Architecture Components own route,
pattern, topology, coordination, frontier, and transition algorithms. Agent and
Swarm packages own stable roles and bounded dynamic membership.

## Runtime Layout

Use one mutable, ignored source namespace:

```text
.collab/memory/<work>/<run>/
  working-memory-binding.json
  checkpoints/
  contributor-packets/
  composition-operability-evidence.candidate.json
```

After validation and resource reconciliation, publish only the metadata-safe
projection:

```text
.collab/artifacts/<work>/<run>/composition-operability-evidence.json
```

The evidence checker recomputes the projection's canonical digest. A copied or
edited projection cannot retain an earlier passing digest. Source packet and
selection digests stay opaque because their private bodies remain in the
source-namespaced memory area.

The runtime candidate may refer to provider Run, Task, and Dispatch identities.
It must not store prompts, transcripts, private reasoning, secrets,
credentials, replayable provider handles, terminal handles, or absolute local
paths. Memory and evidence remain non-authoritative.

## Parallel Topology

The topology binding reuses:

- `fan_out_fan_in` Workflow pattern;
- independent fan-in coordination policy;
- component-algorithm research Agent Architecture;
- component-algorithm research Agent Swarm.

Each contributor receives a disjoint evidence question and writes no shared
candidate. The fan-in owner preserves source identity, missing packets,
dissent, and unresolved facts. The independent validator cannot author or
repair the candidate. Provider execution must respect the Swarm's concurrency,
revision, acknowledgement, closure, and settlement bounds.

## Validation

```sh
python3 artifacts/agent-loop/execution-preparation/working-memory/scripts/check_working_memory_binding.py \
  artifacts/agent-loop/execution-preparation/working-memory/examples/working-memory-binding.example.json --pretty

node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs \
  artifacts/workflows/loop-assurance/memory-backed-composition-operability/workflow.json

python3 artifacts/agent-loop/observation/composition-operability-evidence/scripts/check_composition_operability_evidence.py \
  artifacts/agent-loop/observation/composition-operability-evidence/examples/orca-parallel-operation.example.json
```

These checks prove structural and evidence-envelope consistency only. They do
not dispatch agents or grant authority, acceptance, integration, publication,
promotion, or settlement effect.

# Subject Topology Operation Contract

## Purpose

This contract is the provider-neutral handoff from Loop Architecture assembly
to actual Workflow Pattern operation. It lets a Subject runtime consume exact
route, reasoning, Artifact-reuse, Pattern, Agent Architecture, optional Agent
Swarm, and coordination decisions; activate reusable Agent profiles; exchange
typed packets; and return content-bound operation evidence.

The operation owner is the Work Loop, not Harbor, an evaluation Controller, or
a benchmark verifier.

```text
Default AI Execution Control Composition
  -> subject-operation-scope-binding-decision/v1
  -> subject-topology-operation-request/v1
  -> Subject runtime chooses actor instances for the selected reusable roles
  -> subject-operation-packet/v1*
  -> workflow-pattern-execution-record/v2
  -> subject-topology-operation-receipt/v2
  -> provider/evaluation adapters observe and score the receipt
```

## State Separation

| State     | Meaning                                                       |
| --------- | ------------------------------------------------------------- |
| selected  | Native algorithms selected a compatible Pattern and topology. |
| activated | Subject-owned actors applied the selected reusable profiles.  |
| operated  | Required Pattern packets were exchanged by those actors.      |
| completed | The Workflow record accounts for every declared output.       |
| accepted  | Independent validation accepted the exact candidate.          |
| converged | Stop and settlement conditions were satisfied.                |

No later state is inferred from an earlier one. A successful benchmark result
does not prove activation or operation. A Controller observation, benchmark
verifier, Harbor adapter, or settlement adapter cannot impersonate a selected
Subject role.

Before operation, the request must bind the exact
`subject-operation-scope-binding-decision/v1`. That decision preserves the
outer effective-primary mode and the active segment mode independently. It
also labels Workset coverage, ambient orchestration, and Controller topology
as non-Subject scopes. Only its content-bound `subject` scope may enter actor
activation; a complete coverage matrix, outer coordinator, or evaluation
Controller can never satisfy Subject-operation evidence.

## Subject Autonomy

The request binds decisions and constraints, not live workers. The Subject
runtime owns actor instantiation, role application, bounded task allocation,
packet exchange, recovery, and its exact result. `controllerMaySelect` is
always false. A Controller may diagnose an observed representation gap and
offer a run-private changed-fingerprint candidate, but it cannot author Subject
packets or claim their operation.

## Content Binding

An `operated` claim requires the checker to resolve and hash:

- the exact operation request;
- every native decision binding used by the request;
- selected Agent Architecture, Agent Swarm, and Agent profile descriptors;
- every per-role profile-application record;
- every role-context projection and Subject role result;
- every Subject packet, its actor-declaration or runtime-observation source, and its runtime-provider attestation; and
- the Workflow execution record and settlement evidence.

The checker establishes content consistency, not provider trust or effect
authority. The consuming adapter must separately qualify the attestation issuer
and runtime capability. All records remain `report_only` with
`authorityEffect: none`.

An operated receipt binds every operation-plan turn twice: once to its exact
profile-application evidence and once to its exact role result. Runtime
attestation records include the packet digests delivered to that turn, and
settlement uses a distinct resource identity per turn. A repeated coordinator
aggregation therefore cannot overwrite or masquerade as its earlier turn.

## Context And Event Authorship

The Agent Architecture Coordination Component deterministically projects the
exact selected descriptors into one bounded context per active role and a
finite dependency-wave operation plan. The native plan, rather than a provider
adapter, declares each turn's actor-emission and runtime-observation
obligations. Inactive edges remain visible as omitted edges. A Subject runtime
passes only that role context
and addressed predecessor packets to the actor. It must not reconstruct a
looser provider-specific topology capsule or copy the whole conversation into
every role.

When a later active role returns evidence to an aggregation owner that already
operated, the native plan may append exactly one terminal aggregation replay.
This is a bounded Workflow turn, not an unbounded retry or a provider-created
topology. The aggregation actor must consume the addressed predecessor packet
digests and declare its aggregate result.

Contribution, validation, dissent, aggregation, handoff, delegation,
reassignment, and recovery packets require an exact
`subject-role-operation-result/v1` declaration from the producing actor.
Member qualification, assignment acknowledgement, and resource settlement are
runtime observations and are labelled separately. The runtime may serialize
and attest these records; it may not invent an actor declaration after the
model turn. Every packet payload ref and digest must resolve to exact bytes.
An addressed handoff or delegation is not counted as cooperation unless a
target-role result records the exact earlier packet digest as received.
Provider adapters may ask an actor to acknowledge a bounded short packet
sequence instead of copying a long digest. The adapter must verify the exact
declared sequence and deterministically resolve it to the already content-bound
packet digest; it may not infer consumption from delivery alone.
When a run-private Controller quality-obligation amendment is admitted, the
amendment itself remains Controller evidence and is never counted as a Subject
packet. Each addressed Subject role instead returns an
`assignment_acknowledgement` runtime observation whose payload binds the exact
amendment ref and digest plus the role-specific obligation ids. Only that
acknowledgement, followed by the required actor result and independently
validated changed-fingerprint receipt, permits resumption. Delivery, free-form
manager advice, or a reallocation decision alone is not acknowledgement or
operation evidence.
Every actor-declared emission has exactly one content-bound packet, and a
targeted packet must follow an active Architecture edge or explicitly target
the producing role itself. A provider cannot gain a higher reward by emitting
an unbound communication edge.

## Pattern Minimums

Pattern-specific packet families are minimum observable evidence:

- `pipeline`: assignment, contribution, handoff, settlement;
- `generator_validator`: assignment, contribution, validation, settlement;
- `fan_out_fan_in` and `expert_pool`: member qualification, assignment,
  contribution, aggregation, settlement;
- `supervisor`: member qualification, delegation, assignment, contribution,
  aggregation, settlement; and
- `hierarchical_delegation`: supervisor minimum plus handoff.

Dissent, reassignment, and recovery remain typed packets when they occur and
cannot be flattened into a scalar reward.

## Validation

```sh
python3 artifacts/agent-loop/work/workflow-pattern-execution/scripts/test_subject_topology_operation_v2.py
python3 artifacts/agent-loop/work/workflow-pattern-execution/scripts/check_subject_topology_operation_v2.py \
  --receipt <receipt.json> --root <workspace-root>
```

# Agent Coordination Policy Contract

## Purpose

This package describes how already selected agents exchange bounded messages,
coordinate work, and close an operational disagreement. It is the bridge
between the six workflow-pattern kernels and a provider-specific transport.
It does not select a workflow, create workers, qualify reviewers, approve an
artifact, change a phase, or perform an external effect.

`agent-coordination-policy/v1` deliberately keeps four decisions separate:

1. a workflow pattern describes the work dependency shape;
2. a communication topology describes who can exchange which payload;
3. an agreement mechanism describes how one bounded operational decision is
   closed;
4. the authority, acceptance, integration, and effect contracts decide whether
   that result may cause anything.

Agent agreement is therefore neither semantic truth nor approval. Distributed
systems consensus such as Raft is also out of scope: it replicates an ordered
state log under failure assumptions, while this package records fallible agent
recommendations and operational closure.

This policy does not own requirement meaning or semantic continuity. When it
is selected, every channel consumes the pattern-independent
[Requirement Context Handoff Meta Loop](../requirement-context-handoff/contract.md)
and its semantic-context-fidelity Gate before a receiver may use the payload.
The same Meta Loop/Gate contract also applies to direct Agent messages and
`human_agent` HITL handoffs where this coordination package is absent. A
coordination acknowledgement satisfies transport policy only; it is not the
receiver's acknowledgement of the exact resolved semantic-context digest
unless the two independently typed receipts are explicitly joined.

## Reuse Before Composition

Resolve the six-mode decision and select the smallest existing workflow and
responsibility profiles first. In particular, reuse coordinator, context
curator, bounded writer, validator, and integration-owner profiles when their
output contracts fit. Create a dynamic agent only for a typed responsibility
gap, and keep that blueprint run-local until separately promoted.

Use this package when at least two distinct participants or a transport
boundary needs an explicit message, acknowledgement, disagreement, or context
budget. A coordinator-only task with no distinct boundary records
`not_required` instead of manufacturing agent traffic.

## Communication Topologies

The vocabulary in
[`agent-coordination-pattern-policy.json`](vocabularies/agent-coordination-pattern-policy.json)
defines eight topology IDs:

- `direct_request_reply`: one bounded request and one response;
- `coordinator_brokered`: workers communicate through one synthesis owner;
- `shared_artifact_blackboard`: participants publish immutable artifacts and
  exchange references rather than copying payloads;
- `publish_subscribe_observation`: one-way, non-authoritative observations;
- `ordered_handoff`: control or responsibility is passed to one next owner;
- `event_driven_mailbox`: asynchronous delivery with acknowledgement and
  duplicate-safe processing;
- `hierarchical_up_down`: assignments travel down and synthesized findings or
  escalation travel up declared ownership levels;
- `contract_net`: one initiator requests proposals, applies an explicit
  objective and deadline, then accepts or rejects proposals.

These are communication topologies, not new workflow-pattern kernels. A
`fan_out_fan_in` workflow can use a broker plus a blackboard; a `pipeline` can
use ordered handoffs; a `supervisor` can use event mailboxes. The policy binds
the two axes instead of inventing aliases.

## Agreement Mechanisms

Choose the narrowest mechanism that matches the decision:

| Mechanism                       | Use                                                                   | Required protection                                        |
| ------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| `not_required`                  | no multi-party decision exists                                        | no artificial vote or round                                |
| `all_required`                  | every named owner must affirm one compatibility condition             | missing input stops closure                                |
| `quorum_with_veto`              | a qualified panel may decide despite bounded absence                  | eligible set, threshold, veto, abstention, tie and dissent |
| `consent_no_material_objection` | participants can proceed unless a reasoned material objection remains | silence never counts as consent                            |
| `evidence_adjudication`         | conflicting findings require an independent decision owner            | immutable evidence, limitations and dissent                |
| `owner_decides_after_advice`    | one existing owner needs plural advice                                | advice is non-binding and preserved                        |
| `negotiated_revision`           | agents can converge by proposing a new exact revision                 | bounded rounds and a new immutable candidate each round    |
| `human_mediation`               | value, authority, safety or persistent conflict needs a human         | exact human gate and resume target                         |

Do not use a vote to manufacture factual confidence. Correlated agents can
repeat the same error, and debate can be more expensive without reliably
outperforming simpler baselines. Evidence adjudication preserves source
provenance, counterevidence, abstentions, and limitations; acceptance remains
with the external acceptance owner.

## Delivery And Convergence

Each channel binds unique participants, one payload class and contract,
delivery semantics, ordering, acknowledgement, idempotency, and an optional
deadline. `at_least_once` channels require duplicate-safe consumers. Critical
results are durable artifacts; transient messages are never their sole copy.

Acknowledgement proves observation and classification only. Completion proves
the sender finished only its bounded work. Operational convergence requires
the declared decision artifact, required acknowledgements, dissent packet, and
stop/escalation disposition. It does not imply phase, source, acceptance, or
effect convergence.

Delivery must preserve the requirement-context decision ref, decision digest,
source-message digest, sender/receiver subjects, concern/context slices, and
semantic-context Gate disposition as typed references. The coordination
policy may budget or transport those references, but it must not merge slices,
rewrite terms, select a Context Map translation, impersonate a human Agent, or
open the semantic-context-fidelity Gate.

## Input Context Economics

Every participant receives a role-specific context capsule with an exact
digest and input budget. Full-context fan-out and raw transcript retention are
forbidden. Prefer immutable artifact-reference handoffs, bounded progressive
disclosure, compact recent deltas, and retrieval of deeper sources only when a
typed need occurs.

Keep reusable instructions, schemas, tools, and shared context in a stable
prefix, with request-specific material later. A cache receipt can reduce
provider cost or latency for an exact prefix; it does not reduce actual input
tokens and cannot prove task efficiency. Report input, cached-input, output,
message, artifact, and accepted-outcome joins separately. Any efficiency claim
requires an exact join from usage through the policy execution to an accepted
outcome and its baseline.

Compression is an evaluated transformation, not truncation. It must preserve
authority limits, stop conditions, material disagreement, unknowns, required
cross-domain contracts, and source references. A token budget cannot
compensate for semantic loss.

## Check

```sh
node artifacts/agent-loop/meta/agent-coordination-policy/scripts/check_agent_coordination_policy.cjs \
  artifacts/agent-loop/meta/agent-coordination-policy/examples/agent-coordination-policy.example.json

node --test \
  artifacts/agent-loop/meta/agent-coordination-policy/scripts/test_check_agent_coordination_policy.cjs
```

The checker validates the closed schema, participant and channel references,
topology-specific delivery rules, agreement invariants, context budgets,
privacy boundaries, and canonical digest. It is deterministic and report-only.

## Non-Authority Boundary

Every record has `status: report_only` and `authorityEffect: none`. Consensus,
quorum, consent, debate, negotiation, acknowledgement, worker completion,
checker success, cache hit, and artifact publication grant no ownership,
capability, phase readiness, reviewer qualification, acceptance, integration,
risk acceptance, or external-effect authority.

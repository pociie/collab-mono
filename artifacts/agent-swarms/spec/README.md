# Reusable Agent Swarm Specification

An Agent Swarm is a source-managed operation policy over one reusable Agent
Architecture. Its native descriptor is `swarm.json` under
`artifacts/agent-swarms/<domain>/<unit>/`.

The descriptor owns bounded role eligibility, qualification, dispatch,
concurrency, aggregation, dissent, stop, recovery, and per-resource settlement.
It references Agent profiles and Agent Architecture rather than copying their
responsibilities. It contains no live assignment, worker, session, credential,
provider handle, acceptance, or effect authority.

`agent-swarm/v2` retains the legacy `memberAgencyPolicy` compatibility shape.
Its planning, capability, and reassessment fields must not be copied into new
source because they conflate Agent subjectivity with Workflow, Loop, Tool
resolution, and adaptive-control responsibilities.

`agent-swarm/v3` uses `memberSubjectPolicy` only to preserve the selected
objective-bearing role identities, their Agency refs, self-direction, outcome
accountability, and the coordinator boundary. It does not embed Persona,
vocabulary, Context Map, or semantic-handoff policy. The
[Requirement Context Handoff Meta Loop](../../agent-loop/meta/requirement-context-handoff/contract.md)
and semantic-context-fidelity Gate apply at every actual member assignment,
handoff, contribution, and aggregation input. The same contract also applies
when no Swarm or coordination pattern exists and when the receiver is a human
Agent.

`topologyCompatibility` is the native, non-runtime discovery surface used by
Loop Architecture. It declares compatible execution modes and binds each
supported Workflow pattern to one coordination policy. Each binding also
declares the reusable agreement input: participants, required roles, decision
owner, approval threshold, veto roles, abstention, evidence, dissent, and
timeout disposition. Loop Architecture consumes that declaration through its
provider-neutral agreement algorithm; a provider adapter must not invent or
silently weaken it. Responsibility classes
must be an exact projection of the referenced Agent Architecture roles that the
coordinator and member policy can activate. Availability and qualification are
not stored here; a runtime discovery adapter must supply those observations.

A static Agent Architecture is not automatically an Agent Swarm. Extraction
requires an explicit coordination role, bounded membership, dispatch,
aggregation, stop, and settlement policy. Do not synthesize a swarm merely
from Agent count or from a generator-validator edge.

Research is not a special framework-owned worker mode. A reusable research
Swarm uses the same native descriptor and separates coordinator, local evidence
roles, conditional external scouting, synthesis, and independent validation.
The consuming Workflow still owns graph order, while Loop Architecture owns
only compatible pattern and coordination decisions.

The descriptor's `agreementPolicy` is not a claim of semantic truth, output
acceptance, ownership transfer, effect authority, or distributed replicated-log
consensus. It is a bounded collaboration policy for one selected Workflow
pattern. Runtime role decisions and evidence remain run-private observations.

Hierarchical Swarms may declare `memberPolicy.capacityEnvelope`. Its
`configuredAgentCeiling` is the reusable upper bound for the coordinator,
top-level members, and—when selected—nested Subject members. It is not a claim
that a provider currently exposes that many simultaneous slots. The runtime
supplies the separately observed effective capacity and, when it is smaller,
either rotates the declared logical lane roles without merging their identity
or holds as the descriptor requires. `maximumConcurrency` remains the
top-level member-dispatch bound; a work queue's claim concurrency is a third,
separate value.

`dispatchPolicy.unchangedFailureScope` narrows the identity over which an
unchanged failure may suppress another attempt. Use
`same_work_item_and_capability` when different queue items can have different
platform, verifier, credential, or provider requirements: settling one held
item must then leave other pending items claimable. The lane- or
population-revision scopes are appropriate only when evidence proves that the
failed precondition is shared by that whole scope. This policy never converts
one item's provider observation into another item's execution evidence.
Every Swarm therefore declares both `unchangedFailureScope` and
`sharedFailureScopeEvidenceRequired: true`; omitting either boundary is an
invalid reusable descriptor rather than a runtime default.

Validate every descriptor with:

```sh
node artifacts/agent-swarms/spec/scripts/check_agent_swarms.cjs
node --test artifacts/agent-swarms/spec/scripts/test_agent_swarms.cjs
```

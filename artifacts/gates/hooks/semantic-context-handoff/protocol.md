# Semantic Context Handoff Hook

## Purpose

Capture the timing and exact identities needed to evaluate semantic context
before another user, software Agent, or human Agent consumes a message. This
Hook is reusable without a selected coordination pattern, Agent Architecture,
Swarm, transport, or provider.

The semantic owner is the
[Requirement Context Handoff Meta Loop](../../../agent-loop/meta/requirement-context-handoff/contract.md).
Knowledge owners retain Bounded Context, Ubiquitous Language, vocabulary, and
Context Map meaning. The Hook neither interprets nor rewrites a message.

## Trigger

Invoke at the exact Gate attachment selected by a consuming Loop or Workflow:

- `before_evaluation` captures the proposed boundary, source-message digest,
  predecessor resolution, sender/receiver kinds, and candidate decision ref;
- `on_checkpoint` captures an exact receiver-produced projection, its bound
  resolution digest, alignment decision digest, rejection, or clarification
  request; and
- `after_evaluation` captures the Gate disposition and invalidation facts.

These points apply equally to request ingress, direct Agent messages,
assignment, handoff, contribution, aggregation, software-Agent to human-Agent
HITL interaction, human-Agent response, reassessment, and final response.

## Procedure

1. Verify the exact Gate binding, attachment ID, semantic-boundary ID, source
   message digest, resolution ref/digest, receiver-projection ref, alignment
   decision ref/digest, participant kinds, and idempotency key.
2. Capture only opaque refs, digests, checkpoint kind, disposition, and
   unresolved fact refs.
3. Emit one immutable receipt with `authorityEffect: none`.
4. Hold the bound Gate evaluation when a required receipt cannot be produced.

The runtime adapter must not send or suppress a message, manufacture or rewrite
the receiver projection, claim that the receiver understood it, impersonate a
human Agent, choose a Context Map translation, resolve the Gate, or mutate a
task.

## Receipt

`semantic-context-handoff-hook-receipt/v1` records boundary ref, source and
target subject kinds/refs, source message digest, requirement-context decision
ref/digest, receiver-projection ref, receiver-alignment decision ref/digest,
checkpoint, observed receiver acknowledgement, Gate disposition, unresolved
refs, idempotency key, and authority effect.

Receipt presence proves only that the declared checkpoint was captured. It is
not message delivery, receiver understanding, semantic acceptance, ownership
transfer, human authority, execution admission, or settlement.

## Guardrails

- no raw message, prompt, transcript, private reasoning, personal data,
  credential, or runtime handle;
- no equal-spelling or same-Agent-role inference about domain meaning;
- no automatic route-to-HITL; a human Agent is an explicitly selected target
  subject using this same contract; and
- no Gate, acceptance, authority, activation, integration, or effect decision.

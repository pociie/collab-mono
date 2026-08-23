# Agent Coordination Policy Governance Structure

## Purpose

This reusable report-only loop turns an already accepted workflow candidate
into a reviewable communication, agreement, deadlock, escalation, and input-
context policy. It reuses existing responsibility profiles and emits no agent,
Task, message, source, phase, acceptance, integration, or provider effect.

## Placement In The Architecture

The loop runs after six-mode pre-routing and before a material multi-agent
execution is activated. It complements, and does not replace:

- `workflow-pattern-execution`, which owns operation of an accepted workflow
  pattern;
- `agent-review`, which owns review-mode and reviewer-lens semantics;
- work-coordination graphs, which own durable work dependencies;
- prompt engineering, which owns instruction and evaluation contracts;
- human-decision and engineering gates, which own their bounded decisions;
- runtime adapters, which own actual delivery and readback.

The six workflow patterns answer “how work depends.” This loop answers “how
participants exchange bounded information and close one operational decision.”

## Reusable Composition

| Responsibility       | Preferred existing profile       | Use                                                                      |
| -------------------- | -------------------------------- | ------------------------------------------------------------------------ |
| coordination owner   | `work-orchestration-coordinator` | inventory, routing, lossless synthesis, escalation                       |
| context curator      | `context-curator`                | role capsule selection and typed missing context                         |
| bounded producer     | `bounded-source-implementer`     | candidate or artifact creation only when a later execution authorizes it |
| semantic validator   | `quality-reviewer`               | policy/candidate validation without mutation                             |
| provenance validator | `source-evidence-reviewer`       | evidence directness, independence and limitations                        |
| integration owner    | `bounded-integration-owner`      | later accepted handoff only; never policy acceptance                     |

Do not instantiate every role by default. The report-only policy author may
perform local deterministic construction when the target is clear. A real
multi-agent execution selects only the roles needed by the accepted workflow.

## Phases

### 0. Freeze Inputs

Bind objective revision, executable phase revision, pre-route resolution,
workflow candidate, pattern execution contract, governing authority refs, and
current execution-surface capability. Material drift invalidates the policy.

### 1. Inventory Reuse And Gaps

Inventory exact-purpose Loops, Agents, Skills, Knowledge and tool profiles.
Record selected and excluded refs with reasons. A missing responsibility is a
typed gap; it does not automatically justify a dynamic agent.

### 2. Classify Interaction

For each boundary, record sender, recipient, payload, durability, ordering,
acknowledgement, idempotency, deadline, and whether a durable artifact is the
source of the critical result. Then select the smallest topology from the
coordination catalog.

### 3. Select Agreement

First ask whether agreement is required. If it is, classify the decision as
compatibility, qualified panel, consent, evidence conflict, owner advice,
revision negotiation, or human mediation. Bind eligible participants,
decision owner, missing/abstention/tie behavior, dissent retention, rounds,
and the decision artifact. Agreement never supplies acceptance authority.

### 4. Engineer Context Economics

Build one exact, role-specific context capsule per model participant. Keep the
common static prefix stable, send immutable artifact references, cap context
units, evidence artifacts and message bytes, and retain no raw transcript or
private reasoning. Cache benefits and actual input-token reduction remain
separate observations.

### 5. Validate And Return

Run the package checker and adversarial fixtures. Return the immutable policy,
selection rationale, limitations, typed unknowns, and validation receipt to
the external execution owner. Any execution, human decision, phase change, or
source delivery is a separate operation.

## Failure And Replan

- Missing participant, payload, capability, authority, decision owner, or
  deadline stops activation.
- Unknown delivery fences dependent fan-in.
- A repeated disagreement fingerprint after the bounded round limit escalates
  or replans; it does not create another equivalent debate round.
- A stale objective, phase, pattern, context, source, or owner digest
  invalidates the policy.
- Semantic disagreement remains dissent or evidence conflict; it is never
  flattened into a majority narrative.

## Observability

Observe policy validation, message send/ack/duplicate/stale/unknown outcomes,
payload bytes, context input and cached-input tokens, output tokens, context
requests, decision rounds, dissent, timeouts, escalations, fan-in wait, accepted
outcome and convergence. Report both numerator/denominator and exact join
coverage. Compare against the smallest viable baseline; never sum nested and
root totals as one total.

## Non-Authority Boundary

This loop is report-only. A valid policy does not create participants, deliver
messages, approve a proposal, qualify a reviewer, accept a decision, integrate
source, advance a phase, accept risk, or perform an external effect.

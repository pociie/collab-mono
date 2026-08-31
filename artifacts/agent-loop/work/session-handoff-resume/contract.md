# Session Handoff And Resume Contract

## Purpose

This contract turns a Resume Capsule into an explicit transfer from one work
session to a new session. A capsule is not merely a summary and does not grant
the receiver permission to continue. The complete protocol is:

```text
checkpoint -> seal -> offer -> accept or reject -> transfer -> revalidate -> resume
```

It specializes the checkpoint, ownership, lifecycle, and recovery contracts
without depending on one AI provider, chat product, repository host, or Orca.
Provider and control-plane identifiers are evidence references, not canonical
session identity or authority.

This ownership/session protocol does not own message meaning. Before the
target Agent consumes a capsule or a clarification/acceptance response, invoke
the pattern-independent
[Requirement Context Handoff Meta Loop](../../meta/requirement-context-handoff/contract.md)
and its semantic-context-fidelity Gate. The session acceptance digest and the
semantic-context decision digest remain separately typed: accepting meaning
does not transfer claims, and accepting a capsule does not prove that concern
or Bounded Context meaning was preserved.

## Aggregate And Authority Boundary

The handoff aggregate is identified by `handoffId` and consists of an immutable
sealed capsule plus append-only acceptance and resume records. The source
session remains the owner until an acceptance bound to the exact capsule digest
has been recorded and every declared claim has been released, transferred, or
reacquired according to its disposition.

The following events are distinct and never imply one another:

- semantic context resolved and acknowledged by the target Agent;
- capsule sealed;
- capsule offered;
- target session accepted;
- source claim released or transfer authorized;
- target claim reacquired;
- external control plane reconciled;
- target run and recovery epoch recorded;
- dispatch resumed.

A message delivery, terminal start, provider continuation token, task status,
worker completion, commit, or projection update is evidence only.

## Capsule Contract

A sealed capsule records:

- schema version, handoff id, mode, state, seal time, expiry, and purpose;
- source session, run, recovery epoch, coordinator, workspace, and source
  revision refs;
- intended target constraints without requiring the future session id;
- checkpoint ref, canonical event offset, session and projection revisions,
  state digest, and freshness precondition digest;
- settled outputs and validations that must not be repeated;
- pending tasks and attempts, blockers, human gates, next actions, and stop
  conditions;
- exact ownership claims and their `release_on_acceptance`,
  `transfer_on_acceptance`, or `target_reacquire` disposition;
- budget, cost, execution-mode, capability, evidence-policy, and continuation
  refs when relevant;
- optional external control-plane refs marked non-authoritative;
- managed content-evidence refs and retention metadata.

The capsule digest is computed over the canonical serialized capsule and is
stored by acceptance and resume records, not recursively inside the capsule.
Changing any capsule field requires a new sealed revision and digest.

## Persisted Narrative And Reasoning Evidence

The engineering contract may persist the following when the source system
actually exposes it:

- free-form reason;
- natural-language rationale;
- raw prompt;
- provider-exposed chain-of-thought or reasoning trace;
- provider-exposed internal-judgment summary;
- narrative lifecycle payload.

These values are stored as managed, immutable content objects and referenced
from `contentEvidenceRefs`; they are not inlined into every lifecycle record or
resume prompt. Each record declares classification, availability, digest,
access policy, and retention policy. `captured` requires an immutable content
ref and digest. `not_exposed`, `redacted`, and `unavailable` record only that
status and must not invent content. A runtime must never claim to have captured
hidden provider reasoning that the provider did not expose.

## Acceptance Contract

The target session accepts or rejects one exact capsule digest. Acceptance
records the target session, run, recovery epoch, coordinator, observed
checkpoint and freshness values, accepted claim refs, human decisions, and
time. The source and target session refs must differ.

Acceptance fails closed when:

- the capsule is expired, changed, superseded, or not sealed/offered;
- the digest, canonical cursor, state digest, source revision, workspace, or
  target constraint differs;
- lifecycle evidence is missing or contradictory;
- a required human gate is unresolved;
- any claim lacks an accepted disposition;
- the target cannot acquire its exact claims;
- the target would rely on provider-local continuation as authority.

Rejection uses closed reason codes and may request a freshly sealed capsule.
It does not mutate the source session or partially transfer ownership.

## Resume Plan And Retry Lineage

Resume planning is read-only. A ready plan binds the accepted capsule digest to
one target session and a strictly newer recovery epoch. It preserves completed,
accepted work and creates a new attempt for unfinished work:

- logical task identity remains stable;
- a new target attempt records `retryOfAttemptRef`;
- a settled task cannot be scheduled again;
- unknown external outcomes are reconciled before retry;
- duplicated delivery or acceptance is idempotent by handoff id and digest.

The ordered resume operations are:

1. verify capsule digest;
2. revalidate freshness;
3. reconcile canonical facts and projection;
4. release source claims or verify transfer authorization;
5. reacquire exact target claims;
6. reconcile external control-plane evidence;
7. record the target run and recovery epoch;
8. resume dispatch.

The last operation is forbidden unless every preceding operation has a durable
passing receipt. A changed precondition creates a blocked plan or a new capsule;
it never widens the accepted scope.

## Handoff Modes

- `full_ownership_transfer`: the new session becomes the coordinator and the
  old session stops work after transfer settlement. This is the default for a
  new chat session.
- `supervised_continuation`: a parent coordinator remains responsible and the
  new session operates as a bounded assignment. Structured task and dispatch
  lifecycle obligations still apply.

The mode changes monitoring responsibility, not safety, authority, freshness,
or ownership rules.

## Provider And Orca Independence

Canonical identifiers are session, handoff, checkpoint, task, attempt, claim,
and recovery-epoch refs. Adapters may attach provider session ids, continuation
hints, Orca Run/Task/Dispatch ids, terminal ids, or other control-plane refs.
Every such ref is non-authoritative and must be reconciled with canonical
lifecycle facts before resume.

For Orca, a full ownership transfer may create a new worktree/chat session;
supervised continuation may use a Run/Task/Dispatch. Neither path changes the
contract, and `worker_done` never substitutes for handoff acceptance.

## State Machine

Allowed state progressions are:

```text
draft -> sealed -> offered -> accepted -> transferring -> resumed
                         \-> rejected
draft|sealed|offered -> superseded|expired|abandoned
accepted|transferring -> blocked
```

Terminal and exceptional states are append-only facts. Recovery creates a new
revision or epoch; it does not rewrite the prior outcome.

## Fitness And Promotion

The schemas and checker begin report-only. Promotion to a hard gate requires
fixture coverage for digest tampering, stale state, partial claim transfer,
lifecycle divergence, duplicate delivery, retry duplication, unresolved human
gates, provider changes, and external outcome uncertainty, followed by an
explicit owner and migration decision.

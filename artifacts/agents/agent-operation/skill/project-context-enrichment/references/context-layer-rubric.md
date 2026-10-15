# Context Layer Separation Rubric

Use this rubric when an enrichment packet, dynamic Artifact, or cross-session
notice contains concrete run wording. Its purpose is to preserve the useful
specificity of an execution binding without presenting that wording as a
reusable architecture rule.

## Layers

Classify every material clause into exactly one layer:

| Layer               | Owns                                                  | Typical content                                                                                                                 | Must not become                                                                |
| ------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `framework_context` | stable reusable source and its native owner           | responsibility boundary, typed invariant, admissible specialization points, failure and reassessment rule                       | one task's path, digest, revision label, actor, status, or delivery command    |
| `execution_binding` | one revision-bound work/run Artifact or runtime owner | exact predecessor, source refs and digests, assigned scope, current constraints, validation target, checkpoint and invalidation | a silent edit to reusable source or authority implied from repository presence |
| `delivery_notice`   | one addressed session or consumer                     | what to read, what remains unchanged, when to reassess, and what successor may be proposed                                      | activation, adoption, acceptance, publication, settlement, or role transfer    |

A clause that mixes layers is not ready. Split the stable rule from its exact
binding values and from the message that delivers them.

Concrete names are not defects by themselves. They are required in an exact
binding and often useful in a delivery notice. The defect is placing them in
the wrong owner or allowing them to define reusable meaning.

## Contextual-Literal Signals

Treat these as signals that a clause may belong below the framework layer:

- a work, bundle, branch, session, terminal, Agent, or role instance name;
- a version label such as `v1`, an exact digest, filename, local path, or
  source-freeze reference;
- current-state wording such as `pending`, `already frozen`, `do not create`,
  or `continue from this checkpoint`;
- a recipient-specific command, delivery target, or statement that the
  recipient is or is not adopted into the current work;
- a correction that preserves one predecessor and changes only a future
  successor.

Do not delete such details mechanically. Move or retain them in their native
execution binding or delivery notice and keep the framework rule portable.

## Non-Compensatory Criteria

Every applicable criterion must pass. More explanatory value cannot compensate
for a failed owner, authority, or predecessor-preservation criterion.

1. `native_owner_and_layer`
   - The clause names one layer and its native owner.
   - Failure disposition: `hold_for_owner_resolution`.
2. `portable_framework_statement`
   - A framework clause still has the same meaning after replacing every
     project, artifact, revision, actor, and provider name, and it applies to at
     least two materially unrelated contexts.
   - Failure disposition: `retain_as_execution_context` or
     `split_mixed_clause`.
3. `typed_specialization`
   - Variable values enter through explicit refs, digests, fields, or runtime
     narrowing instead of being embedded in the reusable rule body.
   - Failure disposition: `split_mixed_clause`.
4. `monotonic_narrowing`
   - A later layer preserves inherited objective, non-goals, authority ceiling,
     ownership, validation, and lifecycle boundaries; it may only narrow them.
   - Failure disposition: `reject_widening`.
5. `predecessor_and_successor_integrity`
   - An immutable or accepted predecessor is not rewritten. Changed guidance
     is a linked successor proposal applied at the declared natural checkpoint.
   - Failure disposition: `preserve_predecessor_and_hold_successor`.
6. `authority_and_lifecycle_non_effect`
   - The text does not imply activation, adoption, assignment, acceptance,
     publication, integration, settlement, or other authority effect unless the
     native owner supplies a separate receipt.
   - Failure disposition: `reject_implied_effect`.
7. `evidence_and_freshness`
   - Exact refs and digests are current for the binding, unknowns or mismatches
     are preserved, and material drift triggers reassessment rather than
     improvised repair.
   - Failure disposition: `hold_for_reassessment`.
8. `addressed_delivery`
   - A delivery notice identifies the intended consumer, the reference to
     consult, the next checkpoint, and explicit unchanged state. It neither
     broadens the recipient's role nor requires immediate mid-step mutation.
   - Failure disposition: `revise_notice`.

## Dispositions

Return one disposition per clause:

- `admit_framework_context`;
- `retain_execution_binding`;
- `retain_delivery_notice`;
- `split_mixed_clause`;
- `hold_for_owner_resolution`;
- `hold_for_reassessment`;
- `reject_widening`;
- `reject_implied_effect`.

For `split_mixed_clause`, retain a three-part record:

1. the portable invariant or rubric criterion;
2. the exact execution values that specialize it; and
3. the addressed notice that tells a consumer when to use the binding.

## Successor-Only Delivery

When a correction says the current binding must remain unchanged, treat that as
a protected execution fact. Do not edit the predecessor or force an in-flight
consumer to reinterpret it. At the consumer's next natural checkpoint, deliver
a successor proposal containing:

- predecessor ref and digest;
- proposed successor ref or bounded change summary;
- the portable framework criterion that motivated the change;
- the exact fields whose interpretation changes;
- the states and authorities that remain unchanged;
- invalidation and mismatch handling; and
- `authorityEffect: none` unless a separate native receipt says otherwise.

The notice is processed when it is addressed and acknowledged. Delivery alone
does not prove adoption or change any lifecycle state.

## Validation Record

Record:

- clause id, original layer, selected layer, and native owner;
- contextual-literal signals found;
- each criterion result with evidence refs and unresolved facts;
- final disposition;
- predecessor and successor refs when applicable;
- unchanged role, authority, validation, acceptance, publication, and
  settlement states; and
- validator identity and limitations.

The rubric is report-only. It improves context placement and delivery quality;
it does not accept a claim, revise a binding, activate an Agent, or authorize an
effect.

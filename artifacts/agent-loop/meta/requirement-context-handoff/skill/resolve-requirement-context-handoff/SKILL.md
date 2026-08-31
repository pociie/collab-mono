---
name: resolve-requirement-context-handoff
description: Resolve typed requirement meaning and bounded-context language before a user, software-Agent, or human-Agent message is consumed across a semantic boundary.
---

# Resolve Requirement Context Handoff

Use this Skill for message-to-working-context boundaries, including direct
Agent messages and HITL handoffs. It is independent of coordination pattern.

Read `../../contract.md` and the selected Knowledge-owned vocabulary and
Context Map. Keep raw messages and private reasoning runtime-private.

1. Bind the source message ref/digest, predecessor resolution, boundary, and
   sender/receiver subject kinds.
2. Extract source-ordinal typed candidates for objective, outcome, constraint,
   non-goal, quality, acceptance, evidence, assumption, unknown, and question.
3. Bind each material statement to one concern, Bounded Context, vocabulary
   revision, term, meaning, and protected excluded meanings.
4. For a different target context, name the Context Map relationship,
   translation kind, meaning evidence, and loss class. Never infer identity
   from equal spelling.
5. Run the deterministic resolver and preserve all findings. Do not repair a
   held result by deleting unknowns, conflicts, exclusions, or corrections.
6. Have the exact receiver produce a projection bound to the resolution digest:
   one interpretation per statement plus preserved excluded meanings,
   uncertainty/rejection, and intended next-action refs. A transport or sender
   must not manufacture this projection.
7. Run `receiver-understanding-alignment`. Treat statement omission, meaning or
   Bounded Context drift, excluded-meaning loss, and next-action mismatch as
   separate non-compensatory findings. Request only exact unresolved refs.
8. Bound clarification rounds and stop an unchanged unresolved fingerprint.
   Evaluate the semantic-context-fidelity Gate against the resulting alignment
   digest; a scalar acknowledgement or delivery receipt is insufficient.

Return the resolution decision, receiver-alignment decision, Gate disposition,
Hook receipt refs, limitations, and the next context source or meaning owner
needed. Do not send messages, impersonate a human Agent, rewrite a receiver
projection, grant authority, accept output, or perform effects.

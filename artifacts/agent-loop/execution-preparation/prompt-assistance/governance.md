# Prompt Assistance Governance

## Ownership

This Loop owns one lean, reference-only instruction envelope. Instruction
sources, objective, selected mode, context, working memory, tool candidate,
evaluation, and downstream execution remain separately owned inputs.

The Loop must not store a prompt body, transcript, private reasoning, secret,
runtime handle, provider command, or model/tool/effect decision.

## Decision Order

1. Join exact objective, mode, context, memory, tool, and evaluation revisions.
2. State the outcome and constraints directly before adding a method.
3. Add a prompting method only for a named failure mode and activation signal.
4. Bind instruction layers in explicit precedence order without copying bodies.
5. Bind output shape, evaluation, budget, retry, stop, privacy, and downstream
   owner refs.
6. Independently evaluate completeness, boundedness, conflict handling,
   privacy, and non-authority.
7. Emit an eligible, incomplete, incompatible, superseded, or held envelope.

## Guardrails

- More method layers are not presumed better.
- Instruction conflict is preserved and routed; a lower layer never widens a
  higher-layer boundary.
- Retry is finite and tied to changed external validation evidence.
- The envelope references context, memory, and tool outputs; it does not embed
  or re-own them.
- Objective, mode, context, memory, tool, evaluation, or instruction-source
  changes invalidate the envelope.

The functional policy, operating Skill, Gate, requirement, and `loop.yaml` in
this unit are the complete native owner set for this responsibility.

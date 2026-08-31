---
name: prepare-instruction-envelope
description: Build or validate a lean, reference-only instruction envelope from resolved objective, mode, context, memory, tool, and evaluation inputs. Use before handing prepared instructions to an execution owner.
---

# Prepare Instruction Envelope

Read `../../governance.md`,
`../../requirements/prompt-assistance.requirement.json`, and
`../../policy/instruction-envelope.policy.json` before composing an envelope.

## Procedure

1. Freeze the objective, mode, context, working-memory, tool-binding,
   evaluation, and instruction-source revisions.
2. State the intended outcome, output contract, non-scope, constraints,
   evaluation, budget, retry, stop, privacy, and downstream owner as refs.
3. Start with direct instructions. Add a prompting method only when a named
   failure mode and activation signal justify its cost and complexity.
4. Order framework, reusable profile, Loop specialization, knowledge, task,
   and runtime-narrowing refs without copying their bodies. Preserve conflicts
   and prevent lower-layer widening.
5. Produce only `instruction-envelope/v2`; do not materialize a prompt, select
   a model or tool, invoke a capability, or grant authority.
6. Freeze the envelope and hand it to the independent validator and
   prompt-envelope-completeness Gate.

Stop on revision mismatch, unresolved instruction conflict, missing evaluation
or stop boundary, privacy leakage, unbounded method layering, or a repeated
rejected fingerprint.

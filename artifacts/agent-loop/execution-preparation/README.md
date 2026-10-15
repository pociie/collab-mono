# Execution Preparation Loops

This domain groups the independently reusable functional Loops needed to
prepare one bounded AI execution:

1. `context-resolution` selects a provenance-bound context projection;
2. `working-memory` binds runtime-private working memory and checkpoints;
3. `plugin-capability-resolution` decides exact-package use, bounded Plugin
   discovery, or direct native-capability use without creating a binding;
4. `tool-capability-resolution` produces a least-capability tool binding
   candidate without granting use or effects;
5. `prompt-assistance` produces a reference-only instruction envelope without
   storing prompt text or private reasoning.

Each unit owns its requirement, governance, functional policies, repeatable
Skill, ports, local lifecycle, role specialization, Gate bindings, failure
handling, invalidation, and settlement. Schemas, examples, and deterministic
checkers needed only by one concern are co-located with that Loop. The default
ordering and fan-in are owned by `artifacts/workflows/execution-preparation/**`.

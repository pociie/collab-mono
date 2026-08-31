# Prompt Assistance Loop

## Purpose

This Loop owns `prompt-engineering-contract/v1`, the provider-neutral,
report-only record
for material model instructions used by a reusable component, generated loop,
dynamic agent, coordinator, or validator. It binds instruction sources,
method-selection evidence, context, tools, evaluation, stopping, privacy, and
external deterministic controls without storing the prompt itself.

The contract is an interface and quality decision, not a prompt, runtime
assignment, model selection, capability grant, approval, or acceptance receipt.

## Native Loop Layout

```text
prompt-assistance/
  README.md
  schemas/prompt-engineering-contract.schema.json
  examples/prompt-engineering-contract.example.json
  scripts/check_prompt_engineering_contract.py
  scripts/test_check_prompt_engineering_contract.py
```

## Lifecycle

1. Resolve the consumer objective, risk, authority ceiling, Knowledge
   Projection, output/evidence contract, and exact runtime boundary.
2. Start with `direct_zero_shot`; add a method only for a named failure class
   and activation evidence.
3. Bind ordered instruction layers by reference and digest. Later layers may
   specialize or narrow, never widen.
4. Declare context, tool/effect, evaluation, privacy, retry, and stop controls.
5. Validate and digest the exact contract before materializing instructions in
   runtime-private storage.
6. Evaluate the exact contract/model/context/tool candidate against its
   baseline, typical, edge, and adversarial cases.
7. Revise once for a changed failure fingerprint; stop, replan, or ask the
   authorized owner when the fingerprint repeats.

## Required Invariants

- `authorityEffect` is `none`.
- Instruction layers begin with framework authority, contain one task
  objective, end with runtime narrowing, and cannot widen authority.
- A dynamic agent includes responsibility-profile and Knowledge Projection
  layers before consumer specialization.
- Contract fields contain refs, digests, decisions, and budgets rather than
  prompt bodies, messages, transcripts, private reasoning, credentials, or
  absolute local paths.
- Every selected method has activation evidence, a budget, failure-mode refs,
  mitigation refs, and method-specific prerequisites.
- Tools use explicit capability/effect/target/precheck/receipt refs; uncertain
  effects route to reread then stop.
- Evaluation binds candidate, dataset, evaluator, baseline, case classes,
  multidimensional metrics, non-compensatory failures, and human calibration.
- Tool calls, waits per fingerprint, compactions, revisions, sampling, search,
  and retry are finite and bounded.
- Integrity is canonical SHA-256 with `integrity.digest` omitted.

## Method Selection

The schema and checker define the closed supported method IDs. The functional
policy requires activation evidence, prerequisites, bounded cost, failure
classes, and removal conditions. A method ID is not proof that the technique is
implemented or effective; no method membership catalog is used.

High-cost methods are conditional:

- `self_consistency` needs multiple samples, an aggregator, and disagreement
  routing;
- `external_feedback_revision` needs grounded feedback and no more than two
  revisions for one fingerprint;
- `bounded_tree_search` needs branch/depth limits and an evaluator;
- `automatic_prompt_optimization` needs a baseline, train/held-out/adversarial
  datasets, an iteration limit, and rollback;
- `tool_grounded_action` needs exact effect and reconciliation controls.

## Dynamic Agent And Loop Binding

A dynamic-agent blueprint remains the owner of coverage gap, inherited
responsibility, authority, persona, knowledge use, capabilities, output,
validator, and lifecycle. After those are resolved, its instruction source
chain references a validated prompt contract. The prompt contract cannot widen
the blueprint.

A generated loop binds one contract per materially distinct model-backed
consumer or stage. It should not duplicate the complete roadmap or history in
each contract. Use a small Knowledge Projection and exact stage objective.

After the caller resolves the exact six-mode decision, new consumers should
use the additive [Mode Reasoning Assistance Contract](../../meta/mode-aware-prompt-assistance/contract.md).
It binds that mode's observable reasoning obligations, purpose-bound context,
non-compensatory rubric layers, and advisory reasoning-budget class before
runtime-private materialization. The older
[Prompt How-Context Loop Contract](../../meta/prompt-how-context-enrichment/contract.md) remains
readable as a compatibility source for its eight context facets, but it cannot
manufacture a selected-mode profile or complete the new envelope. None of
these contracts stores prompt bodies or private reasoning, selects the
six-mode route, or turns an assessment into execution authority.

## Validation

```sh
python3 artifacts/agent-loop/execution-preparation/prompt-assistance/scripts/check_prompt_engineering_contract.py \
  artifacts/agent-loop/execution-preparation/prompt-assistance/examples/prompt-engineering-contract.example.json

python3 artifacts/agent-loop/execution-preparation/prompt-assistance/scripts/test_check_prompt_engineering_contract.py
```

The checker proves declared shape and deterministic local invariants only. It
cannot prove instruction quality, factual truth, source applicability, model
competence, tool success, task completion, or runtime enforcement.

## Governance Fitness

- Framework: knowledge, AI execution, agent composition, tool integration,
  source-control, lifecycle, and privacy governance.
- Loop owner: prompt-assistance publication owner.
- Run owner: consumer owner materializes runtime-private instructions and
  evidence.
- Control strength: strict schema/checker for tracked candidates; report-only
  workflow adoption.
- Promotion: representative pilots, false-positive/negative review, runtime
  parity, rollback, owner acceptance, and a separate lifecycle transition.
- Waiver: explicit owner, exact contract revision, reason, expiry, compensating
  evaluation, and no authority/privacy exception.

## Related Governance

- [Prompt Design And Quality Engineering](../../../knowledge/ai/prompt-design-and-quality-engineering.md)
- [Knowledge Governance](../../../knowledge/governance/knowledge-governance.md)
- [AI Execution Governance](../ai-execution-governance.md)
- [Dynamic Agent Composition Contract](../../../agents/spec/dynamic-agent-composition/contract.md)
- [Tool Adapter Contract](../tool-capability-resolution/tool-adapter/contract.md)
- [Runtime Operation Convergence Contract](../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
- [Prompt How-Context Loop Contract](../../meta/prompt-how-context-enrichment/contract.md)
- [Mode Reasoning Assistance Contract](../../meta/mode-aware-prompt-assistance/contract.md)

## Adoption And Compatibility

Version 1 is additive. Existing loops and dynamic-agent blueprints remain
valid. Consumers adopt it by reference; prompt material remains private. A
future mandatory field or runtime hard gate requires a new schema version,
migration evidence, and explicit owner acceptance.

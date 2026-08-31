# Dynamic Loop Composition Contract

## Purpose

This report-only package defines `dynamic-loop-blueprint/v1`, the
provider-neutral record used when no registered loop, or bounded composition of
registered loops, covers one task workflow.

The blueprint is not a reusable loop package, runtime assignment, Dispatch, or
authority grant. It records reuse resolution, a finite phase DAG, selected
reusable agents and optional dynamic-agent blueprints, narrowed authority,
worktree placement, material instruction contracts, independent validation,
termination bounds, expiry, and promotion disposition.

Version 1 `patternStack` accepts exactly the closed canonical kernel IDs plus
the compatibility aliases in
`vocabularies/pattern-alias-resolution.json`. Canonical IDs pass through
unchanged with no composition modifier; historical aliases resolve to one
canonical kernel plus explicit composition modifiers. The schema enum must
equal the union of the current kernel-registry IDs and alias-registry keys, so
it admits neither arbitrary IDs nor a registry entry that the schema rejects.
The alias vocabulary is trusted only when its
`kernelRegistryRef` exactly equals the repository-relative canonical kernel
registry path; traversal and unrelated registry refs fail both schema and
semantic checking rather than influencing resolution. An unknown alias or
target fails validation, so no validated blueprint remains untranslatable to
workflow-pattern execution.
Provider and execution-strategy identities are never aliases or kernels.

## Lifecycle

1. Resolve the active objective, phase, risk, outputs, authority, and current
   reusable loop/agent catalogs.
2. Reuse a covered loop. Compose partial coverage when outputs and ownership
   stay distinct.
3. Create a blueprint only for the remaining named workflow gap.
4. Bind a finite phase DAG, pattern stack, agent composition, worktree policy,
   prompt-engineering contract refs, independent validator, and stop bounds.
5. Validate the exact blueprint before materializing any assignment.
6. Store the sanitized blueprint in a `.collab/artifacts/**` bundle and mutable
   assignment/claim state in `.collab/memory/**`.
7. Expire it after the task and evaluate promotion separately through the
   composition improvement review.

## Required Invariants

- `authorityEffect` is `none`.
- No considered loop is `covered`; covered loops must be reused.
- Phase IDs are unique, every dependency resolves, and the graph is acyclic.
- Phase and total-attempt bounds are finite and internally consistent.
- At least one reusable or dynamic agent binding is selected.
- Raw prompts are never retained; model-backed work binds at least one
  `prompt-engineering-contract/v1` reference.
- Validator and author identities are distinct and validation is independent.
- Dynamic agent refs cannot masquerade as reusable project profile paths.
- Lifecycle mode is `ephemeral` and promotion is never automatic.
- Integrity uses canonical SHA-256 with `blueprintDigest` omitted.

## Role Separation

The blueprint author declares the unresolved workflow gap and bounded phase
graph; reusable loop and agent owners retain their published contracts; the
independent validator checks the exact blueprint without authoring it; and the
runtime assignment owner separately decides whether a validated blueprint may
be materialized. Promotion remains owned by a later composition review and
cannot be inferred from validation or runtime use.

## Guaranteed Local References And Discovered Evidence

The schema, alias vocabulary, example, checker, tests, and related governance
links in this package are guaranteed local references. The active request,
available loops and agents, worktree state, capability evidence, assignments,
outputs, and runtime receipts are discovered evidence supplied per use; they
are not required package files or proof that the blueprint executed.

## Governance And Guardrail Separation

Framework governance owns authority, composition, lifecycle, privacy, and
promotion policy. This package's schema and deterministic checker are
report-only guardrails: they reject malformed or internally inconsistent
blueprints but do not grant capabilities, dispatch work, accept output, or
promote a composition.

## Usage

```sh
node artifacts/agent-loop/spec/dynamic-loop-composition/scripts/check_dynamic_loop_blueprint.cjs \
  --pretty artifacts/agent-loop/spec/dynamic-loop-composition/examples/dynamic-loop-blueprint.example.json

node --test \
  artifacts/agent-loop/spec/dynamic-loop-composition/scripts/test_check_dynamic_loop_blueprint.cjs
```

The checker proves schema and deterministic local invariants only. It does not
prove that the gap is real, a model is competent, a worktree is available, an
assignment was dispatched, output is correct, or promotion is accepted.

## Related Governance

- [Loop Composition Guide](../../work/workflow-pattern-execution/skill/loop-operation/references/loop-composition-guide.md)
- [Agent Composition Governance](../../../agents/spec/agent-composition-governance.md)
- [Runtime Artifact Governance](../../../loop-architecture/spec/runtime-artifact-governance.md)
- [Dynamic Agent Composition Contract](../../../agents/spec/dynamic-agent-composition/contract.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [Runtime Artifact Bundle Contract](../runtime-artifact-bundle/contract.md)

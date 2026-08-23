# Loop Scope Hierarchy Contract

## Purpose

`loop-scope-hierarchy-contract/v1` classifies reusable loops as `framework`,
`team`, or `personal` without treating one runtime execution as a reusable
scope. It binds parent policy, narrowing, authority and budget ceilings,
escalation, sanitized feedback, and reusable component references before a
loop is selected for a workflow.

The contract is report-only. A valid binding does not select an execution
mode, assign an agent, grant a tool, approve an MCP server, admit an
instruction, accept output, promote a component, or activate a successor.

## Canonical Hierarchy

```text
framework loop
  -> team loop
       -> personal loop
            -> runtime instance (not a reusable scope)
```

- A framework loop owns common vocabulary, contracts, compatibility, and
  promotion rules. It does not own team priorities or personal/runtime state.
- A team loop owns one durable context or workstream specialization. It may
  narrow framework policy and bind team agents, skills, tools, MCP policy, and
  quality gates.
- A personal loop is a source-managed, identity-free template selected by a
  user. The live selection and preferences remain under
  `.collab/memory/configuration/` and may only narrow parent policy.
- A runtime instance owns current assignments, claims, checkpoints, live
  handles, and state under `.collab/memory/**`. Sanitized immutable output may
  be placed under `.collab/artifacts/**`; neither location is reusable source.

`individual governance` for one current worker run remains a runtime concern.
It is not a synonym for a durable personal loop template.

## Package Layout

```text
loop-scope-hierarchy-contract/
  README.md
  schemas/
    loop-scope-binding.schema.json
    loop-scope-registry.schema.json
  vocabularies/
    loop-scope-catalog.json
    loop-component-reuse-catalog.json
    loop-scope-registry.json
  examples/
    framework-workflow-pattern-execution.example.json
    team-visual-parity-remediation.example.json
    personal-engineering-loop-template.example.json
  scripts/
    check_loop_scope_hierarchy.py
    test_check_loop_scope_hierarchy.py
```

## Binding Model

`loop-scope-binding/v1` keeps the following decisions separate:

1. `subject` identifies a registered loop or a source-managed scope template;
2. `scope` identifies the reusable hierarchy layer and its parent;
3. `owner` identifies framework stewardship, durable team stewardship, or a
   user-selected template boundary;
4. `inheritance` names exact policies and the fields a child may narrow;
5. `ceilings` binds authority, budget, privacy, and retention ceilings;
6. `hierarchy` binds parent/composed loops and an escalation target;
7. `feedback` permits only sanitized aggregate upward signals;
8. `runtime` separates source selection from mutable execution state; and
9. `componentBindings` classifies reusable agents, patterns, skills, tools,
   MCP bindings, context projections, and memory policies.

Framework bindings have no parent. Team bindings require a framework parent.
Personal bindings normally require a team parent. A framework parent is
permitted only with the typed `no_team_context_selected` exception; it does
not infer that a team is absent or grant a wider policy.

## Configuration Crosswalk

| Scope       | Configuration layer                                            | Runtime projection                         |
| ----------- | -------------------------------------------------------------- | ------------------------------------------ |
| `framework` | `framework_default`                                            | selected common contract digests           |
| `team`      | `project_profile` plus bounded `loop_local` specialization     | selected team/context package digests      |
| `personal`  | source-managed template plus `user_runtime_selection` narrowing | `.collab/memory/configuration/**` selection |

`runtime_assignment` is an execution identity, not a fourth reusable scope.
Every later layer may select or narrow an earlier contract; none may silently
widen write, decision, delegation, commit, tool-effect, integration, privacy,
retention, or budget authority.

## Component Reuse

The component catalog specializes the existing engineering component classes
without changing the current rubric engine or pretending that a new name is a
new responsibility. It adds explicit reusable boundaries for:

- workflow-pattern kernels and agent capability packages;
- tool capability profiles and effect-owning tool adapters;
- MCP server bindings with trust, allowlist, approval, data-disclosure,
  read-back, and drift evidence;
- context projections; and
- workspace-memory policies.

A skill remains a bounded procedure. A tool capability profile describes what
a tool can do and its limitations. A tool adapter owns exact input, effect,
receipt, read-back, idempotency, and fallback behavior. An MCP binding selects
a server and allowed capabilities but never grants the effect authority those
capabilities require.

## Registry And Migration

`loop-scope-registry/v1` inventories every tracked
`artifacts/agent-loop/**/loop.yaml`. A loop is either:

- `bound`, with an exact validated scope binding; or
- `requires_owner_selection`, with a typed reason instead of an inferred
  scope, parent, or owner.

The initial registry deliberately pilots one framework loop and one team loop.
The personal example is a reusable template only; it is not registered as an
operating loop without accepted extraction evidence. Missing classifications
remain report-only warnings. `--strict` is reserved for a later lifecycle
decision after owners, migration, false-positive review, and runtime parity
are accepted.

## Create, Operate, And Improve

### Create

1. Resolve six-mode execution structure independently from loop scope.
2. Inventory registered loops and reusable components before creating a new
   package.
3. Select scope, parent, owner, ceilings, escalation, privacy, and retention.
4. Compose existing patterns, agents, skills, tools, MCP bindings, context, and
   memory policies before proposing a residual-gap component.
5. Add a binding, registry entry, representative example, negative fixture,
   and report-only validation.

### Operate

1. Resolve framework, team, and personal selections in parent-to-child order.
2. Freeze the parent authority and budget ceilings before runtime narrowing.
3. Resolve exact component versions and tool/MCP capability, trust, approval,
   and read-back requirements.
4. Materialize the current assignment and state only under `.collab/memory/**`.
5. Retain typed traces and sanitized immutable results; escalate on parent
   drift, capability drift, privacy conflict, or attempted widening.

### Improve

1. Wait for validation and resource settlement.
2. Apply `composition-improvement-review/v2` against the complete current
   component inventory.
3. Compare reuse-as-is, composition, improvement, task retention, and
   retirement before proposing a new component.
4. Use representative accepted outcomes, failure/recovery, validation parity,
   migration, rollback, ownership, and net reuse value.
5. Submit promotion as a separate report-only handoff. Metrics and use counts
   never promote source automatically.

## Metrics

Scope and reuse observations use the common operational catalog. Compare
structure, reuse behavior, accepted outcomes, recovery, and developer
experience together. Use bounded dimensions such as `loop_scope`,
`component_kind`, and `reuse_disposition`; never use person, user, agent,
prompt, transcript, Task, Run, or worktree identity as a metric dimension.

Counts are inventory context. Ratios require explicit numerator and
denominator. Cost, latency, reuse, and dynamic-gap improvements are favorable
only while quality, safety, recovery, and accepted-outcome guard metrics hold.

## Validation

```sh
python3 artifacts/loop-architecture/package/loop-scope-hierarchy-contract/scripts/test_check_loop_scope_hierarchy.py

python3 artifacts/loop-architecture/package/loop-scope-hierarchy-contract/scripts/check_loop_scope_hierarchy.py
```

Use `--strict` only to test a future all-bound registry candidate. The current
report-only registry is expected to retain unresolved owner selections.

## Compatibility

This package adds no runtime consumer and changes no existing loop's effective
route. The two pilot `scopeBindingRef` fields are metadata references with
`authorityEffect: none`. Existing loop manifests without a bound scope remain
readable and explicitly visible in the registry.

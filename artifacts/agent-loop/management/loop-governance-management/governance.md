# Loop Governance Management

## Purpose

This management Loop owns the reusable operation for applying governance to a
bounded set of Loops. It maintains rule applicability, control strength,
exceptions, deterministic evidence bindings, drift disposition, invalidation,
and settlement. It does not own another Loop's functional outcome or local
lifecycle.

## Role Separation

- The governance manager authors one source-referenced baseline and does not
  inspect or execute managed Loops.
- The baseline validator validates the frozen baseline and does not repair,
  accept, or promote it.
- The semantic owner of each rule owns its meaning.
- The target Loop owns its functional requirement, local Workflow, Agent
  Architecture, Gate placement, and settlement.
- External owners retain strict-rule promotion, waiver approval, acceptance,
  runtime, integration, and effect authority.

## Managed Governance Model

Universal operating requirements are not repeated in every Workflow. The
management Loop projects the applicable subset for an exact target scope:

```text
source-owned rules + exact target Loop revisions
  -> applicability and control-strength resolution
  -> Checker bindings and selected Gate Hook attachments
  -> exception and drift classification
  -> independent baseline validation
  -> report-only governance baseline
```

Each rule binding preserves one identity, semantic owner, applicability,
control strength, evidence Checker refs, lifecycle Hook refs, failure
disposition, exceptions, and invalidation triggers. A high aggregate score
never hides one blocking or unresolved rule.

Control strength is explicit: `report_only`, `warning`, `strict`, `hard_gate`,
or `retired`. Promotion needs a bounded scope, owner, representative evidence,
known false-positive behavior, rollback or exception policy, and separate
acceptance. Tool availability never promotes a rule.

## Relationship To Framework Specifications, Scripts, And Hooks

`artifacts/loop-architecture/spec/**` owns cross-family invariants such as the
Workflow/Loop/Agent responsibility split, while reusable scope and language
decision context lives under `artifacts/knowledge/**`. Inter-Loop execution
order is owned by an exact Workflow under
`artifacts/workflows/**`. Rules whose functional purpose is to govern every
Loop are owned by this management Loop. The removed
former `core/loop-governance.md`, `core/loop-execution-guardrails.md`, and
`core/governance-fitness-management.md` paths are historical identifiers, not
compatibility routes, and must not be recreated as parallel sources.

The local `scripts/check_loop_governance_baseline.py` validates one baseline.
Repository fitness may invoke native Checkers, but the management-to-inspection
order belongs to the exact-target assurance Workflow. There is no root
compatibility script layer. Checker success is evidence only.

Reusable lifecycle protocols live under `artifacts/gates/hooks/**` and are
attached to the governance-baseline Gate. This Loop selects the required
attachments through its exact Gate binding. Loop Architecture Hook paths are
compatibility routes and do not own Workflow activities or checks.

## Guardrails And Failure

- Preserve unknown target revisions, rule owners, applicability, exception
  authority, and acceptance as unresolved.
- Do not copy full governance prose into a baseline or central catalog.
- Do not treat Checker, Hook, Gate evaluation, score, or agent count as
  authority.
- Do not operate, repair, accept, promote, or settle a managed Loop.
- Reassess only after the target, rule set, policy, exception, or failure
  fingerprint materially changes.

## Guaranteed And Discovered References

Guaranteed local references are this Loop descriptor, functional requirement,
policy, Skill, deterministic checker, schema, test, Agent Architecture,
profiles, and Gate definition. Discovered evidence is the exact target Loop
set, revisions, source-owned rule refs, existing exceptions, checker outputs,
and owner decisions. Discovered evidence stays runtime- or report-scoped and
never becomes reusable authority merely because it was observed.

## Validation

```sh
python3 artifacts/agent-loop/management/loop-governance-management/scripts/test_check_loop_governance_baseline.py
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs
```

Passing validation grants no rule promotion, exception, acceptance, runtime,
integration, or effect authority.

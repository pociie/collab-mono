# Harness Engineering Governance Structure

## Purpose

This package owns report-only Python support tooling for harness engineering
operation.

The tools help operators inspect harness plan packets, evidence-intake drafts,
priority gates, runner evidence signals, and next-action summaries. They are
operational aids for loop work, not product runtime entrypoints.

## Context Boundary

Use this package when a loop needs to operate the harness engineering workflow
around `docs/plan/harness`.

This package owns:

- harness plan packet checking;
- promotion evidence intake validation;
- next-action summary reporting;
- priority gate policy used by the harness tools;
- runner evidence signal policy used by the harness tools;
- focused Python tests for those tools.

This package does not own:

- product feature implementation;
- module runtime behavior;
- module-local fitness files;
- TypeScript evidence runner implementation;
- old task boards after their generic rules have been extracted.

## Role Separation

### Governance

Governance describes how harness engineering tools are maintained.

It covers:

- report-only tool status;
- current default paths;
- supported command surfaces;
- Python test ownership;
- governance fitness expectations.

### Guardrails

Guardrails describe what the tools must not do.

They cover:

- authorizing product code;
- enforcing hidden runtime policy;
- relying on stale module paths;
- reviving completed promotion-board work;
- creating module-local fitness surfaces.

## Governance

When this package is used:

1. Run tools against `docs/plan/harness` unless a caller provides another plan
   directory.
2. Resolve product runner paths against current module locations.
3. Keep emitted commands current with package names and module paths.
4. Preserve focused tests beside retained Python scripts.
5. Record historical references separately from active operating commands.

## Guardrails

- Do not treat `productCodeAllowed=true` as proven by a support script alone.
- Do not keep old `apps/components/chat-gateway` paths in live commands.
- Do not default to the old harness plan path.
- Do not point live docs to the removed root harness script surface.
- Do not add module-level `fitness` scripts for harness checks.

## Guaranteed Local References

Core tools:

- [check_harness_plan_packets.py](./scripts/check_harness_plan_packets.py)
- [harness_next_action_report.py](./scripts/harness_next_action_report.py)
- [harness_promotion_evidence_intake.py](./scripts/harness_promotion_evidence_intake.py)
- [harness_priority_gate_policy.py](./scripts/harness_priority_gate_policy.py)
- [harness_evidence_signal_policy.py](./scripts/harness_evidence_signal_policy.py)

Focused tests:

- [test_check_harness_plan_packets.py](./scripts/test_check_harness_plan_packets.py)
- [test_harness_next_action_report.py](./scripts/test_harness_next_action_report.py)
- [test_harness_promotion_evidence_intake.py](./scripts/test_harness_promotion_evidence_intake.py)
- [test_harness_priority_gate_policy.py](./scripts/test_harness_priority_gate_policy.py)
- [test_harness_evidence_signal_policy.py](./scripts/test_harness_evidence_signal_policy.py)

Related loop package:

- [Harness Phase Contract](../harness-phase-contract/harness-phase-contract-governance-structure.md)

## Discovered Source Evidence

Harness engineering tools should discover current evidence at runtime,
including:

- files under `docs/plan/harness`;
- current `chat-gateway` TypeScript runners;
- current `conversation` and `agent-runtime` test evidence;
- retained E2E scenario catalogs;
- generated evidence drafts under `.tmp` or `tmp` only when a caller explicitly
  provides them.

## Governance Fitness

The repository-level governance layer should check stable structure after this
package is introduced.

Candidate owner:

```text
governance/harness/harness-engineering-fitness.mjs
```

The fitness check should verify that retained harness engineering tooling lives
in this package, default paths use `docs/plan/harness`, live commands use
current module paths, and the removed root harness directory has not returned
as a live surface. It should also execute the report-only harness plan packet
checker in strict mode so current harness packet structure, legacy module-path
resolution, and transient evidence-path classification stay synchronized.

## Update Rules

Update this package when:

- the harness plan packet shape changes;
- a TypeScript evidence runner moves;
- next-action or promotion-intake policy changes;
- governance fitness finds stale paths;
- a completed task-specific rule can be removed or generalized.

# Reusable Gate Specification

## Native Units

One Gate owns one `gate.json` under `artifacts/gates/<domain>/<unit>/`. A Gate
descriptor has:

- `kind: gate-definition/v1`, schema version, lifecycle status, and
  `authorityEffect: none`;
- one stable Gate id whose final segment maps to the unit directory;
- subject class, evaluator ref, and policy ref;
- the common normalized state vocabulary;
- lifetime, failure policy, exception-policy ref, and invalidation triggers;
- the authority class required from a separate decision owner.

A Gate descriptor may attach reusable Gate Hooks by portable ref. It never
contains an exact Loop stage, Workflow edge, Hook procedure, live evaluation
result, approver decision, assignment, or effect attempt.

## Gate Hook Attachments

Reusable Hook protocols live under `artifacts/gates/hooks/<unit>/hook.json`.
A Gate definition attaches compatible protocols through ref-only
`hookAttachments`; it does not embed their procedure. Each attachment fixes
the reusable relation to Gate evaluation:

- attachment id and native `gate-hook/v1` ref;
- `before_evaluation`, `after_evaluation`, `on_checkpoint`, or
  `on_settlement` point;
- required/optional receipt and its evidence, observability, or settlement
  use; and
- failure policy supported by the referenced Hook.

An exact Loop or Workflow Gate binding selects attachments by id. This makes a
common Hook reusable wherever the Gate is reused while preventing a Gate ref
from silently executing every available Hook.

The Gate still owns its reusable condition and normalized decision. The Hook
owns timing and receipt behavior. A Hook receipt may be Gate evidence but is
not an open Gate, authority receipt, activation receipt, acceptance, or
settlement. Substantive readiness or lifecycle rules resolve to the Hook's
`semanticOwnerRefs` and the Gate evaluator/policy, never to Hook prose.

## Ref-Only Gate Sets

`gate-set/v1` is an optional composition unit. It contains only envelope fields
and unique portable `gateRefs`. Gate policy meaning remains in each referenced
unit. Exact Gate bindings remain in the consuming Loop or Workflow.

The native Gate check enforces definition shape, normalized states, and no
authority effect. The requirement-realization compatibility checks additionally
validate its legacy ref-only Gate set and bindings:

```sh
node artifacts/gates/spec/scripts/check_gate_definitions.cjs
node --test artifacts/gates/spec/scripts/test_gate_definitions.cjs

# v1 requirement-realization compatibility checks
node artifacts/gates/requirement-realization/functional-requirement-realization/scripts/check_gates.cjs
node --test artifacts/gates/requirement-realization/functional-requirement-realization/scripts/test_gates.cjs
```

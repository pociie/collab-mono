# Loop Conformance Inspection

## Purpose

This inspection Loop owns read-only diagnosis of one exact reusable Loop
revision. It turns structural and reference checks into a portable report with
an explicit target, checker identity, findings, disposition, limitations, and
digest. It does not repair or manage the target.

## Role Separation

- The inspector binds and diagnoses one target revision.
- The validator checks the frozen report against the same target and baseline
  fingerprints without authoring or correction.
- The management Loop owns cross-Loop governance baseline and drift
  disposition.
- The inspected Loop owns its functional requirement and local lifecycle.
- External owners retain repair, acceptance, promotion, runtime, integration,
  and effect authority.

## Inspection Model

```text
exact Loop ref + revision + governance baseline
  -> source and reference conformance checks
  -> findings by responsibility boundary
  -> independent report validation
  -> portable report-only disposition
```

The inspection surface covers Loop shape, requirement ownership, ports,
policies, Skills, Agent Architecture/profile parity, Gate placement, local
Checker ownership, actual Hook timing bindings, completion, guardrails, and
non-authority boundaries. It records what was not inspected and why.

The local Python adapter invokes the native Agent Loop source checker for one
exact target and normalizes its output. It cannot discover or mutate a target,
activate a Hook, resolve a Gate, accept conformance, or promote governance.

## Relationship To Framework Specifications, Scripts, And Hooks

Specific Loop diagnosis belongs here rather than in the cross-family
`loop-architecture/spec` surface. Framework specifications retain only shared
invariants. Source rules and Checkers stay with their native artifact families,
and this exact-target inspection binds only its local adapter. The former root
compatibility commands are removed. Inter-Loop execution order belongs to the
assurance Workflow.

The conformance-evidence Gate attaches native pre-boundary, checkpoint, and
post-boundary protocols from `artifacts/gates/hooks/**`. This Loop selects
those attachments through its exact Gate binding. Workflow activities,
validation, management, reconciliation, and inspection remain Loops or
Checker bindings, not Hooks. A Hook receipt is evidence of timing, not proof
that the inspected subject passed.

## Guardrails And Failure

- Require an exact portable target under `artifacts/agent-loop/**`.
- Do not use private runtime state, prompts, credentials, provider handles, or
  hidden reasoning.
- Do not treat a valid schema as semantic acceptance.
- Do not repair, rewrite, promote, or activate the target.
- Re-run only after the target, baseline, Checker, or failure fingerprint
  changes.

## Guaranteed And Discovered References

Guaranteed local references are this Loop descriptor, requirement, policy,
Skill, script, tests, Agent Architecture, profiles, and Gate. Discovered
evidence is the selected target revision, governance baseline, referenced
artifacts, checker output, and independent validation. Discovered evidence is
report-scoped and non-authoritative.

## Validation

```sh
python3 artifacts/agent-loop/inspection/loop-conformance-inspection/scripts/test_inspect_loop_conformance.py
python3 artifacts/agent-loop/inspection/loop-conformance-inspection/scripts/inspect_loop_conformance.py \
  artifacts/agent-loop/execution-preparation/context-resolution/loop.yaml --json
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs
```

Passing validation grants no target repair, acceptance, promotion, runtime,
integration, or effect authority.

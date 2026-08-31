# Design Editor Loop Governance Structure

## Purpose

This package supports repeatable design-editor loops where generated run
evidence, editable design model state, preview validation, and source apply
readiness are interpreted without storing runtime evidence inside the reusable
loop package.

The loop is intended for design-editor operation and review. It helps workers
decide what current run evidence proves, what source apply or preview validation
can safely proceed, and which gaps should be handed to design-source or visual
parity loops.

This package is task-neutral. It should not become tied to one run id, one
screenshot, one component, or one temporary source apply plan.

## Artifact Layout

```text
artifacts/agent-loop/design/design-editor/
  loop.yaml
  design-editor-governance-structure.md
  skill/
    functional-design-editor-ui/
      SKILL.md
      agents/
      references/
      scripts/
```

Runtime evidence is intentionally outside this package:

```text
.collab/artifacts/<work>/<run>/design-editor/
  _shared/
  <run-id>/

.collab/artifacts/<work>/<run>/tools/design-editor/
  README.md
  run-index.json
  run-comparison-report.json
  run-comparison-report.md
  component-analysis/
  runs/
```

## Context Boundary

Use this loop when the work involves design-editor evidence or operation:

- interpreting the active design-editor run;
- reading run indexes, run manifests, comparison reports, smoke outputs, or
  source apply reports;
- reviewing editable design model readiness;
- checking preview host validation;
- deciding whether source apply is approved, blocked, stale, or requires a
  follow-up slice;
- improving the functional design-editor UI skill from repeated evidence.

Do not use this loop for:

- frontend design source contract authoring before editor boundaries are known;
- visual parity remediation scorecards or pixel-level component repair;
- backend behavior debugging;
- generic project structure work;
- storing generated run evidence in `artifacts`.

## Governance

Run this loop in evidence order.

1. Identify the current request and the relevant design-editor surface.
2. Read the loop package entrypoint and local skill.
3. Discover plan-run evidence from
   `.collab/artifacts/<work>/<run>/design-editor/` and tool-owned runtime
   evidence from `.collab/artifacts/<work>/<run>/tools/design-editor/`.
4. Start with `run-index.json` when it exists.
5. Use the active run manifest for full cross-reference evidence.
6. Classify evidence as current proof, stale proof, missing artifact, source
   apply approval, validation result, or follow-up signal.
7. Use pre-route workflow resolution only when the current plan needs agent
   architecture, parallel review, root-cause discovery, or improvement metrics.
8. Keep role binding report-only and do not add fixed agents unless the current
   evidence shows distinct output contracts.
9. Hand source contract ambiguity to the frontend design source loop.
10. Hand visual drift measurement and remediation packets to the visual parity
    remediation loop.
11. Report evidence read, decision made, validation status, residual risk, and
    next slice.

## Role Separation

Governance describes how design-editor runtime evidence is selected,
classified, interpreted, and handed off.

It covers:

- runtime evidence discovery;
- active run selection;
- stale or missing artifact handling;
- source apply readiness;
- preview validation interpretation;
- editable model readiness;
- pre-route workflow architecture selection.

Guardrails describe what the loop must not cross while executing.

They cover:

- runtime evidence ownership;
- static agent inflation;
- source apply approval;
- current run overfitting;
- validation claims;
- handoff boundaries to design-source and visual parity loops.

## Guardrails

Stop or re-scope work when:

- runtime evidence is missing and the requested decision depends on it;
- `artifactHealth.stale` is true and no refresh or limitation is recorded;
- source apply is requested without an approval artifact that explicitly allows
  the requested mode;
- a plan requires static agent roles without distinct output contracts;
- design-editor evidence is being used as the source of truth for product
  design intent;
- visual parity scorecards or thresholds are being edited in this loop instead
  of handed to visual parity remediation;
- generated run evidence would be copied back into this loop package;
- a source apply decision would change product behavior rather than design
  editor UI, preview, or approved source structure.

## Workflow Architecture Policy

This package does not define fixed agent YAML files.

Use [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
when a current design-editor plan needs agent architecture evidence.

Default pattern:

- primary: `pipeline`;
- nested: `generator_validator`;
- fixed agents: none.

This default fits ordinary design-editor work because the evidence usually has
an ordered shape:

```text
run index -> active run manifest -> source apply evidence -> preview validation
-> decision or blocker report
```

Escalate to another pattern only when evidence requires it:

- use `fan_out_fan_in` when independent criteria must be reviewed separately;
- use `expert_pool` when the work must choose between design-source, visual
  parity, source apply, or runtime tooling ownership;
- use `supervisor` only when bounded worker tasks and aggregation rules are
  explicit.

Do not add static `agents/*.yaml` files until repeated loop evidence proves
stable roles, distinct output contracts, and an accepted aggregation policy.

## Guaranteed Local References

The following local references are guaranteed by this package:

- [loop profile](./loop.yaml)
- [functional-design-editor-ui](./skill/functional-design-editor-ui/SKILL.md)
- [pointer anatomy editing](./skill/functional-design-editor-ui/references/pointer-anatomy-editing.md)
- [public label policy](./skill/functional-design-editor-ui/references/public-label-policy.md)

Common loop architecture references are guaranteed by the repository artifact
set:

- [Loop Architecture](../../../loop-architecture/README.md)
- [Loop Package Standard](../../spec/legacy-loop-package-standard.md)
- [Loop Context Contract](../../spec/loop-context-contract.md)
- [Loop Governance Management](../../management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)
- [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)

## Discovered Source Evidence

The package guarantees its own loop files and local skill. The following are
discovered at runtime and must not be treated as required package files:

- `.collab/artifacts/<work>/<run>/tools/design-editor/run-index.json`;
- `.collab/artifacts/<work>/<run>/design-editor/**`;
- `.collab/artifacts/<work>/<run>/tools/design-editor/run-comparison-report.json`;
- `.collab/artifacts/<work>/<run>/tools/design-editor/runs/**`;
- `.collab/artifacts/<work>/<run>/tools/design-editor/component-analysis/**`;
- active source files for `tools/design-editor` or related tool surfaces;
- active design plans under `resources/plan/design`;
- current smoke output or validation logs;
- latest user request and current branch state.

## Relationship To Other Design Loops

Use the
[evidence and validation reuse loop](../../evidence-validation-reuse/evidence-validation-reuse-governance-structure.md)
as a conditional predecessor when multiple design-editor phases share run
evidence or when preview, typecheck, test, build, or browser validation can be
reused from exact receipts. Consume its artifact references and delta rather
than copying a new shared-evidence narrative into every phase. This loop still
owns design-editor readiness and completion decisions.

The predecessor may expose portable runtime-memory projection data, but this
loop must not create, infer, or directly write `.collab/memory`. Resolve an
authoritative capability adapter first.

Use [frontend-design-source](../frontend-design-source/frontend-design-source-governance-structure.md)
when the source design contract, component anatomy, slots, selectors, or editable
model intent is missing or ambiguous.

Use [visual-parity-remediation](../visual-parity-remediation/visual-parity-remediation-governance-structure.md)
when target/current renders need measurement, scorecards, subpart matrices,
dispatch queues, or remediation packets.

This loop may consume evidence from both loops, but it does not own their source
contracts or visual remediation thresholds.

## Reporting Format

When this loop is used, report:

- context boundary used;
- runtime evidence paths read;
- active run id or evidence limitation;
- source apply readiness;
- preview validation status;
- editable model readiness;
- pre-route workflow architecture pattern when selected;
- validation evidence or limitation;
- residual risk;
- next slice or blocker.

## Update Rules

Update this package when repeated design-editor loop runs reveal a stable
missing governance rule, evidence classification, validation expectation,
handoff boundary, or reusable UI skill rule.

Do not add current run status, exact screenshot scores, generated source apply
reports, or temporary implementation notes to this package. Keep those in
`.collab/artifacts/<work>/<run>/tools/design-editor/`, active plans, or generated run
artifacts.

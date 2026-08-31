# Frontend Design Source Loop Governance Structure

## Purpose

This package supports repeatable frontend design-source loops where unstable
design notes, screenshots, mock data, and prototype UI ideas are promoted into
stable contracts for product frontend work.

The loop is intended for component design contracts, information-slot policy,
design token taxonomy, layout contracts, interaction states, selector strategy,
and editable model intent. It helps workers produce compact source-of-truth
design artifacts that visual parity tooling can measure and design editor tools
can safely expose.

This package is task-neutral. It can be used for observer Option E work, React
application tab completion, or design editor pilots, but it must not become tied
to one screenshot, one app route, or one temporary plan.

## Artifact Layout

```text
artifacts/agent-loop/design/frontend-design-source/
  loop.yaml
  frontend-design-source-governance-structure.md
  agents/
    coordinator.yaml
    archive-curator.yaml
    contract-author.yaml
    selector-modeler.yaml
    validation-bridge.yaml
  skill/
    frontend-design-source-loop-operation/
      SKILL.md
      references/
        contract-promotion-protocol.md
        editable-model-boundary.md
  templates/
    design-brief.md
    component-contract.md
    editable-model-map.md
  schemas/
    design-brief.schema.json
    component-design-contract.schema.json
    component-design-contract-set.schema.json
    editable-design-model.schema.json
```

## Context Boundary

Use this loop when the work has all of these signals:

- a frontend surface needs a durable design source of truth;
- existing material includes design notes, screenshots, prototypes, mock data,
  component audits, or visual comparison artifacts;
- workers need to decide what information should be displayed, not only what
  current values happen to be;
- component anatomy, slots, layout rules, token roles, states, and editability
  must be made explicit;
- another loop or tool will later measure, preview, or apply the contract.

Do not use this loop for:

- pure visual parity remediation after the source contract is already known;
- backend behavior debugging;
- one-off CSS polish with no reusable component contract;
- product feature planning where the user interaction model is still unknown;
- design editor source apply work that lacks selector or component boundaries.

## Governance

Run this loop in contract order.

1. Identify the active frontend surface, route, app, or component group.
2. Discover source archives, current design plans, screenshots, prototype files,
   component audits, and existing contracts from the active request.
3. Classify evidence as stable design intent, dynamic runtime value, temporary
   mock value, implementation detail, or unresolved product question.
4. Draft or update the design brief before authoring component contracts.
5. Promote component anatomy, information slots, layout rules, token roles,
   interaction states, and responsive behavior into contract form.
6. Map each contract to stable `data-component`, `data-slot`, or adapter-owned
   selector strategy before declaring it editor-ready.
7. Separate editable properties into preview-only, source-apply-ready, blocked,
   or missing-adapter categories.
8. Hand off measurement questions to the visual parity remediation loop instead
   of owning scorecards, crops, or run-specific thresholds here.
9. Produce a promotion audit that names what was promoted, what stayed
   discovered evidence, and which gaps block implementation or editor exposure.

## Role Separation

Governance describes how source intent becomes reusable design contracts.

It covers:

- source evidence classification;
- stable contract promotion;
- dynamic value separation;
- selector and slot readiness;
- editable model intent;
- validation handoff to parity and editor loops.

Guardrails describe what the loop must not cross while executing.

They cover:

- mock value promotion;
- run artifact ownership;
- ambiguous product behavior;
- editor apply boundaries;
- selector and slot stability;
- overfitting one screenshot or one prototype.

## Guardrails

Stop or re-scope work when:

- the requested contract would require exact target mock values in live data;
- component identity or slot ownership is ambiguous;
- selectors are missing and no adapter strategy is proposed;
- a design editor setting would expose internal tool labels instead of
  user-facing design controls;
- visual parity scorecards are being treated as source-of-truth design intent;
- a component contract changes product behavior rather than presentation,
  information hierarchy, or editability;
- source apply scope cannot be bounded to known files, adapters, or slots;
- legacy archive notes conflict and there is no design brief decision.

## Guaranteed Local References

The following local references are guaranteed by this package:

- [frontend-design-source-loop-operation](./skill/frontend-design-source-loop-operation/SKILL.md)
- [contract-promotion-protocol](./skill/frontend-design-source-loop-operation/references/contract-promotion-protocol.md)
- [editable-model-boundary](./skill/frontend-design-source-loop-operation/references/editable-model-boundary.md)
- [legacy-design-source-skills](./skill/frontend-design-source-loop-operation/references/legacy-design-source-skills.md)
- [design brief template](./templates/design-brief.md)
- [component contract template](./templates/component-contract.md)
- [editable model map template](./templates/editable-model-map.md)
- [design brief schema](./schemas/design-brief.schema.json)
- [component design contract schema](./schemas/component-design-contract.schema.json)
- [component design contract set schema](./schemas/component-design-contract-set.schema.json)
- [editable design model schema](./schemas/editable-design-model.schema.json)

## Discovered Source Evidence

The package guarantees its own loop files and local skill.
The following are discovered at runtime and must not be treated as required
package files:

- active plan documents under `resources/plan`;
- legacy visual-design archives;
- application source files and routes;
- target screenshots and current screenshots;
- component registries, scorecards, comparison artifacts, and audits;
- design editor queue snapshots, preview patches, and source apply reports;
- current user request and current branch state.

Likely discovered evidence includes paths such as
`resources/plan/design/frontend-design-source-loop`,
`resources/plan/design/pilots`, `resources/plan/observer/visual-design-loop`,
and `artifacts/agent-loop/design/visual-parity-remediation`.
These examples help discovery. They are not hard package dependencies.

## Phase Profile

Recommended phase extraction for a frontend design source plan:

| Phase                           | Pattern             | Purpose                                                                                                       | Output                                   |
| ------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Evidence Intake                 | pipeline            | collect active surface, source archives, current plans, screenshots, prototypes, and existing contracts       | source run profile                       |
| Evidence Classification         | generator_validator | separate stable design intent from dynamic values, mock data, implementation detail, and unresolved questions | classification report                    |
| Contract Authoring              | fan_out_fan_in      | draft component briefs, anatomy, slots, layout, token roles, states, and responsive rules                     | component contract set                   |
| Selector And Editability Review | generator_validator | verify selector coverage and editable model boundaries                                                        | selector coverage and editable model map |
| Validation Handoff              | supervisor          | decide what visual parity, editor preview, or source apply validation should own                              | validation handoff packet                |
| Promotion Audit                 | generator_validator | record promoted contracts, rejected archive content, gaps, and next-loop recommendations                      | promotion audit                          |

## Parallel Work Policy

Parallel work is allowed after source evidence has been classified and the
coordinator assigns distinct ownership lanes.

Parallel-safe lanes include:

- separate component contract authoring where components do not share slots;
- taxonomy review when token, slot, and interaction-state documents are distinct;
- selector coverage review for separate frontend surfaces;
- read-only archive curation by source area.

Serial work includes:

- design brief decisions that affect multiple components;
- taxonomy changes that rename shared slot or token categories;
- selector strategy changes that require app-wide adapter conventions;
- validation ownership changes between source, visual parity, and editor loops;
- contract schema changes.

## Relationship To Common Loop Architecture

Use the
[evidence and validation reuse loop](../../evidence-validation-reuse/evidence-validation-reuse-governance-structure.md)
as a conditional predecessor when archive curators, contract authors, selector
modelers, and validation bridges share overlapping evidence. Its role views and
delta reduce repeated source loading; this loop remains responsible for design
contract promotion. Do not infer or directly write a `.collab/memory` layout
when consuming the predecessor handoff; use a resolved runtime adapter.

This package depends on common loop standards:

- [Loop Package Standard](../../spec/legacy-loop-package-standard.md)
- [Loop Context Contract](../../spec/loop-context-contract.md)
- [Loop Governance Management](../../management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)

Common loop architecture should stay task-neutral. This package owns frontend
design-source rules such as contract promotion, slot policy, dynamic data
separation, selector readiness, and editable model intent.

## Relationship To Visual Parity Remediation

Use this loop before visual parity remediation when the source contract is
missing or ambiguous.

Use visual parity remediation after this loop when:

- target/current renders need measurement;
- scorecards, crops, masks, or subpart matrices are required;
- remediation packets should be generated from validated visual drift.

This loop may consume visual parity findings as evidence, but it does not own
run-specific scorecards, crop boundaries, thresholds, or remediation packets.

## Reporting Format

When this loop is used, report:

- context boundary used;
- discovered source archives and active surface;
- evidence classification results;
- promoted design brief and component contract paths;
- dynamic values explicitly excluded from source contracts;
- selector and editable model readiness;
- validation handoff owner;
- gaps that block implementation, visual parity, or design editor exposure.

## Update Rules

Update this package when repeated loop runs reveal a stable missing rule,
template, schema, taxonomy boundary, selector readiness gate, or editability
guardrail.

Do not add current task status, exact screenshot scores, one component's current
values, or temporary implementation notes to this package. Keep those in active
plans or generated run artifacts.

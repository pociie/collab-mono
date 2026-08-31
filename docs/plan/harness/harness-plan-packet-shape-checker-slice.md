# Harness Plan Packet Shape Checker Slice

## Purpose

This slice adds a support-lane checker for harness feature and follow-up packets.

Goal:

```text
Validate that harness plan packets remain executable workflow documents before another feature slice starts.
```

The feature addition plan relies on packets having stable sections, responsibility fields, validation evidence, and current-state synchronization. Link checks prove references resolve, but they do not prove a packet has the workflow shape needed for sequential feature/patch collaboration.

This checker is report-only support tooling. It does not validate product runtime behavior and must not become a hidden runtime gate.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `harness_plan_packet_shape_checker` |
| `ownerModule` | `harness-phase-contract / harness-engineering` |
| `acceptedBaseline` | [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | Harness packet links can pass while required packet sections, feature-plan source-of-truth responsibility fields, allowed impact/classification values, current-state references, feature-plan current packet listings, or open evidence task guardrails are missing or drift from the plan. |
| `contractChange` | Add and extend `artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py` as a report-only checker for harness plan packet shape, deriving packet field and vocabulary rules from the feature plan, validating open evidence task packet shape/index coverage, rejecting stale or ambiguous P2 behavior-target decision packets, and requiring repeat-correction record fields when three-repeat/no-progress rules are documented. |
| `nonOwnerRules` | The checker must not validate runtime behavior, mutate product code, or turn support documents into hard gates. |
| `compatibilityPath` | Existing link checks continue to run. The packet checker adds a stricter support-lane validation step for plan packet shape. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Not required; this is support-lane workflow validation. |
| `validationCommands` | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` plus harness link checks. |
| `regressionHandoff` | Not applicable; future packet drift should be caught by the checker before feature work proceeds. |

## Classification

| Classification | Decision |
|---|---|
| `support_only` | selected; this is report-only workflow validation. |
| `module_feature_slice` | selected only for support-lane tooling, not product runtime behavior. |
| `projection_only` | not selected; no module runtime projection changes. |
| `patch_owned_drift` | not selected; no execution drift is claimed. |
| `public_contract_change` | rejected; no socket or public payload impact. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or rollback behavior. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `artifacts/loop-architecture/components/harness-engineering/scripts/harness_priority_gate_policy.py` | Provides the shared priority gate candidate and status vocabulary used by the checker, next-action report, and promotion intake validator. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py` | Adds a report-only checker for packet headings, feature-plan-derived responsibility fields, feature-plan-derived impact/classification vocabulary, changed artifact path existence, feature slice ids, owner modules, current-state references, current-state `Priority Gate Status` through the shared gate policy, stale current-state next-decision wording that hard-codes P1 before the report-derived `decisionGateSummary.nextDecision`, next-action report `decisionGateSummary` terms including `productCodeAllowed` and `availableDeferDecision`, P2 behavior target option sections and P2 decision packets that must name every allowed behavior target while keeping `artifact readiness` and `routing-context mediation` separate and preserving `artifact_component_promotion`, `skill_packages`, and `choose exactly one`, P2 target-to-TypeScript handoff matrix coverage for every allowed behavior target, repeat-correction record fields `repeatCount`, `sameStateEvidence`, `wrongProblem`, `rootCause`, `planCorrection`, and `nextAllowedMove` when three-repeat/no-progress rules are documented, feature plan references, feature-plan `Current packets` listings, README packet indexing, evidence task packet headings/fields/product-code-closed guardrails, evidence task index coverage, operational entrypoint commands, and runner evidence signal documentation. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/test_check_harness_plan_packets.py` | Adds focused unittest coverage for synchronized packets, missing source-of-truth fields, feature-plan-added required fields, invalid vocabulary, missing changed artifact paths, missing current-state ids, owner mismatches, missing/invalid priority gate status entries, stale current-state next-decision order, next-action report `decisionGateSummary` term checks including `availableDeferDecision`, split P2 gateway behavior target options, missing P2 behavior target options such as `keep implemented dynamic workflow/capability continuity`, P2 decision packet alignment with `artifact_component_promotion`/`skill_packages`/split gateway targets, complete and incomplete P2 target-to-TypeScript handoff matrices, missing repeat-correction record fields, accepted live-board repeat-correction records, missing operational entrypoint commands, missing runner evidence signal terms, pending statuses, missing feature-plan queue ids, missing feature-plan current packet listings, evidence task shape, missing evidence task fields, missing product-code-closed guardrails, and missing evidence task index coverage. |
| Harness packet docs | Register this support-lane slice and its validation command. |

## Checker Scope

The checker validates:

- every `*-slice.md` and `*-follow-up.md` packet has required headings;
- every packet responsibility table contains the full source-of-truth fields read from the feature addition plan, including `nonOwnerRules`, `compatibilityPath`, and `validationCommands`;
- every packet `publicSurfaceImpact`, `runtimeBehaviorImpact`, and `Classification` value uses the allowed vocabulary read from the feature plan;
- every concrete path in `Changed Artifacts` or `Changed TypeScript Artifacts` exists in the workspace;
- each packet `featureSliceId` appears in current-state `Queue State`;
- each packet `featureSliceId` appears in the feature plan `Initial Feature Queue`;
- each packet `ownerModule` appears in current-state and feature-plan owner cells, allowing support-lane qualifiers such as `plus support lane`;
- current-state `Queue State` references every packet document;
- current-state `Priority Gate Status` lists the four remaining candidates with allowed gate statuses, missing evidence, and next evidence action;
- current-state does not reintroduce stale instructions to ask the P1 question before the report-derived `decisionGateSummary.nextDecision`;
- next-action report docs keep `decisionGateSummary`, `productCodeAllowed`, and `availableDeferDecision` visible so safe non-promotion decisions do not disappear from the automation contract;
- P2 behavior target option sections and active decision packets list every allowed behavior target, including the safe `keep implemented dynamic workflow/capability continuity` option, and keep `artifact readiness` and `routing-context mediation` as separate choices instead of merging them into one ambiguous option;
- P2 behavior target decision packets name `artifact_component_promotion`, observed `skill_packages`, and `choose exactly one` in the `Decision Question` section;
- P2 `artifact-component-behavior-target-evidence-task.md` keeps a target-to-TypeScript handoff matrix row for every allowed behavior target before a future module-owned slice opens;
- when the three-repeat/no-progress rule is documented, the live board or active packet records `repeatCount`, `sameStateEvidence`, `wrongProblem`, `rootCause`, `planCorrection`, and `nextAllowedMove`;
- every `*-evidence-task.md` document has required evidence task headings, evidence intake fields, and a current-status guardrail saying product code or product runtime code remains closed;
- README, current-state, feature addition plan, and remaining promotion decision follow-up reference every open evidence task document;
- the feature addition plan references packet documents;
- the feature addition plan `Next Action` `Current packets` list references every packet document;
- README indexes packet documents;
- README and the feature addition plan both expose the operational entrypoint commands for next-action report, promotion guidance, and runner-command validation;
- README and the feature addition plan both expose the runner evidence signal terms required by runner-generated intake validation;
- `Validation Matrix` and `Completion Audit` sections do not retain `pending` statuses when the checker is run in strict mode.

The checker does not validate:

- product behavior;
- runtime execution correctness;
- public socket contract compatibility;
- lifecycle hardening;
- scenario evidence quality.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not depend on this support checker for route behavior. |
| `chat-gateway` | Must not treat checker success as proof of prompt-run runtime behavior. |
| `agent-runtime` | Must not treat checker success as permission to consume report-only phase material. |
| `harness-phase-contract / harness-engineering` | Must keep this checker report-only unless a hardening proposal explicitly changes the gate. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Shared priority gate policy focused tests pass. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_priority_gate_policy.py` | passed, 2026-07-09 |
| Checker focused tests pass, including next-action `availableDeferDecision` contract checks, P2 decision packet alignment, missing P2 behavior-target option detection, and repeat-correction record field validation. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_check_harness_plan_packets.py` | passed, 2026-07-11 |
| Harness packet shape checker passes with no issues or warnings, including Queue State references, Priority Gate Status entries, stale next-decision wording rejection, next-action decision summary checks, full P2 behavior target option checks, split P2 gateway behavior target option checks, P2 decision packet alignment, P2 target-to-TypeScript handoff matrix coverage, repeat-correction record fields, operational entrypoint commands, runner evidence signal terms, feature slice id synchronization, owner synchronization, feature-plan current packet listings, feature-plan-derived responsibility fields, feature-plan-derived impact/classification vocabulary, evidence task shape/index guardrails, and pending-status checks. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-11 |
| Harness planning links remain valid. | `for f in docs/plan/harness/*.md; do python3 artifacts/loop-architecture/scripts/check_loop_links.py "$f" || exit 1; done` | passed, 2026-07-09 |
| Checker script and focused checker tests compile. | `PYTHONDONTWRITEBYTECODE=1 python3 -m py_compile artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py artifacts/loop-architecture/components/harness-engineering/scripts/test_check_harness_plan_packets.py` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `harness-phase-contract / harness-engineering` owns the report-only checker. | satisfied |
| Contract impact is explicit. | Adds a support checker script only; no product/runtime contract changes. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent product modules from treating checker success as runtime proof. | satisfied |
| Compatibility path exists. | Existing link checks remain valid and the checker adds packet shape validation. | satisfied |
| Validation matches scope. | Focused checker tests, checker strict run, harness link checks, and Python compile check passed on 2026-07-09. | satisfied |
| Patch regression need is decided. | Not applicable for support-lane checker. | satisfied |
| Current state is synchronized. | README, feature addition plan, current-state, and evidence review link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A behavior, runtime behavior, or hard gate is introduced. | satisfied |

## Next Action

Use this checker together with harness link checks before accepting future packet changes.

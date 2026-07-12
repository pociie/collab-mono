# Agent Runtime Observer Visual Design Loop

## Purpose

This folder is a reusable visual design loop for `Agent Runtime Observer`.

Use it to move from product intent to generated visual directions, selected design-system decisions, layout/component contracts, implementation handoff, browser review, and quality-improvement loops.

The loop should remain reusable across future observer UI work. Each stage must make its inputs, outputs, decisions, and validation evidence explicit.

## Stage Map

| Stage | Folder | Purpose | Required Output |
|---|---|---|---|
| Brief | `00-brief.md` | product intent, users, required dashboard signals, constraints | stable design brief |
| Style directions | `01-style-directions/` | prompt set and generated direction candidates | candidate images, selected direction notes |
| Design system | `02-design-system/` | typography, color, density, status, primitives, effects | design-system decisions and token boards |
| Direction synthesis | `02-direction-synthesis/` | combine selected direction with follow-up variants | selected direction summary |
| Layout | `03-layout/` | translate direction into page skeleton and responsive contract | layout skeleton, responsive rules |
| Component extraction | `03-option-e-component-extraction/` | decompose selected image into regions, data contracts, token map | component registry and extraction sequence |
| Components | `04-components/` | source-backed component references and implementation workbench | component contracts, workbench, tuning log |
| Implementation handoff | `06-implementation-handoff/` | implementation scope, validation expectations, handoff checklist | implementation contract and validation checklist |
| Browser review | `07-browser-review/` | rendered screenshots and automated browser validation | screenshots, validation reports, scripts |
| Quality improvement | `08-loop-quality-improvement/` | information parity, design-difference routing, visual parity, region polish, design-system alignment | gap register, queues, audit, routing guide, loop plans |

## Reusable Loop Contract

Every loop pass must record:

- objective;
- source artifact;
- current artifact;
- mismatch category;
- selected scope;
- expected changed files;
- validation profile;
- output artifact;
- terminal state.

Use terminal states consistently:

- `closed`;
- `accepted`;
- `equivalent`;
- `deferred`;
- `data-blocked`;
- `blocked`;
- `needs-decision`;
- `superseded`.

No step should stay `in-progress` after a loop pass ends.

## Required Ordering

Use this order when starting a new visual improvement pass:

1. Confirm the product brief still applies.
2. Confirm the selected visual direction and accepted deviations.
3. Run information parity before visual parity.
4. Resolve or record content mismatches.
5. Apply region-level visual corrections only after information intent is clear.
6. Promote repeated local corrections into design-system tokens or primitive rules.
7. Validate with the lightest profile that can catch the likely regression.
8. Capture required screenshots.
9. Update the active queue, gap register, audit, and tuning log.

## Artifact Extraction Targets

Common outputs that future work may need to extract:

- prompt pack: `01-style-directions/image-prompts.md`;
- selected direction summary: `02-direction-synthesis/selected-direction-summary.md`;
- design-system decisions: `02-design-system/design-system-decisions.md`;
- token map: `03-option-e-component-extraction/option-e-design-token-map.md`;
- component registry: `03-option-e-component-extraction/option-e-component-registry.md`;
- component contracts: `04-components/option-e-component-contracts.md`;
- implementation contract: `06-implementation-handoff/implementation-contract.md`;
- screenshot set: `07-browser-review/*.png`;
- validation report: `07-browser-review/browser-validation-report.md`;
- quality plan: `08-loop-quality-improvement/visual-parity-loop-quality-plan.md`;
- design difference routing guide: `08-loop-quality-improvement/design-difference-step-routing-guide.md`;
- gap register: `08-loop-quality-improvement/option-e-ui-gap-register.md`;
- information parity register: `08-loop-quality-improvement/option-e-information-parity-register.md`;
- active queue: `08-loop-quality-improvement/option-e-restart-queue.md`;
- closed post-information queue: `08-loop-quality-improvement/option-e-post-information-visual-refresh-queue.md`;
- tuning log: `04-components/option-e-component-tuning-log.md`.

## Managing New Information

When new information appears during improvement work, do not leave it only in chat.

Record it in the narrowest durable artifact:

| Information | Durable Artifact |
|---|---|
| new product requirement | `00-brief.md` or implementation contract |
| selected/changed visual direction | selected direction summary |
| content mismatch | gap register |
| accepted product deviation | gap register or accepted-deviation notes in the active queue |
| token or primitive mismatch | design-system decisions or token map |
| design mismatch routing decision | `08-loop-quality-improvement/design-difference-step-routing-guide.md` for reusable rule, active queue for current decision |
| component-level correction | component tuning log |
| screenshot evidence | browser review folder and visual parity audit |
| validation blind spot | browser validation scope/report or quality plan |
| next loop instruction | active queue |

## Compaction Recovery

If context is compacted, restart from durable state:

1. Read this README.
2. Read `08-loop-quality-improvement/visual-parity-loop-quality-plan.md`.
3. Read the active queue:
   - `option-e-restart-queue.md` for the current restart phase;
   - closed evidence should be read from the audit, registers, and tuning log.
4. Inspect the latest rendered screenshots.
5. Inspect the current app files before assuming previous implementation state.
6. Continue from the first non-terminal step.

## Guardrails

- Do not run open-ended polish loops.
- Do not claim visual completion when information parity is unresolved.
- Do not hide product/data mismatches with styling.
- Do not update generated screenshots without recording which validation produced them.
- Do not let design-system docs contradict production CSS without an accepted deviation.
- Do not start a new phase without a cap, queue, validation profile, and terminal-state policy.

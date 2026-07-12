# Design Difference Step Routing Guide

## Purpose

This guide defines the reusable Step 2 workflow for observer visual-design loops:

> identify design-element differences and decide which loop stage, artifact, owner, and validation profile should handle them.

Use this guide after information/output mismatches have been resolved, accepted, or marked with a terminal state. Do not use visual styling to hide unresolved product/data mismatches.

## Scope

This guide is target-neutral. It can be reused for any future observer UI target, not only the current selected visual direction.

The active queue must provide the current target and current artifact. This guide only decides where a design mismatch belongs.

## Step 2 Inputs

Each classification pass needs:

- target artifact: selected image, design-system board, layout skeleton, component contract, or implementation brief;
- current artifact: latest screenshot, DOM/CSS observation, rendered component, validation report, or app source;
- terminal state from Step 1 for information/output parity;
- active queue id and loop cap;
- validation profile options.

If any input is missing, record a `needs-evidence` note in the active queue before implementation.

## Stage Routing Map

| Difference Found | Route To Stage | Durable Artifact | Typical Fix | Validation Evidence |
|---|---|---|---|---|
| product intent or required information differs | Brief / implementation handoff | `00-brief.md`, `06-implementation-handoff/implementation-contract.md`, active queue | product requirement, accepted deviation, data contract | copy/data review, screenshot text check |
| selected visual direction is unclear or no longer applies | Style directions / direction synthesis | `01-style-directions/`, `02-direction-synthesis/selected-direction-summary.md` | target clarification, direction update, accepted deviation | updated target note |
| typography, color, density, status, effects, or primitive rules drift repeatedly | Design system | `02-design-system/design-system-decisions.md`, token map | token or primitive rule adjustment | token diff, board/screenshot comparison |
| page composition, shell geometry, responsive ordering, or first viewport hierarchy differs | Layout | `03-layout/option-e-layout-skeleton.html`, responsive contract, active queue | grid/shell/region proportion change | bounding boxes, first-viewport screenshot |
| region anatomy, repeated components, data/state contract, or component hierarchy differs | Component extraction / components | component registry, component contracts, tuning log | component anatomy or contract update | component screenshot, DOM/state check |
| implementation uses local CSS that contradicts contracts or tokens | Implementation handoff / app source | implementation contract, tuning log, app files | scoped implementation patch or token promotion | app validation, screenshot comparison |
| rendered screenshot differs but source artifacts appear correct | Browser review | browser validation report, screenshot set | capture update, viewport check, browser-specific fix | refreshed screenshot, invariant result |
| validation passes despite visible drift | Browser review / quality improvement | validation scope/report, quality plan | targeted invariant or profile update | failing-then-passing check |
| loop keeps repeating without closer output | Quality improvement | active queue, quality plan, review guide | strategy change, smaller/larger work packet, blocker classification | completed-work review |

## Classification Order

1. Confirm Step 1 is terminal for the selected region.
2. Name the target artifact and current artifact.
3. Describe the visible difference in one sentence.
4. Classify whether the difference is:
   - information/output;
   - layout;
   - density;
   - hierarchy;
   - token/system;
   - component anatomy;
   - interaction/state;
   - responsive behavior;
   - validation/evidence;
   - documentation/process.
5. Route the difference to one stage from the routing map.
6. Select the narrowest durable artifact that should record the decision.
7. Decide whether the fix is:
   - implementation patch;
   - design-system/token change;
   - component contract update;
   - validation update;
   - documentation-only accepted deviation;
   - blocked/needs-decision.
8. Choose the lightest validation profile that can catch the expected regression.
9. Assign an owner and write scope before any parallel or subagent work.

## Reusable Intake Record

Use this record in the active queue or gap register.

```text
mismatch id:
target artifact:
current artifact:
region/component:
observed difference:
step 1 state:
design classification:
routed stage:
durable artifact:
fix type:
owner:
write scope:
validation profile:
required evidence:
terminal state:
```

## Subagent Routing

Subagents may assist Step 2 only when the task is bounded.

Good subagent tasks:

- extract target-region design facts;
- inspect current screenshot/DOM/CSS facts;
- classify mismatches into the routing map;
- audit validation blind spots;
- check whether documents contradict each other.

Implementation subagents are allowed only when:

- the active queue defines a single region/component;
- write scope is disjoint from other workers;
- the main agent owns final integration and accepted-deviation decisions.

## Context Decoupling Rules

Do not let reusable Step 2 guidance depend on:

- a specific selected image name;
- a specific app name;
- exact generated-image text that is too small or ambiguous to verify;
- external skill repositories as binding product requirements;
- closed queues as the current source of truth;
- local CSS values as design-system decisions unless promoted into a durable artifact;
- screenshots that were not tied to a validation command or viewport.

Context-specific details may still exist in queue documents, audits, and target-specific registers. They should not be promoted into this guide unless they apply to future observer UI loops.

## Ambiguity And Conflict Handling

| Problem | Symptom | Required Handling |
|---|---|---|
| target ambiguity | reference image or board is not legible enough | record `needs-decision`, approximate only with rationale |
| stage collision | mismatch could be layout and component work | route to the earlier reusable contract first, then implementation |
| queue conflict | plan says one current step but active queue says another | active queue wins; update the stale document |
| token conflict | production CSS differs from design-system docs | either promote CSS into tokens or mark accepted deviation |
| validation conflict | visual drift is obvious but checks pass | add validation gap before closure |
| subagent conflict | two workers need the same files | keep one owner; make the other task read-only |
| context leakage | app-specific wording appears in a reusable rule | move it to the target-specific queue or audit |

## Exit Criteria

Step 2 is complete when:

- each selected mismatch has one routed stage;
- the durable artifact is named;
- the fix type is known;
- ambiguous target details are terminally classified;
- subagent/write scopes are clear;
- the active queue has enough information to start Step 3.

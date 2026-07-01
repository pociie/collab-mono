# Decision-Oriented Design Artifact Guide

## Purpose

This guide defines how to choose design artifact formats for `Agent Runtime Observer`.

The goal is not to catalog file extensions. The goal is to create the smallest set of artifacts that makes a design decision clear.

Use this guide when a design-system category needs visual or implementation review and it is unclear whether to provide PNG, PDF, HTML, GIF, JSON, CSS, or markdown.

## Skill Candidate Status

This document follows the local `skill-extration-guidelines` as a reusable guideline.

Why it is a skill candidate:

- The same artifact-format decision will repeat across design-system work.
- Good and bad outcomes are distinguishable.
- The decision affects implementation quality and review clarity.
- The workflow can be compressed into rules and checklists.
- Results can be verified by opening the artifacts and checking whether they answer the decision question.

Do not install it as a skill yet. Keep it as a plan/reference document until it has been used in more design iterations and the rules have stabilized.

## When To Use

Use this guide when:

- A design artifact is being created for a product UI, dashboard, design system, or component foundation.
- A single generated image may hide important differences.
- The user needs to choose between design options.
- The category depends on measured values, state differences, interaction timing, implementation tokens, or accessibility behavior.
- The artifact should support later implementation, not only visual preference.

## Core Rule

Do not generate every possible format.

Generate the smallest set of artifacts that makes the decision clear.

File formats are expression tools. They are selected after the decision question and information type are known.

Do not choose a format only because it is convenient to inspect, zoom, or archive. Choose it because the format can express the specific information the user must judge.

## Workflow

### 1. Define The Decision Question

Start by writing the question the artifact must answer.

Examples:

- Does this typography direction support technical inspection and report reading?
- Which spacing option best balances table scanning and evidence readability?
- Can selected, hover, focus, active, and loading states be distinguished?
- Does this motion clarify state change without distracting operators?
- Can this component contract be implemented as reusable primitives?

If the question is vague, do not create artifacts yet.

### 2. Classify The Decision Type

Classify the decision before choosing a format.

| Decision Type | Question Pattern | Example |
|---|---|---|
| Direction decision | Does this style fit the product? | typography mood, color theme |
| Value decision | Which exact value should be used? | row height, padding, duration |
| Comparison decision | Which option is better under the same sample? | density variants, style effects |
| State decision | Are states distinguishable? | default, hover, focus, selected |
| Flow decision | Does time-based change help? | drawer, loading, live update |
| Format decision | Which format expresses the judgment best? | HTML for dynamic states, GIF/WebM for timing |
| Contract decision | Can this become code? | token names, component anatomy |
| Evidence decision | Can reviewers audit the reason? | rationale, source refs, raw trace |

One category may have multiple decision types. Pick the dominant one first.

### 3. Classify The Information Type

Identify what kind of information must be expressed.

| Information Type | What It Means | Common Artifacts |
|---|---|---|
| Visual mood | overall tone and feel | PNG board |
| Measured value | numeric design values | HTML, MD, PNG snapshot |
| Repeated comparison | same UI with controlled changes | HTML, PNG snapshot |
| State sequence | ordered UI states | HTML, sequence PNG |
| Interaction timing | time-based change | GIF, WebM, MP4 |
| Token contract | implementation names and values | MD, CSS, JSON |
| Component anatomy | parts, variants, states | HTML, MD, PNG |
| Review evidence | rationale and verification | MD, screenshots, HTML |

### 4. Choose The Minimum Format Set

Choose only the formats needed for the decision.

Use this as a starting point:

| Decision Need | Required | Optional | Avoid |
|---|---|---|---|
| Fast visual direction | PNG, MD decision note | HTML if generated from code | PDF only for fixed-page distribution |
| Measured values | HTML source, MD criteria | PNG snapshot | generated image as source of truth |
| Subtle visual comparison | HTML source, high-res PNG snapshot | PDF only when page-break review matters | single low-res PNG |
| State comparison | HTML source, state sequence PNG | GIF/WebM if timing matters | single static mood board |
| Motion timing | GIF/WebM/MP4, reduced-motion note | sequence PNG | motion when static states are enough |
| Implementation contract | MD, CSS or JSON tokens | HTML preview | image-only contract |

PDF is not a default review format. Use PDF only when the decision depends on fixed page composition, printable distribution, annotation workflows, or page-break behavior.

### 5. Separate Source, Review, And Contract

Each artifact should have a role.

| Role | Purpose | Formats |
|---|---|---|
| Source artifact | editable/renderable origin | HTML, CSS, JSON |
| Review artifact | human comparison and feedback | PNG, HTML, GIF, WebM, PDF when format-specific |
| Contract artifact | implementation decision | MD, CSS, JSON |

Do not let a review artifact become the only source of truth.

### 6. Verify The Artifact Answers The Question

Before finishing, check:

- Can the user tell what is being compared?
- Are changed variables named directly?
- Is the artifact sharp enough to inspect?
- Does the file format express the required judgment, rather than merely duplicating another artifact?
- Does it preserve the low-badge design direction?
- Are exact values available when the decision depends on values?
- Is there a markdown decision note or criteria document?
- Is the chosen format the minimum useful set?

## Current Project Mapping

### Typography

Decision:

- Does `Technical Inspector` support code/path readability and report-like review?

Information type:

- visual mood
- text hierarchy
- type role comparison

Required:

- PNG board
- markdown decision

Optional:

- HTML or PDF only if the judgment depends on rendered layout behavior or fixed-page distribution

Avoid:

- GIF or video
- token JSON before the direction is selected

### Color Theme

Decision:

- Does `High Clarity` make status readable without making the UI feel like an alert wall?

Information type:

- visual mood
- semantic tone comparison
- token mapping

Required:

- PNG board
- markdown decision

Optional:

- CSS or JSON token draft after final values are chosen
- PDF only if the theme must be reviewed as a fixed-page handoff artifact

Avoid:

- color-only status examples

### Density And Spacing

Decision:

- Which spacing rhythm best balances table scanning, evidence readability, and low-badge status expression?

Information type:

- measured value
- repeated comparison
- responsive behavior

Required:

- HTML source
- PNG snapshot
- markdown criteria and decision

Optional:

- PDF only if fixed-page distribution or annotation is required

Avoid:

- generated mood image as the decision artifact
- GIF, because timing is not the decision

Current selected direction:

- `Evidence Expanded`

### Style Effects

Decision:

- Which effect system best distinguishes selected, hover, focus, active, raw trace, and evidence surfaces without badge-heavy UI?

Information type:

- subtle visual comparison
- state sequence
- effect token mapping

Required:

- HTML source
- state sequence PNG
- markdown criteria and decision

Optional:

- high-resolution PNG preview
- GIF/WebM only if transition timing or animation behavior becomes the decision
- PDF only if a fixed-page handoff is explicitly needed

Avoid:

- single generated PNG as the final basis for selection
- decorative gradients, glow, or heavy shadows

Current selected direction:

- `Evidence Inset`

### Motion Interaction

Decision:

- Does motion clarify system state or interaction causality?

Information type:

- interaction timing
- state change
- reduced-motion fallback

Required:

- state sequence
- reduced-motion rule

Optional:

- GIF, WebM, or MP4 when timing must be reviewed

Avoid:

- motion artifacts for static state decisions

### Component Foundations

Decision:

- Can selected design-system decisions become reusable primitives?

Information type:

- component anatomy
- state vocabulary
- implementation contract

Required:

- markdown component contract
- HTML source or preview when visual state comparison is needed

Optional:

- PNG snapshot or HTML preview when component state comparison is visual
- PDF only when a fixed-page handoff is explicitly needed

Avoid:

- image-only component specifications

## Low-Badge Constraint

All artifacts in this design system must preserve the low-badge direction.

- Do not use decorative badges, chips, or status pills as the default status UI.
- Functional controls are allowed: filters, segmented controls, buttons, toggles.
- Status should be communicated with inline text, table columns, state markers, row treatment, panel hierarchy, timeline markers, and detail copy.

## Validation Checklist

Use this checklist before considering an artifact complete.

- The decision question is written.
- The decision type is identified.
- The information type is identified.
- Required formats are minimal.
- Optional formats are justified.
- Avoided formats are noted when relevant.
- Source, review, and contract artifacts are not confused.
- The artifact is readable at the expected zoom level.
- Low-badge rules are preserved.
- A markdown decision or criteria file records the result.

## Avoid

- Creating all possible formats just because they are available.
- Treating file extensions as the starting point.
- Using generated PNGs as source of truth for measured values.
- Using GIF/video when a static state sequence answers the question.
- Leaving implementation tokens only inside images.
- Creating artifacts that look polished but do not answer a decision question.

## Skill Extraction Review

Before promoting this guide into a reusable skill, answer:

- Has this format-selection workflow been reused across multiple design categories?
- Did it prevent unclear or low-signal artifacts?
- Can another agent apply it without this project context?
- Are validation criteria concrete enough?
- Can long examples be moved into references?
- Does a future `description` clearly say when to use the skill?

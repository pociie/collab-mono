# Legacy Design Source Skills

## Purpose

This reference records former design skill bundles whose guidance now supports
the frontend design-source loop.

These entries are converted as reference evidence, not as new role profiles.
Use them only when the current loop needs their design-source perspective.

## Converted Reference Sources

| Former Bundle              | Loop Use                                                                                                     | Status              |
| -------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------- |
| `design-brief`             | design brief dimension resolution, ambiguity reduction, DESIGN.md source framing                             | converted-reference |
| `frontend-design`          | production UI design-source expectations, typography and layout discipline                                   | converted-reference |
| `frontend-ui-engineering`  | component architecture, accessibility, state, design-system adherence, and AI-aesthetic avoidance            | converted-reference |
| `web-design-guidelines`    | product UI standards for layout, typography, color, motion, and accessibility                                | converted-reference |
| `api-and-interface-design` | stable interface and contract thinking for component props, frontend/backend boundaries, and public surfaces | converted-reference |

## Usage Rules

- Use `design-brief` evidence when a frontend surface lacks a stable design
  brief or has vague design direction.
- Use frontend UI guidance when promoting component contracts, layout policy,
  typography roles, accessibility expectations, and token roles.
- Use `api-and-interface-design` only for contract/interface shape; do not let
  this design-source loop own backend API implementation.
- Keep provider-specific media generation, Figma operation, template examples,
  and runtime visual scorecards outside this reference.

## Guardrails

- Do not copy closed design vocabularies from legacy prompt bodies as hard
  package schema unless the design-source schema is updated.
- Do not overwrite existing design brief templates with legacy prompt output.
- Do not promote catalog-only upstream installation notes into loop execution
  rules.
- Do not add a new role profile until a distinct output contract appears.

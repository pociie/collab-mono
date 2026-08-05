# Phase 4B Run Context

## selected_plan

`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`

## bounded_scope

- executable component-recipe preview and reset
- live observer recipe registry projection
- strict MCP recipe generation and image-reference conversion contracts
- durable recipe selection without source approval
- bounded follow-up generation controls
- package, repository, and browser validation

## safety_boundary

- provider output may select only pinned recipe IDs and closed typed props
- renderer code and graph AST never cross the provider contract
- preview is React state-driven and resettable
- selection records design intent only
- `sourceApplyAllowed` remains `false`
- the browser router exposes no variant acceptance or direct source-apply command
- missing image-provider capability remains explicitly unavailable

## participating_roles

The coordinator integrated finding and implementation packets from the
placement-protocol, observer-drop-zones, and editor-placement-model workers.
All shared-worktree changes were reviewed and validated at fan-in.

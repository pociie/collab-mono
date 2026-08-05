# Phase 10 Conversation Recovery And Accessibility Context

## objective

Recover an interrupted durable conversation without reusing a queued turn, and
close the editor-chrome accessibility gap across every supported display-system
color theme and font scale.

## selected_write_scope

- interrupted conversation recovery contract, store operation, and MCP tool
- browser-safe API routing and user-driven retry UI
- recovery hydration and exact terminal transition tests
- gallery theme/font-scale contrast and overflow smoke
- Design Editor-local primary-action contrast token
- plan checkpoint and validation evidence

## safety

- recovery can only target the exact queued turn revision
- the interrupted assistant turn becomes terminal before a new turn is reserved
- idempotency replay cannot dispatch a second recovery
- no source-apply or source-acceptance tool is exposed to the browser
- shared display-system theme tokens are not modified
- no paid image provider request is used by this validation

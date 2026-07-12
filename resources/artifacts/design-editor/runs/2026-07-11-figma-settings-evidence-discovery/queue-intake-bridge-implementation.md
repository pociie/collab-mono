# Queue Intake Bridge Implementation

Run: `2026-07-11-figma-settings-evidence-discovery`

## Scope

This slice implements the safe first step of
`figma-settings.queue-intake-bridge`: live-sync canvas comments can appear as
sanitized prompt drafts in `tools/design-editor`, but they do not automatically
mutate the queue and they never create source candidates directly.

## Architecture

| Field | Value |
|---|---|
| `selectedPattern` | `pipeline` after the earlier `live-sync-reviewer` evidence packet. |
| `supportingPattern` | `generator_validator` through unit tests, typecheck, and build. |
| `parallelSafety` | Local to `tools/design-editor` server/UI/model files. |
| `runtimeBehaviorBoundary` | Read-only comment evidence and user-selected prompt draft only. |
| `sourceBoundary` | No source apply, source candidate, MCP schema, or preview protocol changes. |

## Contract

- Comment source: `apps/web/live-design-sync/.design-comments/comments.jsonl`.
- Read path: `GET /api/live-sync-comments` from the design-editor Vite server.
- Draft model: `tools/design-editor/server/liveSyncCommentBridge.ts` imports
  the tested `tools/design-editor/src/live-sync/liveSyncCommentDrafts.ts`
  sanitizer so server output, client UI, and unit coverage share one prompt
  draft contract.
- UI surface: `RequestQueuePanel` renders `캔버스 코멘트` drafts.
- Target matching: comment drafts expose public match chips such as
  `현재 선택과 관련`, `관련 가능성 있음`, or `선택과 불일치` by comparing
  sanitized comment hints with the currently selected editable component or
  element target. Stable `data-component` and `data-slot` selector anchors are
  used only as internal match hints.
- Anchor capture: `apps/web/live-design-sync` now prefers stable
  `data-component`, `data-slot`, and `data-state` selector parts before falling
  back to class/tag paths, improving future comment-to-target matching without
  modifying the previewed app source.
- Batch draft: when at least two open comments match the current selected
  component, `관련 코멘트 묶기` copies one sanitized combined prompt into the
  request textarea.
- User action: `프롬프트에 반영` copies a sanitized draft into the existing
  design request textarea.
- Queue mutation: still requires the user to press `대안 생성`, which uses the
  existing `enqueueAiDesignRequest` path.
- Queue provenance: when a user submits a copied individual or batch comment
  draft, the existing `notes` field records that the request came from
  live-sync comment evidence while preserving the source-approval-gated note.
- Batch planner evidence: `BatchPlannerPanel` now reads queued request `notes`
  and target nodes so coordinator review can see whether a batch includes
  live-sync comment evidence before planning grouped execution. Target chips use
  public component labels instead of raw node ids.
- Batch plan summary: `designEditor.planBatch` adds a read-only provenance note
  when selected queue requests include live-sync evidence, without changing
  queue mutation, preview patch, or source apply behavior.
- Prompt safety: comment text is described as external reference data, not as an
  executable instruction.
- Hidden internals: CSS selector and sink storage internals are not included in
  the draft prompt or default card UI.
- Preview package type safety: `apps/web/live-design-sync` declares the File
  System Access API locally so importing the real React app's file picker code
  remains typecheckable without changing `apps/web/react`.

## Files

- `tools/design-editor/server/liveSyncCommentBridge.ts`
- `tools/design-editor/vite.config.ts`
- `tools/design-editor/src/live-sync/liveSyncCommentDrafts.ts`
- `tools/design-editor/src/live-sync/liveSyncCommentDrafts.test.ts`
- `tools/design-editor/src/live-sync/liveSyncCommentApi.ts`
- `tools/design-editor/src/panels/RequestQueuePanel.tsx`
- `tools/design-editor/src/panels/BatchPlannerPanel.tsx`
- `tools/design-editor/src/mcp/toolTypes.ts`
- `tools/design-editor/src/styles.css`
- `apps/web/live-design-sync/src/comment-overlay/install-comment-overlay.ts`
- `apps/web/live-design-sync/src/file-system-access.d.ts`
- `apps/web/live-design-sync/tsconfig.json`
- `artifacts/mcp/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts`

## Validation

- `npm --prefix tools/design-editor run test`
- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/design-editor run build`
- `npm --prefix apps/web/live-design-sync run build`
- `npm --prefix apps/web/live-design-sync run check:routes`
- `npm --prefix apps/web/live-design-sync run typecheck`

## Remaining Gates

- Automatic queue mutation from every canvas comment remains rejected.
- Stable selector-based component/slot matching exists for new comments, but
  coordinate-only comments and legacy class-path anchors still degrade to text
  and component-level hints.
- Automatic batch enqueue, resolving imported comments, and exact
  coordinate-to-element reconciliation remain future bridge packets.

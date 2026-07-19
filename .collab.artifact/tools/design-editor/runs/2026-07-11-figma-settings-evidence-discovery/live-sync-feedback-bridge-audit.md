# Live Sync Feedback Bridge Audit

Run: `2026-07-11-figma-settings-evidence-discovery`

## Purpose

Review how `apps/web/live-design-sync` can support the design-editor loop
without turning canvas comments into unreviewed executable instructions.

The current package is useful as a design review surface because it can build a
zero-touch static preview, inject a comment overlay, and persist clicked element
anchors to a local sink. The design editor should consume that information as
evidence first, then optionally promote selected comments into queue requests
through an explicit coordinator packet.

## Selected Architecture

| Field | Value |
|---|---|
| `selectedPattern` | `fan_out_fan_in` reviewer packet under the Figma settings loop. |
| `nestedPattern` | `expert_pool` role: `live-sync-reviewer`. |
| `validationPattern` | `generator_validator` if a bridge implementation is accepted. |
| `parallelismLimit` | 1 live-sync reviewer during evidence collection; can run in parallel with UI, selection, MCP, and validation reviewers. |
| `runtimeBehaviorBoundary` | Evidence and optional queue-intake planning only. No app source mutation and no source apply. |

## Evidence

| Source | Finding | Design Editor Implication |
|---|---|---|
| `apps/web/live-design-sync/README.md` | The package stages a static interactive preview and explicitly preserves zero-touch behavior for the source React app. | Any design-editor bridge should avoid adding source files to the previewed app and should treat the package as a feedback adapter. |
| `apps/web/live-design-sync/src/comment-overlay/install-comment-overlay.ts` | Comments capture route, view, selector, module hint, text sample, and element rect. | These fields can seed design-editor selected target chips, evidence attachments, and prompt context. |
| `apps/web/live-design-sync/check-routes.mjs` | Route drift is already guarded before build/sync. | Bridge validation should include route drift checks when live-sync files change. |

## Promotion Options

| Option | Description | Decision |
|---|---|---|
| diagnostics-only | Show or export canvas comments as review evidence attached to a run. | safe first step |
| queue request draft | Convert selected comments into editable prompt drafts with target chips and quoted evidence. | acceptable after prompt sanitization and anchor mapping |
| direct queue mutation | Automatically enqueue every canvas comment as a design request. | reject for now |
| source planning input | Let comments create source candidates directly. | reject; comments are external review data |

## Required Bridge Contract

Before implementation, the coordinator should define:

- comment source path and read format;
- prompt sanitization rule, because comment text is external data;
- anchor-to-design-target mapping using selector, route, module hint, and rect;
- queue card shape for imported review comments;
- deduplication and batch grouping rule;
- validation commands and label-leak checks;
- failure behavior when a comment cannot map to a stable editable target.

## Suggested Next Packet

```yaml
packetId: figma-settings.queue-intake-bridge
pattern: pipeline
owner: queue-prompt-agent
supportingReviewer: live-sync-agent
scope: Convert selected live-sync comments into design-editor queue drafts.
allowedFiles:
  - tools/design-editor/src/panels/RequestQueuePanel.tsx
  - tools/design-editor/src/state/queueStore.ts
  - tools/design-editor/src/mcp/toolTypes.ts
  - apps/web/live-design-sync/README.md
blockedFiles:
  - apps/web/react/**
  - tools/agent-runtime-observer/src/**
  - .collab.artifact/tools/design-editor/runs/*/source-apply-work-packets.json
parallelSafety: serial-required after bridge contract freeze
validationCommands:
  - npm --prefix tools/design-editor run typecheck
  - npm --prefix tools/design-editor run test
  - npm --prefix tools/design-editor run smoke:shell
  - node apps/web/live-design-sync/check-routes.mjs
```

## Implemented First Step

The first safe bridge step is now implemented:

- `tools/design-editor/server/liveSyncCommentBridge.ts` reads
  `apps/web/live-design-sync/.design-comments/comments.jsonl` through a
  read-only design-editor server endpoint.
- `tools/design-editor/src/live-sync/liveSyncCommentDrafts.ts` converts open
  comments into sanitized prompt drafts and treats comment text as external
  reference data.
- `tools/design-editor/src/panels/RequestQueuePanel.tsx` shows `캔버스 코멘트`
  draft cards and lets the user explicitly copy one into the existing request
  textarea.
- `apps/web/live-design-sync/src/file-system-access.d.ts` keeps the preview
  package typecheckable while it imports the real React app's local file picker
  code. The type shim stays in the preview package, preserving the zero-touch
  rule for `apps/web/react`.
- Queue mutation still happens only when the user submits the normal design
  request form.
- CSS selectors and sink storage internals stay out of the default UI and
  generated prompt draft.

Validation:

- `npm --prefix tools/design-editor run test`
- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/design-editor run build`
- `npm --prefix apps/web/live-design-sync run check:routes`
- `npm --prefix apps/web/live-design-sync run typecheck`
- `npm --prefix apps/web/live-design-sync run build`

## Stop Conditions

- Stop if comment text is treated as an instruction instead of review data.
- Stop if the bridge needs to mutate `apps/web/react` or
  `tools/agent-runtime-observer` source directly.
- Stop if selected comments cannot map to stable design targets and no
  diagnostics-only fallback exists.
- Stop if queue import would expose raw sink internals in default UI.

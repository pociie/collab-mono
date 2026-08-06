# Phase 34 Scope

## Objective

Make a Design Editor comparison session restore the exact preview state that
was active when comparison began. A source-owned default reset is not an exact
baseline when style operations or an app-owned component-recipe renderer were
already active.

## Owners

- `@collab/app-design-preview`: baseline domain receipt, ports, atomic composite
  adapter, and preview protocol.
- Agent Runtime Observer: app-owned correlation recipe renderer snapshot and
  restore behavior.
- Design Editor: comparison-session capture, UI state coordination, restore,
  release, and receipt projection in the gallery.
- Preview-host smoke: authenticated browser evidence against an explicitly
  selected current-worktree preview overlay.

## Invariants

- The receipt is content addressed with SHA-256 and immutable to consumers.
- DOM preview operations and renderer state are one logical baseline.
- A modified or unknown receipt causes no mutation.
- Partial restore attempts compensation and reports its outcome.
- Restore remains preview-only and never authorizes source apply.
- Existing local runtimes are not stopped for validation; temporary overlays
  are stopped after evidence is captured.

## Stop condition

Do not close the phase if the browser only shows a frozen target label or a
source-default reset. It must render a runtime receipt returned by the preview
host that owns the actual state.

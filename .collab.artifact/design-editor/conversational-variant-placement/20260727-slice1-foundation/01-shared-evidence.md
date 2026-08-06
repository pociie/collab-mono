# Slice 1 Shared Evidence

## current_state

- `RequestQueuePanel.tsx` owns a selected-target-only textarea, canvas-comment
  drafts, fixed variant cards, and edit history in one component.
- `DesignEditorApp.tsx` stores `AiDesignVariant[]` locally and wires enqueue,
  generation, preview, accept, and discard.
- the current provider prompt requests `1 to 3` CSS-variable-only variants.
- the current provider response accepts a model-authored `targetSelector` and
  needs target/control/value validation before its operation vocabulary grows.
- current artifacts are `design-editor/ai-design-variants/v1` with no
  conversation thread, direction plan, adaptive count, revision, or idempotency
  aggregate.
- Design Editor already imports display-system browser composition and the
  three public CSS assets from `main.tsx`.
- `PreviewFrame` already bridges display preferences to the preview iframe.

## selected_contract_direction

- keep legacy `AiDesignVariant` readable
- add tool-local ideation and image-concept contracts without changing
  chat-gateway or display-system public surfaces
- use deterministic, pure direction/count planning before any image provider
  adapter
- add a gallery shell that can render reference image concepts and executable
  variants distinctly
- keep provider-unavailable and test fixtures visibly separate from successful
  production generation
- integrate existing variant preview first; structural placement remains later

## baseline_validation

- dependency bootstrap: `npm ci --ignore-scripts` completed from the root
  lockfile without changing the lockfile. The local Node/npm versions are newer
  than the repository-declared engines, so the install emitted an `EBADENGINE`
  warning that remains an environment note rather than a source failure.
- prerequisite package build:
  `npm --prefix apps/components/supporting-domain/tool-runtime run build`
  passed, including `display-system` and `design-preview`.
- `npm --prefix apps/tools/design-editor run typecheck` passed after the
  prerequisite build.
- `npm --prefix apps/tools/design-editor run test -- --run` passed:
  17 files, 57 tests.
- `npm --prefix apps/agent/collab-agent-mcp run build` passed after the
  `tool-runtime` prerequisite build.
- Display System typecheck and tests passed: 2 files, 6 tests.

## open_decisions_for_fan_in

- exact safest compatibility shape between `AiDesignVariant` and the new
  concept-set model
- first provider-safety allowlist that can be implemented from current editable
  property evidence without blocking all existing variants
- minimum app-state changes required to mount conversation and gallery without
  rewriting unrelated panels
- CSS/layout scope needed for a display-system-consistent modal without
  reformatting the existing stylesheet

## worker_output_contract

Each review worker writes only its named packet with:

- role
- scope
- execution_provenance
- evidence_inspected
- accepted_findings
- rejected_findings
- unresolved_decisions
- implementation_recommendations
- validation_refs
- residual_risk

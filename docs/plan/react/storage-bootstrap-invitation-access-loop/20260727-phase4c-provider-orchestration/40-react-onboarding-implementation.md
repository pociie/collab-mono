# React Onboarding Implementation

## Scope

Implemented the first runnable onboarding slice in `apps/web/react` against the
accepted Admin bootstrap/session DTOs and the application Display System.

## Result

The startup gate now:

1. reads coarse bootstrap status;
2. reads the opaque server session before mounting workspace queries;
3. presents the stable `시작하기` Welcome action;
4. unlocks setup with a one-time bootstrap token;
5. tests and stores a Notion credential through the protected Admin endpoint;
6. collects first administrator, team, project, and work-area intent;
7. displays provider-operation failure or review state;
8. completes bootstrap, presents one-time recovery material outside query or
   persistent browser state, and installs the returned opaque session only
   after the operator confirms safe storage;
9. enters existing authenticated project/workspace selection.

Notion requires the administrator to choose an explicit confirmed page parent.
It does not discover or select an arbitrary first page. Obsidian remains
visible but disabled because atomic create-if-absent is not proven.

Credential values live only in component-local state and are cleared in
`finally` after the test request. They are not stored in React Query, Zustand,
local storage, URLs, selectors, or captured artifacts.

## Display System And Accessibility

- All onboarding styles use semantic application variables for surface, text,
  intent, spacing, radius, elevation, typography, focus-compatible controls,
  and motion timing.
- The layout collapses to one column at narrow widths and respects reduced
  motion.
- Forms use labels, password inputs, disabled/pending state, visible alerts,
  and status regions.
- Stable review selectors include `onboarding-welcome`, `onboarding-shell`,
  `welcome-primary-action`, and `setup-review`.

## Validation

```text
npm --prefix apps/web/react run lint
# passed with four pre-existing warnings in App/ToolsPanel/PresetToolRuntimeProvider

npm --prefix apps/web/react run build
# passed
```

The existing bundle-size warning remains unrelated to this slice.

## Residuals

- Browser accessibility-tree and responsive review evidence is recorded in the
  Phase 4C browser review report.
- Invitation entry and owner member/invitation administration belong to Phase
  6 and are not simulated in this UI.
- Recovery code redemption/reissue is not yet implemented.

# Phase 3 Preview Placement Finding Packet

## role

`preview-placement-agent`

## execution_provenance

| Agent                           | Scope                                                | Result    |
| ------------------------------- | ---------------------------------------------------- | --------- |
| `/root/placement_protocol`      | design-preview hit-test protocol and host adapter    | completed |
| `/root/observer_drop_zones`     | observer registered drop-zone projection             | completed |
| `/root/editor_placement_model`  | editor coordinate, decision, and session pure models | completed |
| `/root`                         | cross-module integration and browser smoke           | completed |

The three workers wrote disjoint source scopes. The coordinator owned
`DesignEditorApp.tsx`, `PreviewFrame.tsx`, the browser smoke, and final
cross-module safety decisions.

## accepted_findings

- `hit-test` is an additive, opt-in preview request kind.
- handshake advertises drop zones only when the host supplies a hit-test port.
- the observer exposes only the module-priority and runtime-correlation root
  components as placement zones.
- capabilities use `style-variant:<nodeId>` rather than a broad style
  capability.
- browser execution is allowed only when the immutable provider validation
  selector equals the registered drop-zone selector.
- drag sessions freeze a non-negative layout revision and reject stale
  revisions.
- drag start refreshes the host handshake before freezing the revision.
- geometry revision changes only when the document or registered-zone geometry
  changes; observer callback timing and content-only mutations do not create
  false stale-layout failures.

## rejected_findings

- accepting provider-authored selectors
- arbitrary DOM hit testing
- broad cross-target style capabilities
- structural insertion or reorder in Phase 3
- applying an image concept as an executable variant
- source candidate or source approval creation on pointer drop

## residual_risk

- keyboard placement currently starts the placement surface but does not yet
  provide keyboard traversal between multiple zones.
- non-root style variants require a separately registered, selector-matched
  zone; they are not silently retargeted to a root.
- structural graph recipes remain Phase 4 work.

# Slice 1 Run Context

## selected_slice

Implement the first bounded foundation from
`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`:
contract safety, tool-owned ideation planning, display-system themed
conversation/gallery UI, existing executable variant comparison, and explicit
separation from source approval.

## execution

- source revision: `6e86d98`
- source-control mode: `continue_current_branch`
- execution mode: `orca_orchestration`
- coordinator owns shared contracts and integration files
- review workers write only their named finding packets
- implementation workers, if dispatched after fan-in, receive disjoint file
  scopes

## in_scope

- `apps/tools/design-editor`
- `apps/agent/collab-agent-mcp/src/design-editor`
- focused tests and smoke assertions for the selected slice
- generated run evidence under this directory

## out_of_scope_for_this_slice

- preview hit-test/drop protocol
- structural DOM insertion/reorder
- graph recipe renderer
- confirmed source-file apply
- public chat-gateway or display-system contract changes
- root workspace, root TypeScript, or deployment-target changes

## hard_invariants

- provider-authored selectors/properties are not broader than the selected
  promoted target and its declared controls
- image concepts are reference-only
- Design Editor chrome consumes display-system public tokens and preferences
- generated-image art direction does not inherit Editor theme unless explicitly
  requested
- variant selection does not imply source approval
- no source file write is reachable from the new UI

## validation_targets

```sh
npm --prefix apps/tools/design-editor run typecheck
npm --prefix apps/tools/design-editor run test
npm --prefix apps/tools/design-editor run build
npm --prefix apps/agent/collab-agent-mcp run build
npm --prefix apps/components/supporting-domain/display-system run typecheck
npm --prefix apps/components/supporting-domain/display-system run test
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:shell
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:preview-host
npm run typecheck
npm run fitness
```

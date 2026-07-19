# Workspace Model

## Boundary

- Package: `@collab/feature-workspace-model`
- Boundary key: `feature-workspace-model`
- Source path: `apps/components/core-domain/workspace`
- Governance role: `core-domain`
- Shape: `full-hexagonal`

This module owns the core domain language for workspace documents, mission
drafts, goal workspaces, saved missions, workflow event listening, and workspace
storage contracts.

## Responsibilities

- Compile workspace documents into structures that mission and goal workflows
  can use.
- Create and open mission drafts from workspace document context.
- Project mission, goal, workflow, and document state into serializable
  workspace read models.
- Expose inbound contracts for document compilation, mission creation, saved
  mission access, goal workspace access, workflow event listening, and workspace
  storage.
- Provide composition factories for binding workspace use cases to storage,
  readers, and event listeners.

## Does Not Own

- Team membership, project enrollment, agent activation, or personal settings.
- Agent runtime driver execution, workflow planning internals, or model
  interaction.
- Conversation channels, chat prompts, or adjustment settlement.
- Report event journals, publication evidence storage, or provenance traversal.
- HTTP, RSC, Dapr, NestJS, or browser runtime startup.

## Provided Collaborations

- Inbound Port: document, mission, goal workspace, saved mission, workflow
  listener, and storage use-case contracts.
- Read Model: workspace document, mission, goal, workflow, storage, and
  dashboard projections.
- Composition Bundle: factories and role ports for assembling workspace feature
  use cases with concrete storage and reader implementations.

## Consumed Collaborations

- Outbound Port: workspace storage writers/readers, document graph readers,
  workflow event listeners, report-evidence flushers, and cache capabilities.
- Read Model: team/workspace context and agent-runtime identifiers when needed
  to build mission or goal projections.
- Runtime Adapter: concrete storage, HTTP, RSC, and event implementations
  supplied outside the core-domain boundary.

## Public Surfaces

| Subpath                                       | Purpose                                |
| --------------------------------------------- | -------------------------------------- |
| `@collab/feature-workspace-model`             | Feature id plus public namespaces.     |
| `@collab/feature-workspace-model/inbound`     | Stable inbound use-case contracts.     |
| `@collab/feature-workspace-model/read-model`  | Serializable workspace projections.    |
| `@collab/feature-workspace-model/composition` | Composition bundle for feature wiring. |

Prefer explicit subpaths for collaborators. Do not deep-import private
`domain`, `application`, `adapters`, or concrete storage implementation files.

## Structure Notes

This is a core-domain module. Runtime service packages should serialize and
transport workspace models; they should not move HTTP, RSC, Dapr, or storage
startup concerns back into this boundary.

## Validation

```sh
npm --prefix apps/components/core-domain/workspace run typecheck
npm --prefix apps/components/core-domain/workspace run test
npm --prefix apps/components/core-domain/workspace run lint
npm run fitness:module-docs
```

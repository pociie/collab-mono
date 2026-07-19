# Team Collaboration

## Boundary

- Package: `@collab/feature-team-collaboration`
- Boundary key: `feature-team-collaboration`
- Source path: `apps/components/core-domain/team-collaboration`
- Governance role: `core-domain`
- Shape: `full-hexagonal`

This module owns the core domain language for teams, projects, work areas,
member roles, team workspace context, agent settings, and collaboration harness
configuration.

## Responsibilities

- Model team formation, member enrollment, role reassignment, and team archive
  policy.
- Model project enrollment, work-area availability, repository connections, and
  knowledge-source attachment.
- Model team and personal agent settings that are needed to operate a team
  collaboration context.
- Expose inbound contracts for team, project, work-area, storage, agent-setting,
  and harness configuration use cases.
- Provide read models for navigation, dashboards, workspace context, work-area
  catalog, personal settings, and agent settings.

## Does Not Own

- Agent runtime execution, workflow planning internals, or quality-improvement
  loops.
- Conversation channels, chat history, or instruction routing.
- Workspace document, mission, and goal lifecycle.
- HTTP, RSC, NestJS, storage adapter implementation, or process startup.
- Provenance traversal, report event journals, or publication evidence storage.

## Provided Collaborations

- Inbound Port: team, project, work-area, agent-setting, personal-setting,
  storage, and harness configuration contracts.
- Read Model: team navigation, dashboard, workspace context, work-area catalog,
  agent-setting, personal-setting, and storage status DTOs.
- Composition Bundle: factories and role ports for assembling feature use cases
  with repositories, readers, and event publishers.

## Consumed Collaborations

- Outbound Port: team/project/harness repositories, storage readers, agent
  readers, metric catalog readers, and event publishers.
- Read Model: agent-runtime identifiers and work-area concepts are consumed by
  ID or adapter contract, not by importing runtime internals.
- Runtime Adapter: concrete storage and settings implementations supplied by a
  runtime app composition root.

## Public Surfaces

| Subpath                                          | Purpose                                     |
| ------------------------------------------------ | ------------------------------------------- |
| `@collab/feature-team-collaboration`             | Feature id plus public namespaces.          |
| `@collab/feature-team-collaboration/inbound`     | Stable inbound use-case contracts.          |
| `@collab/feature-team-collaboration/read-model`  | Serializable team and settings projections. |
| `@collab/feature-team-collaboration/composition` | Composition bundle for feature wiring.      |

Prefer explicit subpaths for collaborators. Do not deep-import private
`domain`, `application`, `adapters`, or storage implementation files.

## Structure Notes

This is a core-domain module even when a runtime app exposes team APIs. Keep
runtime transport and storage wiring in the runtime app; keep durable team
policy and collaboration language here.

## Validation

```sh
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run lint
npm run fitness:module-docs
```

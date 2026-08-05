# Team Collaboration

## Boundary

- Package: `@collab/feature-team-collaboration`
- Boundary key: `feature-team-collaboration`
- Source path: `apps/components/core-domain/team-collaboration`
- Governance role: `core-domain`
- Shape: `full-hexagonal`

This module owns the core domain language for teams, projects, work areas,
member roles, team invitations, team workspace context, agent settings, and
collaboration harness configuration.

## Responsibilities

- Model team formation, member enrollment, role reassignment, and team archive
  policy.
- Model invitation issue, expiry, revocation, rotation, claim, redemption, and
  stuck-redemption detection without owning sessions.
- Define provider-neutral high-entropy invitation-code protection, hash-only
  access records, revision-conditional one-winner claims, protected audit
  evidence, and resumable stuck-redemption contracts.
- Materialize a claimed invitation's immutable user and `member | observer`
  membership intent idempotently before security completion, using exact stable
  identities and redacted deterministic receipts.
- Model project enrollment, work-area availability, repository connections, and
  knowledge-source attachment.
- Model team and personal agent settings that are needed to operate a team
  collaboration context.
- Expose inbound contracts for team, project, work-area, storage, agent-setting,
  invitation, and harness configuration use cases.
- Expose bounded provider-neutral first-directory provisioning contracts while
  keeping provider credentials and resource bodies outside public receipts.
- Provide read models for navigation, dashboards, workspace context, work-area
  catalog, invitations, personal settings, and agent settings.

## Does Not Own

- Agent runtime execution, workflow planning internals, or quality-improvement
  loops.
- Conversation channels, chat history, or instruction routing.
- Workspace document, mission, and goal lifecycle.
- HTTP, RSC, NestJS, storage adapter implementation, or process startup.
- Invitation-code delivery or retention, pepper/key persistence, server
  sessions, HTTP controllers, or a second runtime control journal.
- Invitation redemption orchestration: Admin owns calling claim, protected
  membership materialization, durable security completion, and session issue in
  that order.
- Provenance traversal, report event journals, or publication evidence storage.

## Provided Collaborations

- Inbound Port: team, project, work-area, invitation, agent-setting,
  personal-setting, storage, and harness configuration contracts.
- Read Model: team navigation, dashboard, workspace context, work-area catalog,
  invitation, agent-setting, personal-setting, and storage status DTOs.
- Composition Bundle: factories and role ports for assembling feature use cases
  with repositories, readers, event publishers, and Team directory
  provisioners, plus injectable invitation-security repositories and audit
  publishers, and a protected claim-to-membership collaboration.

## Consumed Collaborations

- Outbound Port: legacy synchronous team/project/harness repositories,
  asynchronous idempotent team-directory collaborations, storage readers,
  bounded Team directory provisioning, agent readers, metric catalog readers,
  event publishers, invitation-code protection, revision-conditional
  invitation-security persistence, and protected security audit evidence.
- Outbound Port: exact user and team-plus-user membership presence, with Notion
  API `2025-09-03` as an explicit adapter over persisted directory bindings.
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

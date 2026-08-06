# Team API

## Boundary

- Package: `@collab/app-admin`
- Boundary key: `app-admin`
- Source path: `apps/components/generic-sub-domain/admin`
- Governance role: `runtime-app`
- Shape: `runtime-app`

This module owns the runtime API surface that composes team-collaboration and
agent-runtime contracts into HTTP, RSC, CQRS, storage, and local settings
adapters.

## Responsibilities

- Start the team API runtime process and NestJS module.
- Expose team navigation, dashboard, work-area, workspace context, personal
  settings, agent settings, storage, and health read/write capabilities.
- Own the transport-neutral bootstrap, session, system-permission, secret, and
  audit control plane used to secure later administration workflows.
- Own bootstrap orchestration and its durable operation journal, bootstrap
  completion, normal-session issuance, encrypted terminal handoff, and
  one-time recovery-material delivery.
- Coordinate provider work through application ports while Team owns Team
  directory and membership mutations and Workspace owns Workspace storage and
  document mutations.
- Resolve browser and exact service/OBO request authority, enforce Team scope,
  observer write restrictions, storage permission, trusted Origin, and bounded
  non-enumerating errors at Admin-owned HTTP and Team RSC adapters.
- Compose CQRS handlers, RSC components, runtime options, read-model providers,
  storage providers, and personal settings providers.
- Provide service-client exports for other runtime apps that call the team API.
- Keep runtime transport and storage implementation outside the core team
  collaboration domain.

## Does Not Own

- Team collaboration domain invariants and feature use cases.
- Agent runtime domain policy or execution driver implementation.
- Workspace mission, goal, and document lifecycle.
- Plugin catalog service logic, report events, or provenance traversal.
- Team directory or membership provider policy and mutations, or Workspace
  storage and document provider policy and mutations. Admin sequences those
  collaborations during bootstrap without taking ownership of their domain
  behavior.
- The wider Phase 7 service-identity migration outside Admin's own adapters.

## Provided Collaborations

- Inbound Port: team API read/write contracts exported through `inbound`.
- Read Model: team navigation, dashboard, workspace context, settings, work-area,
  plugin setting, and storage DTOs exported through `read-model`.
- Security HTTP: coarse bootstrap status, one-winner setup unlock/projection,
  opaque normal-session lookup/logout, and explicitly local dev-picker login.
- Request Authority: the locked `RequestAuthority` decision contract through
  `inbound`; browser authority comes only from `collab_session`, while service
  capability and audience come only from server-side identity configuration.
- Client Adapter: outbound HTTP client exports from the root entry.
- Composition Bundle: runtime provider modules and composition exports.

## Consumed Collaborations

- Inbound Port: team-collaboration and agent-runtime contracts.
- Read Model: team, agent, settings, and storage projections from the owning
  feature packages.
- Runtime Adapter: NestJS, CQRS, HTTP, RSC, local settings, and storage adapters.
- Security Adapter: strict local control persistence, opaque session material,
  bounded redacted storage configuration, and authenticated encrypted secret
  storage with versioned replacement behind application ports.

## Public Surfaces

| Subpath                         | Purpose                                                               |
| ------------------------------- | --------------------------------------------------------------------- |
| `@collab/app-admin`             | Compatibility Team API entry and client exports.                      |
| `@collab/app-admin/inbound`     | Transport-neutral inbound requests, ports, and command contracts.     |
| `@collab/app-admin/read-model`  | Immutable bootstrap, session, capability, and Team projections.       |
| `@collab/app-admin/composition` | Runtime composition exports for local wiring; not a browser contract. |

Do not deep-import runtime internals from another package. Add an explicit
export if a collaboration must become public.

## Structure Notes

Although this package contains domain-shaped DTOs for the runtime API, it is a
`runtime-app` boundary. Durable team policy belongs in
`@collab/feature-team-collaboration`.

The security-control composition uses one SQLite control-store and opaque-token
authority for bootstrap and normal sessions. The encrypted secret store is
created only when an external key is explicitly configured. Legacy Team
storage routes remain compatibility adapters, but their reads and mutations
are protected by the distinct `storage:manage` decision.

Admin service identities are optional and fail closed. Configure
`COLLAB_ADMIN_SERVICE_IDENTITIES_JSON` as an array of exact `serviceId`, secret
`token`, and locked capability lists. The HTTP adapter accepts audience
`admin` only; an OBO call must additionally present a current opaque normal
session through the dedicated OBO header, from which Admin re-reads the subject
and memberships. Callers cannot submit membership or capability projections.

`/team/**`, `/admin/storage`, `/local-tools/**`, and `/team.rsc` now use that
authority. Public Team health and coarse bootstrap status remain deliberately
non-enumerating; `/auth/session` remains the `200` session-discovery endpoint,
and dev-picker enumeration remains `404` outside explicit local mode.

### Model credential store profiles

The default non-production profile keeps write-only provider credentials in
process memory. Production fails closed unless a durable profile is selected.

`encrypted-file` stores one AES-256-GCM envelope per owner-scoped connection in
an operator-owned directory. Configure these values only on the Admin runtime;
they are infrastructure secrets and must not be copied into React tool
settings, Design Editor launch URLs, child artifacts, or project `.env` files.

```text
COLLAB_ADMIN_MODEL_CREDENTIAL_STORE=encrypted-file
COLLAB_ADMIN_MODEL_CREDENTIAL_STORE_DIR=/absolute/operator-owned/path
COLLAB_ADMIN_MODEL_CREDENTIAL_STORE_KEY=<canonical base64 encoding of 32 random bytes>
```

The directory is forced to mode `0700` and credential envelopes to `0600`.
Changing the key without an explicit migration makes existing records
unreadable and therefore fails closed.

### Design Editor launch broker profiles

Development defaults to a loopback-only broker. A production deployment must
select the production profile and provide the same deployment-managed HMAC
secret to the Admin and Design Editor server processes:

```text
COLLAB_DESIGN_EDITOR_LAUNCH_BROKER_PROFILE=production
COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET=<at least 32 random characters>
COLLAB_DESIGN_EDITOR_URL=https://design-editor.example.com
```

The secret authenticates short-lived lease redemption and credential-revision
revocation between the two services. It is infrastructure configuration: do
not put it in React settings, `ToolSettingsSnapshot`, a launch URL, an artifact,
or the repository project `.env`. Production requests bind their timestamp,
exact tool origin, and one-time token or credential revision into an HMAC. The
receiver permits 30 seconds of clock skew and authenticates before consuming or
revoking state.

### Browser authentication session

Development may use the legacy unsigned local-user cookie when no session
secret is configured. Production accepts only an HMAC-SHA256 signed `v1`
session value and marks the cookie `HttpOnly`, `Secure`, and `SameSite=Lax`.
The Admin process refuses to start in production unless this deployment secret
contains at least 32 UTF-8 bytes:

```text
COLLAB_AUTH_SESSION_SECRET=<at least 32 random bytes>
```

Keep this value in the Admin deployment secret store. It is not a model
credential and must not be projected into React settings, Design Editor launch
policy, URLs, artifacts, or service webhook payloads.

Personal settings GET/PATCH requests require either the exact opaque browser
session owner or a configured Admin service identity with the corresponding
principal projection. The loopback compatibility profile is development-only.
Production never authorizes personal settings from loopback address alone, and
the credential-store profile does not grant request authority.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npm --prefix apps/components/generic-sub-domain/admin run format:check
npx vitest run apps/components/generic-sub-domain/admin
npm run fitness:module-docs
```

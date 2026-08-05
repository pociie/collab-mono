# Phase 4B Source Fan-In Implementation Log

## Accepted Source Wave

The coordinator accepted the two parallel implementation lanes only after
reading both reports and inspecting the changed source, tests, composition
wiring, and public surfaces.

| Lane                | Ownership                                                                                                                               | Result   |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Workspace/Board     | Provider-neutral provisioning input, outcome, receipt, application mapping, CQRS, and composition stop adapter                          | Accepted |
| Admin security HTTP | Coarse bootstrap status, setup claim/resume, opaque normal session, capability projection, exact-origin policy, and runtime composition | Accepted |
| Web secret lifetime | Request-local credential entry and removal of credential material from the shared Zustand store                                         | Accepted |

## Coordinator Findings

- Workspace application code owns no Node, NestJS, SDK, or persistence
  dependency. Receipt hashing is supplied through an outbound port.
- The receipt excludes the credential handle and provider response bodies.
- Board maps the Workspace contract but does not add a second bootstrap
  journal. Its provisioner remains explicitly unavailable until a real
  provider and Admin-to-Board service identity are composed.
- Admin now ignores the forgeable `collab_user_id` cookie and uses revocable
  opaque setup and normal sessions.
- Team-owner capabilities and the system `storage:manage` capability remain
  independent projections.
- Setup and normal-session cookies are HttpOnly and server-expiring. Setup
  authority is restricted to `/bootstrap`.
- Mutating security routes require an exact configured Origin.
- Secret-store composition is conditional on an externally supplied control
  key and fails closed when secret functionality is requested without one.
- No bootstrap completion, provider mutation, invitation HTTP, recovery
  delivery, or production identity-provider route is claimed in this wave.

## Residual Integration Stops

1. Obsidian cannot claim first-time atomic creation until its transport contract
   proves create-if-absent.
2. Notion provisioning must be upgraded to the selected database/data-source
   API model before it can produce the common receipt.
3. Admin still needs the serial coordinator that records Team and Workspace
   receipts, commits the first directory and normal session atomically, and
   exposes completion/recovery.
4. Board provisioning is not externally mounted and has no accepted
   Admin-to-Board service identity yet.
5. React may consume the frozen public status/session/setup DTOs for startup
   routing, but later setup steps must remain stopped until their server routes
   exist.
6. Turbo/runtime environment allowlisting and production proxy/CORS behavior
   remain explicit delivery gates.

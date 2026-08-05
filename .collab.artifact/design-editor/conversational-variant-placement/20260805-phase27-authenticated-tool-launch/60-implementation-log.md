# Phase 27 Implementation Log

- Added versioned non-secret Design Editor text and image launch policies to
  Tool Runtime, including credential-shaped-field rejection.
- Connected React personal model-auth state to the Design Editor tool settings
  and refreshed stale text selections against the account model catalog.
- Added the React Design Editor settings UI for text reasoning, generator model,
  operator quote, quota, shared cost ceiling, critic policy, and timeout.
- Added a trusted Admin launch broker with owner-scoped single-use grants,
  model/capability/budget validation, and server-side credential resolution.
- Added exact-origin POST provisioning, HttpOnly session cookies, per-launch
  binding selectors, session revocation, and session/config-scoped MCP children.
- Added child-only image environment projection. The Vite parent does not use
  root environment variables as an implicit Design Editor image configuration.
- Added current operator guidance to the active plan and collab-agent-mcp README;
  `.env.example` explicitly states that its generic `OPENAI_API_KEY` is not a
  Design Editor image authorization source.
- Kept `gpt-image-2` as the documented first paid-smoke recommendation after an
  authenticated access probe, not as a repository default.

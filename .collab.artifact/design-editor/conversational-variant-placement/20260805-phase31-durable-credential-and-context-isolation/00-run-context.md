# Phase 31 Run Context

- Scope: replace the development-only credential persistence limitation and
  close the copied-launch-URL/opener browsing-context gap without performing a
  paid provider request.
- Owner modules: Admin, React preset launch, and Design Editor server/client.
- Execution mode: Orca read-only audit dispatches plus coordinator-owned
  implementation.
- Paid provider calls: none.
- Source apply: none.
- Stop conditions: never persist plaintext provider credentials; never allow
  production to silently select process memory; never allow React and Design
  Editor to share an origin; never treat a copied post-launch URL as sufficient
  to select an authenticated cookie.

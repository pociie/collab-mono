# Phase 31 Fan-In Decision Report

## execution_matrix

| Role | Expected artifact | Execution mode | Task/dispatch | Status |
| --- | --- | --- | --- | --- |
| Admin credential/launcher audit | worker report | Orca read-only worker | `task_783c117b09b8` / `ctx_96d34859fe82` | `runtime_unavailable_no_worker_done` |
| Browsing-context audit | worker report | Orca read-only worker | `task_e5eec56d4f6e` / `ctx_6d76291ceeee` | `runtime_unavailable_no_worker_done` |
| Plan completion audit | worker report | Orca read-only worker | `task_c071f07dd427` / `ctx_b13d0ee284c8` | `startup_timeout_failed` |
| Contract synthesis and implementation | implementation log | `local_coordinator_only` | `/root` | `coordinator_executed` |
| Paid image verification | provider receipt/gallery image | operator-authorized runtime | not dispatched | `blocked` |

The Orca runtime initially accepted two dispatches, but both Codex terminals
remained at MCP startup without reporting an agent session. The third worker
failed readiness after 60 seconds. A later terminal command returned
`runtime_unavailable`; therefore no worker finding is represented as completed
or accepted evidence.

## Accepted decisions

1. Production Admin startup fails closed unless an explicit durable credential
   store profile is selected.
2. The first in-repository durable profile uses AES-256-GCM envelopes, an
   operator-owned absolute directory, and a deployment-supplied 32-byte key.
3. Filenames contain only a SHA-256 identity digest; plaintext owner, connection
   reference, model metadata, and secret do not appear on disk.
4. React and Design Editor must use different origins, and the provision
   endpoint must share the exact Design Editor origin.
5. Redeemed lease origin must equal the browser origin performing provisioning.
6. The cookie selector moves from the launch URL to tab-local session storage
   before the first authenticated request, while the HttpOnly cookie remains
   required.
7. COOP `same-origin` severs the opener browsing-context group after navigation;
   CSP and X-Frame-Options prevent embedding.

Decision: `durable_credential_profile_and_browsing_context_isolation_complete`.

# Chat Gateway Call Inventory

| Capability                     | Current boundary                                  | Failure/time contract                                    | Webhook decision                                                                                                      |
| ------------------------------ | ------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Team + personal model settings | `TeamModelSettingsReader`; two Admin HTTP reads   | 8 second bound; error is explicit                        | Existing read-only pilot. Exact `admin/team-settings.read` only.                                                      |
| Workspace document body        | `WorkspaceDocumentReader`; Workspace HTTP         | 8 second bound; intentionally returns `null` on failure  | Deferred. A webhook adapter must preserve its fail-soft contract rather than inherit Team settings failure semantics. |
| Routing knowledge              | routing-knowledge application port; LightRAG HTTP | Adapter-owned retrieval timeout/retry                    | Retain behind its dedicated port; not part of Team pilot.                                                             |
| Conversation events            | conversation publisher; Dapr                      | Asynchronous production event publication                | Retain Dapr production path. A development webhook is not an implicit fallback.                                       |
| Model/agent execution          | runtime model/driver ports; CLI/SDK adapters      | Up to 570 seconds, credentials, streaming, trace, cancel | Excluded from the generic webhook. Implement only through the user-session Local Model Runtime Bridge slice.          |
| Workspace edit/root            | approval ports and local filesystem adapters      | Stateful, approval-gated writes                          | Excluded from read-only webhook pilot.                                                                                |
| Client updates                 | Socket.IO publisher ports                         | Browser stream, not service invocation                   | Excluded.                                                                                                             |

This inventory does not claim that every adapter is migrated. It records why the
only enabled operation remains the credential-free Team settings read.

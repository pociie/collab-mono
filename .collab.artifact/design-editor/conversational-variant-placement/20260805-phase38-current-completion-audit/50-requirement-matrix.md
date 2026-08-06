# Phase 38 Requirement Matrix

| Area                                              | Current decision                           | Evidence / remaining gate                                                                                                                                                  |
| ------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authenticated text model sharing                  | complete                                   | React selects the redacted account connection/model/catalog revision; Admin issues a scoped grant; Design Editor uses the session-pinned model                             |
| Tool-owned image/critic settings                  | complete                                   | Versioned non-secret launch policy is translated into child-only environment values; parent/root image settings are stripped; raw credential stays server-side             |
| Conversation and prompting                        | complete for credential-free contract      | Durable revisions/recovery, explicit design action, adaptive directions/count, prompt profiles, fallback provenance, and account-selected structured prompting are covered |
| Comparison baseline                               | complete                                   | Phase 34 content-addressed renderer/runtime receipt and exact restore                                                                                                      |
| Placement and source safety                       | complete                                   | Phase 35 provenance, retarget validation, proposal-only persistence, approval gates, and reversible preview                                                                |
| Development webhook                               | complete for selected read-only pilot      | Phase 36 real TCP failure matrix, redacted diagnostics, explicit fixture replay, and production fitness                                                                    |
| React launch and gallery UI                       | complete                                   | Phase 37 authenticated launch, focus trap/return, mobile fit, 33 theme/font combinations, style/image individual revert                                                    |
| Paid generator                                    | blocked on operator configuration          | Requires authenticated OpenAI Images HTTP connection, explicit model access, unit-cost estimate, max cost, quota, and timeout                                              |
| Paid critic                                       | blocked on separate operator configuration | Must be enabled only after generator smoke and requires its own supported model, per-evaluation estimate, and quota                                                        |
| Non-placeholder provider image and settlement E2E | incomplete                                 | Must prove provider receipt, gallery `<img>` decode, partial/error/cancel/retry, and cost/quota settlement using the paid connection                                       |

All credential-free P0/P1 items identified by Phase 33 are closed. The loop as a
whole remains incomplete because the completion criteria intentionally require
real paid provider evidence.

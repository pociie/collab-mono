# Phase 27 Fan-In Decision Report

## execution_matrix

| Role                                  | Expected artifact        | Execution mode                                    | Task or agent ref           | Status                 |
| ------------------------------------- | ------------------------ | ------------------------------------------------- | --------------------------- | ---------------------- |
| Auth and broker audit                 | This fan-in report       | `codex_subagent` with coordinator materialization | `/root/admin_auth_audit`    | `coordinator_executed` |
| Design server and provider audit      | This fan-in report       | `codex_subagent` with coordinator materialization | `/root/design_server_audit` | `coordinator_executed` |
| Tool runtime and UI audit             | This fan-in report       | `codex_subagent` with coordinator materialization | `/root/tool_runtime_audit`  | `coordinator_executed` |
| Contract synthesis and implementation | Implementation log       | `local_coordinator_only`                          | `/root`                     | `coordinator_executed` |
| Metered provider verification         | Future paid smoke report | operator-authorized runtime                       | not dispatched              | `blocked`              |

The audit workers returned useful terminal findings but did not write independent
role packets. The coordinator therefore treated those responses as supporting
evidence only, checked them against the current source, and materialized the
accepted conclusions here rather than claiming independent artifact completion.

## Accepted decisions

1. React's authenticated text connection, account-aware model catalog, and
   selected model are the source of the Design Editor text launch policy.
   Browser static model lists remain display-only fallbacks.
2. A Codex CLI or ChatGPT-account connection is not an Images HTTP credential.
   Image generation requires a separate server-side connection with the
   required image capability.
3. Browser-visible tool settings contain only opaque connection references,
   model identifiers, reasoning, quote revision, operator-supplied estimates,
   quotas, a shared cost ceiling, and timeout.
4. The launch broker revalidates ownership, credential status, capability,
   model-catalog revision, and budget before issuing a single-use grant.
5. Only the trusted launcher resolves the secret and projects the compatibility
   environment into the session-specific MCP child. Project `.env`, URL,
   localStorage, diagnostics, artifacts, and development webhooks are not image
   credential or launch-policy sources.
6. The first metered smoke uses generator-only mode, an explicitly selected
   accessible image model, quota `12`, timeout `180000`, and a max-cost ceiling
   large enough for all reserved candidates. The repository does not guess
   provider pricing or silently install a model default.

Decision:
`local_launch_contract_complete; paid_provider_gallery_evidence_blocked_on_operator_configuration`.

## execution_provenance

- execution_mode: `codex_subagent` and `local_coordinator_only`
- executor: `/root`
- supporting_workers: `/root/admin_auth_audit`, `/root/design_server_audit`,
  `/root/tool_runtime_audit`
- task_or_agent_ref: canonical subagent task paths above
- completed_at: 2026-08-05
- files_written: this run directory and the active plan's section 18.3
- provenance_check: subagent completion states checked with the collaboration
  agent registry; source and validation evidence rechecked by the coordinator

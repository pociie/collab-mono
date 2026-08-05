# Phase 40 Scope

This slice prepares the paid generator browser path after the Phase 39 readiness
gate. The harness must:

- stop before launching a browser when the redacted OpenAI connection is not
  ready;
- configure the non-secret image policy through the React Design Editor settings
  UI when ready;
- open a fresh broker-provisioned Design Editor session;
- select the live correlation target and perform one explicit design generation
  action;
- require a decoded non-placeholder `/api/design-assets` image;
- reconcile provider attempts, materialized content hash, and governance
  settlement from the dedicated run artifacts;
- keep source apply disabled and omit credentials, connection references, grants,
  and session bindings from the report.

The current runtime does not have the required credential, so only the
fail-closed branch can be executed in this slice.

# Phase 39 Implementation Report

`apps/tools/design-editor/scripts/preflight-paid-image-provider.mjs` is exposed as
`npm --prefix apps/tools/design-editor run preflight:paid-image`.

The command accepts only non-secret policy and runtime location arguments. It
checks for an owner-scoped `openai` connection with an opaque reference,
`credentialStatus=ready`, `image.generate`, and explicit confirmed model access.
It also validates the selected first-smoke contract: positive operator quote,
quota 12, full reservation ceiling, timeout 180000, critic disabled, and a quote
revision.

The generated public report contains booleans and redacted connection metadata.
It never copies the raw Admin response, connection reference, or credential and
always records `providerCallCount: 0`. `--require-ready` is available for an
automation gate that must exit non-zero until configuration is complete.

# Phase 40 Implementation Report

`apps/tools/design-editor/scripts/smoke-paid-image-provider.mjs` is exposed as
`npm --prefix apps/tools/design-editor run smoke:paid-image`.

Before importing or launching Playwright, the harness reads Admin's redacted
personal model settings and applies the Phase 39 preflight. A non-ready result
writes `browserLaunched: false` and `providerCallCount: 0`; it exits 2 unless the
explicit evidence-only `--allow-needs-configuration` switch is supplied.

When ready, the harness uses the React settings surface to save the generator
model, operator estimate, quote revision, max cost, quota 12, timeout 180000,
and critic-off policy. It forwards the real launch request to Admin, consumes the
single-use grant at the dedicated Design Editor origin, selects the live
`runtime-static-correlation` target, and invokes `시안 만들기` once.

The success report is allowed only when all of the following agree:

- terminal operation is completed or partial with a successful candidate;
- provider and model are pinned and provider dispatch count is positive;
- at least one redacted provider attempt succeeded;
- governance is settled, observed units match unit cost, and settlement stays
  within authorization;
- a provider-origin image concept has an artifact reference and SHA-256 content
  hash;
- the gallery image comes from `/api/design-assets`, is decoded, and is not a
  data/blob/fixture/placeholder;
- image concepts and the operation artifact keep source apply disabled.

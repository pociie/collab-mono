# Loop Architecture Assurance Plugin Operation Policy

## States

`candidate -> qualified -> active -> deprecated -> retired`

`candidate`, `qualified`, `active`, and `deprecated` may transition to a
previous qualified version through an owner-approved rollback. A transition is
report-only until the package owner applies and independently validates it.

## Qualification

Qualification requires aligned versions in `plugin.md`,
`.codex-plugin/plugin.json`, and `artifact-plugin.json`; required Skill and Tool
closure; exact native owners; honest reference-only Tool exposure; passing
package checks; and no Plugin-local runtime or generated state.

Requalify when a native assurance contract, required or conditional member,
front matter, rubric, host projection, Codex consumer-compatibility declaration,
execution profile, admission policy, or package-local Checker changes.
Installation, enablement, authentication, and effective host policy remain
consumer-owned runtime facts. Preserve one last qualified version for rollback.

## Improvement And Retirement

Route semantic defects to the exact native Loop, Skill, Checker, Component, or
Composition owner. Route discovery, membership, host projection, and package
lifecycle defects here. Improve from repeated false routing, assurance-scope
overlap, stale native refs, or missing conditional coverage; never from an
unjoined count or one runtime outcome.

Deprecation and retirement require replacement or direct-native fallback,
settled active uses, retained evidence, and host-projection revocation. Native
artifacts are not removed when this package retires.

## Runtime Boundary

Mutable observations and lifecycle events remain in `.collab/memory/**`.
Sanitized immutable evidence belongs under `.collab/artifacts/**` when admitted
by the Workflow owner. Prompts, transcripts, secrets, absolute paths, runtime
handles, provider state, and a Plugin-local `generated/` directory are
prohibited.

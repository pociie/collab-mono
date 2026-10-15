# Harbor Artifact Improvement Plugin

This package exposes a bounded, report-only route across existing Harbor
simulation, evaluation, and improvement capabilities. Generic reusable-
Artifact and Loop Architecture control and assurance capabilities are exposed
by the separate `architecture/loop-architecture-control` and
`architecture/loop-architecture-assurance` Plugins. This package is
independently discoverable and qualified, but
the referenced Skills, Tools, schemas, and Loops remain semantically owned at
their native `artifacts/**` paths.

## Read Order

1. Use `plugin.md` front matter for low-cost discovery.
2. Read `artifact-plugin.json` only when the discovery cues match.
3. Select one capability and load only its entry and declared contracts.
4. Read the referenced native Skill or Tool contract at invocation time.
5. Keep run-specific context and results outside this package.

`plugin-use-rubric.json` decides use, non-use, improvement, and retirement
outcomes. `plugin-operation-policy.md` defines the package lifecycle and
runtime-output boundary. Neither grants execution or acceptance authority.
Portfolio discovery, collision analysis, qualification evidence binding, and
lifecycle transition proposals are operated by the report-only
`artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml`; this
package remains the owner of its local contracts and versioned source.

Capabilities marked `required` are the minimum cohesive Harbor package; a
missing member invalidates qualification. Capabilities marked `conditional`
remain discoverable members and are selected only when the work requirement
matches. Neither marker means that every member is loaded or invoked.

## Skill And Tool Boundary

- `skills/harbor-artifact-improvement/SKILL.md` is the Codex-visible router.
  It performs progressive disclosure and delegates semantics to selected native
  Skills.
- `artifact-plugin.json#capabilities.tools` lists deterministic repository
  Tools with exact contracts, effects, and safety hints. They remain
  reference-only in the current Codex projection until an admitted adapter
  exposes them as host-native Tools.
- Package-local `scripts/` validate this Plugin package; they are maintenance
  checks, not capabilities offered to consuming work loops.

## Runtime Outputs

Do not create `generated/` here. Mutable lifecycle observations and improvement
hypotheses belong to the active work loop's `.collab/memory/**` namespace.
Only sanitized immutable evidence may be published by that loop under
`.collab/artifacts/<work>/<run>/**`.

## Validation

From the repository root, run:

```sh
node artifacts/plugins/engineering/harbor-artifact-improvement/scripts/check-artifact-plugin.cjs
node artifacts/plugins/engineering/harbor-artifact-improvement/scripts/test-check-artifact-plugin.cjs
node governance/artifacts/artifact-plugin-fitness.mjs
```

The first two commands check this package's capability ownership and local
contracts. The final command is the project-governance entrypoint for the whole
Plugin portfolio, management Loop, and Workflow boundary. Host-specific
validation may supplement these checks but is not a tracked package dependency.

# Artifact Plugin Specification

## Purpose

This specification validates a reusable Plugin as a composition and
distribution unit over exact native Skill, Tool, MCP, and app bindings. It does
not validate the referenced capability's domain semantics, select a live Tool,
install a Plugin, grant permission, execute an effect, or accept an outcome.

The native descriptor kind is `artifact-plugin/v1`; its schema is
[`artifact-plugin.schema.json`](./schemas/artifact-plugin.schema.json). A
qualifying unit must pass the
[`artifact-plugin-quality-rubric/v1`](./vocabularies/artifact-plugin-quality-rubric.json)
mandatory criteria before comparative or observational evidence is considered.

## Binding Rules

- Every capability binding has an exact repository ref and native owner ref.
- Native Skill and Tool bindings stay outside the Plugin root. A Skill inside
  the Plugin root is a host projection/router only and cannot be listed as a
  native capability.
- A Tool binding declares its invocation kind, effect class, input/output
  contract refs, and Tool Capability Resolution owner.
- MCP and app bindings require reviewed adapter or external-domain refs and
  never contain commands, credentials, tokens, environment values, or live
  connection state.
- A host projection states exposed and reference-only capability kinds. The
  projection must not claim that reference-only repository scripts became
  host-native Tools.
- Consumer refs are descriptive dependency edges. They do not activate the
  Plugin or replace the consumer's own lifecycle and acceptance contracts.

## Rubric Operation

Evaluate in this order:

1. mandatory criteria: all must pass;
2. qualifying evidence: establish representative reuse and compatibility;
3. comparative evidence: compare Plugin reuse against direct native bindings;
4. observational metrics: discover drift and improvement candidates only.

Allowed dispositions are `reuse_as_is`, `compose_existing`,
`improve_existing`, `materialize_host_projection`, `retain_task_specific`,
`require_context`, and `reject`. A mandatory failure yields `require_context`
or `reject`; no scalar total may compensate for it.

## Validation

```sh
node artifacts/plugins/spec/scripts/check_artifact_plugins.cjs
node artifacts/plugins/spec/scripts/test_check_artifact_plugins.cjs
```

When a Codex projection is present, also run the Plugin Creator validator on
the concrete Plugin root. These checks establish source conformance only and
have authority effect `none`.

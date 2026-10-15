---
name: resolve-artifact-plugin
description: Resolve whether one work requirement needs an exact Artifact Plugin, bounded Plugin discovery, or direct native-capability use. Use before loading a Plugin package or when a reusable Artifact plan has a packaging gap. Do not use for Plugin lifecycle changes, Tool invocation, effects, or acceptance.
---

# Resolve Artifact Plugin

1. Bind the exact request, work kinds, execution stage, capability kinds, host,
   packaging need, selected native capability if any, discovery budget, and
   Working Memory metadata.
2. If one native Skill or Tool is already sufficient and packaging is not
   material, return `native_capability_direct` without reading Plugin
   descriptors.
3. If an exact package and version are required, load that descriptor and its
   local rubric. Otherwise inspect only bounded `plugin.md` front matter and
   load descriptors only for candidates that survive negative cues.
4. Require passing package-local Checker evidence, then apply the local rubric
   non-compensatorily. Verify every `required` member, then disclose only
   `conditional` members supported by the current work requirement.
5. Preserve exact `native_artifact` owners outside `artifacts/plugins` and
   exact `external_surface` profiles inside the selected package. A selected Tool is
   only a reference for later Tool Capability Resolution.
6. Independently validate the frozen result and emit one typed disposition.

Keep discovery inventory and observations in `.collab/memory/**`. Never create
a source catalog or Plugin-local `generated/` directory. Stop on unresolved
package identity, version, host, ownership class, required member, mandatory rubric
criterion, or any attempt to infer invocation, effect, authority, acceptance,
promotion, integration, or settlement from selection.

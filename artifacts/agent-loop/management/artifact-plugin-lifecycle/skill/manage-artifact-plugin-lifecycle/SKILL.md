---
name: manage-artifact-plugin-lifecycle
description: Use when Artifact Plugin packages need bounded discovery, package-local qualification, capability or host extension review, drift reconciliation, version transition, rollback, deprecation, or retirement assessment.
---

# Manage Artifact Plugin Lifecycle

1. Bind the exact operation request and objective-scoped Working Memory binding.
2. Discover `plugin.md` front matter first; stop at negative cues and load only
   plausible package descriptors.
3. For each selected package, bind its local schema, rubric, lifecycle policy,
   host manifest, Checker refs, and exact capability ownership classes.
4. For `author`, `extend`, split, or merge boundary candidates, read
   `rubrics/plugin-boundary-timing.rubric.json` relative to this management
   Loop. Apply only the axes assigned to the current stage. Do not load or
   reapply it during ordinary use or qualification of an unchanged package.
5. Compare Plugin ids and host package names across the bounded portfolio. Use
   `<plugin-id>:<kind>:<capability-id>` for capability identity; do not treat a
   shared native ref as transferred ownership.
6. Run or bind the package-local Checker evidence and apply mandatory rubric
   criteria non-compensatorily.
7. Resolve the boundary assessment to exactly one of `package_now`,
   `extend_existing_now`, `defer_until_trigger`, `retain_native_direct`, or
   `reject_packaging`. Every deferred candidate names a concrete reassessment
   trigger; no score may offset a mandatory or qualifying failure.
8. Propose only the package-local lifecycle transition and smallest named owner
   action supported by exact version, settlement, rollback, and drift evidence.
9. Independently validate the frozen decision with the Loop-local Checker.
10. Return a qualified, needs-change, not-applicable, held, or rejected decision
    without mutating, installing, invoking, distributing, or retiring anything.

Keep mutable inventory, lifecycle events, and hypotheses in the active
`.collab/memory/**` namespace. A Workflow owner may publish sanitized immutable
evidence under `.collab/artifacts/<work>/<run>/**`; never create a Plugin-local
`generated/` directory or a central Plugin catalog.

Stop when package identity, native or external-surface ownership, host exposure, mandatory rubric
evidence, transition settlement, or the external action owner is unresolved.

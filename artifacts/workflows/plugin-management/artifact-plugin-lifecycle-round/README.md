# Artifact Plugin Lifecycle Round

This report-only Workflow binds one Plugin operation to one objective-scoped
Working Memory view:

```text
context projection -> Working Memory --------\
                                             +-> Artifact Plugin Lifecycle Management
Plugin operation request --------------------/
```

Working Memory owns the mutable namespace, cursor, retention, expiry, and
invalidation boundary. Artifact Plugin Lifecycle Management owns progressive
package discovery, package-local contract binding, portfolio collision checks,
qualification evidence, a lifecycle proposal, independent validation, and one
owner action. This Workflow owns only the typed handoff, join, terminal output,
and convergence policy.

The Workflow does not create a Plugin catalog, retain inventory in source,
select a packaged capability for task execution, invoke a Tool, mutate a
package, distribute a host projection, or approve a lifecycle transition.
Mutable operation state stays in `.collab/memory/**`; the Workflow owner may
publish sanitized immutable evidence to `.collab/artifacts/<work>/<run>/**`.

The canonical composition is [workflow.json](workflow.json).

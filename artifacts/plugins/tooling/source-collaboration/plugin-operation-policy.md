# Source Collaboration Policy

This package owns Git and GitHub external-surface discovery, profiles, and use
rubrics. It does not own repository contents, assignments, integration
authority, review authority, acceptance, or runtime provider state.

Plugin Capability Resolution discovers this package; Tool Capability
Resolution selects an exact operation; branch, worktree, GitHub, effect, and
acceptance governance remain independent. Every mutation requires explicit
target identities, dirty-state preservation, a bounded recovery path, and
postcondition rereads across the state axes it touched.

Same-worktree co-location is not a global writer lease or a conflict. The
native shared-worktree loop owns atomic scoped claims. This package requires
the caller to expose read/write paths, semantic domains, mutable resources,
generated-output groups, and Tool effect class, and it rejects concurrent Git
index/ref, integration, workspace-global, or other shared-resource effects.

Invalidate qualification on provider command drift, branch-flow policy drift,
Codex consumer-compatibility drift, safety-hint changes, required-member
failure, or rubric changes. Plugin installation, authentication, and effective
host policy remain consumer-owned runtime facts. Runtime observations and
hypotheses belong to `.collab/memory/**`; sanitized immutable evidence may be
published under `.collab/artifacts/**` by the workflow owner. Only an
owner-reviewed versioned change updates this package.

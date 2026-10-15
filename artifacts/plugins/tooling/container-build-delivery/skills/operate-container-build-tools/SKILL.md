---
name: operate-container-build-tools
description: Discover and route Docker, BuildKit, Buildx, or Bake operations through the narrowest qualified container-build capability. Use for build-plan inspection, local image construction, registry publication, cache import or export, provenance, SBOM, or attestation verification. Do not treat a successful build as publication, deployment, verification, or acceptance.
---

# Operate Container Build Tools

1. Read `../../plugin.md`; stop when the request belongs to source
   collaboration or workspace-agent operations.
2. Read `../../artifact-plugin.json`, `../../plugin-use-rubric.json`, and only
   the matching section of
   `references/container-build-capability-profile.md`.
3. Bind context, Dockerfile, Bake target, platform, builder, cache, output,
   registry, tag/digest, and credential scope explicitly where relevant. Treat
   builders, mutable caches, local image identities, output paths, and registry
   tags as resource claims; declare repository-written outputs as generated-
   output groups with source inputs and settlement policy.
4. Prefer build-plan inspection before execution. Resolve the least-sufficient
   Tool capability and admit filesystem, process, network, credential, and
   publication effects separately.
5. Recheck installed Docker/Buildx/BuildKit capabilities and builder state when
   flags or exporters can drift. Same-worktree or different-worktree placement
   does not prove independent builder state. Serialize a shared builder, mutable
   cache, local image identity, output group, or registry tag, or allocate a
   demonstrably independent resource.
6. Reread outputs and immutable digests after execution. Keep build success,
   publication, deployment, attestation verification, and acceptance as
   separate facts.
7. Keep secrets, registry credentials, mutable build state, and generated
   output outside this package. Apply build-resource, generated-output,
   shared-effect, and every other mandatory rubric axis non-compensatorily;
   route stable profile defects through the Plugin Lifecycle Loop.

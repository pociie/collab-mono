# Container Build Delivery Policy

This package owns external provider discovery, capability profiles, and use
rubrics for Docker, BuildKit, Buildx, and Bake. It does not own application
delivery policy, registry credentials, deployment, outcome acceptance, or
runtime builder state.

Plugin discovery, Tool binding, and effect admission remain separate. Every
operation binds its input and output identities, evaluates process/filesystem/
network/credential effects, then rereads outputs and immutable digests. Build,
publication, deployment, verification, and acceptance cannot substitute for
one another.

Worktree isolation is not build-resource isolation. Every build declares
repository-written generated-output groups and mutable builder/cache/image/tag
claims. Shared identities serialize or use independently allocated resources;
the Plugin records the reusable rule while runtime claims and outputs remain
with the active work loop.

Invalidate qualification when provider/exporter behavior, host projection,
Codex consumer-compatibility, safety hints, required members, or rubric axes
change. Plugin installation, authentication, and effective host policy remain
consumer-owned runtime facts. Store current build observations only in the
active runtime namespace. Durable package improvement requires owner review, a
new version, and complete requalification.

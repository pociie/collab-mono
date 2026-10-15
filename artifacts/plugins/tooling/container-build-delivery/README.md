# Container Build Delivery Plugin

This package owns reusable Docker, BuildKit, Buildx, and Bake external-surface
profiles and their use rubric. It exposes one discovery Skill and keeps Tool
capabilities reference-only until separate capability and effect admission.

Build plans, local images, registry publication, deployment, provenance, SBOM,
verification, and acceptance remain distinct state axes. Mutable runtime output
belongs to `.collab/memory/**` or workflow-owned `.collab/artifacts/**`, never a
Plugin-local `generated/` directory.

Parallel builds additionally claim builders, mutable caches, local image
identities, generated-output groups, and registry tags. Worktree separation
does not prove those resources independent.

```sh
node artifacts/plugins/tooling/container-build-delivery/scripts/check-artifact-plugin.cjs
node artifacts/plugins/tooling/container-build-delivery/scripts/test-check-artifact-plugin.cjs
```

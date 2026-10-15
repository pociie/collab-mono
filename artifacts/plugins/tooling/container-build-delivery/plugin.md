---
name: container-build-delivery
version: 0.2.0
description: Discover qualified Docker, BuildKit, Buildx, and Bake capabilities with separate inspection, build, publication, and verification effects.
status: pilot
category: tooling
work-kinds:
  - container-build-plan
  - container-image-build
  - container-image-publication
  - container-attestation-verification
skills:
  - operate-container-build-tools
tools:
  - inspect-container-build-plan
  - build-container-image
  - publish-container-image
  - verify-container-attestation
required-capabilities:
  - skill:operate-container-build-tools
  - tool:inspect-container-build-plan
conditional-capabilities:
  - tool:build-container-image
  - tool:publish-container-image
  - tool:verify-container-attestation
use-when:
  - A Dockerfile or Bake plan needs validation or dependency inspection.
  - A local or multi-platform image must be built with explicit cache and output policy.
  - An image must be published or provenance, SBOM, or attestation evidence verified.
  - Parallel builds must classify shared builders, caches, image identities, outputs, or registry tags.
do-not-use-when:
  - Only Git, GitHub, Orca, or Codex operations are required.
  - Build success is being treated as publication, deployment, verification, or acceptance.
  - Registry identity, credential scope, or output target is unresolved.
progressive-disclosure:
  - plugin_frontmatter
  - plugin_descriptor
  - selected_capability
  - provider_profile_section
  - runtime_context
---

# Container Build Delivery

This discovery surface identifies a candidate package only. Tool binding,
network or credential effects, publication, and acceptance require independent
decisions.

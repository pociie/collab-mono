# Container Build Capability Profile

This is the canonical reusable profile for Docker, BuildKit, Buildx, and Bake
external surfaces. Docker `29.5.3` and Buildx `0.34.1-desktop.1` were observed
on 2026-09-04. Installed providers, builders, exporters, and authenticated
registries are runtime facts and must be rechecked when relevant.

## Resource And Output Classification

Before execution, classify the selected builder instance, mutable cache refs,
local image name, output path or group, registry repository/tag, credential
scope, and attestation subject. A repository-written output is a
`generated_scoped_write`; a shared builder, cache, local image identity, or tag
is a mutable resource. Different worktrees and source paths do not prove those
resources independent. Serialize shared identities or bind independently
allocated ones, and keep the resulting runtime state outside this Plugin.

## inspect-container-build-plan

Inspect Dockerfile or Bake configuration, resolved targets, dependency graph,
platforms, contexts, cache declarations, outputs, secrets, and attestations
without executing a build. Do not print secret values.

## build-container-image

Build only after binding context, target, platforms, builder, caches, output
type, tags, resource constraints, and any native generated-output claim.
Distinguish local load, OCI/tar export, cache export, and registry push. A build
can mutate caches and local image stores even when no registry publication
occurs.

## publish-container-image

Require explicit registry/repository/tag or digest identity, authenticated
credential scope, network admission, overwrite policy, and partial-failure
recovery. Confirm the returned registry digest. Publication does not imply
deployment or acceptance.

## verify-container-attestation

Bind the immutable subject digest and expected provenance, SBOM, signature, or
attestation policy. Verification is read-oriented but may require network
access. Presence of evidence is not the same as successful policy validation.

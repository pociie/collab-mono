# Docker BuildKit, Buildx, And Bake Capability Profile

## Knowledge Identity

- Knowledge ID: `knowledge:tool:docker-buildkit-buildx-bake`
- Knowledge type: `system`
- Status: `current`
- Scope: `OCI image builds for Collab services, with the Reporting Phase 3 delivery contract as the first consumer`
- Owners: `container build capability owner and independent delivery reviewer`
- Tags: `Docker, BuildKit, Buildx, Bake, OCI, linux/amd64, GHCR, SBOM, provenance, digest`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on Docker, Buildx, BuildKit, registry, or delivery-contract change`
- Content revision: `initial container-build capability profile 2026-08-12`

## Summary

Docker BuildKit with Buildx Bake is the selected image-build framework for the
repository's Docker-based service delivery. Bake supplies declarative targets
for platform, tags, output, labels, and attestations while keeping build,
publication, and deployment as separate operations.

For Reporting, the bounded Phase 3B contract is a local or CI build for
`linux/amd64`. The human-readable image alias is
`ghcr.io/pociie/collab-reporting:sha-<git-sha>`, but a deployment must identify
the observed registry manifest digest:

```text
source commit
  -> ghcr.io/pociie/collab-reporting:sha-<git-sha>
  -> ghcr.io/pociie/collab-reporting@sha256:<manifest-digest>
```

Neither this profile nor a successful build authorizes `--push`, registry
authentication, migration, staging deployment, or production effects.

## Scope And Applicability

Use this profile when a repository-owned Dockerfile needs a reproducible,
provider-neutral build contract that can run locally and in the existing CI
environment. The first target is the Reporting NestJS/Prisma service and the
accepted Phase 3B image-build target is `linux/amd64`; the staging and
production host architecture remain unobserved.

This profile assumes Docker Engine with the Buildx plugin and a BuildKit-backed
builder. A developer host may be `darwin/arm64`; cross-platform success there
is emulated local evidence, not proof of native `linux/amd64` provider behavior.
Re-observe installed versions and builder platforms before a version-sensitive
mutation.

BuildKit secrets may be used for a build step that genuinely requires a
secret, but service runtime credentials must not be build inputs. This profile
does not select the staging host, database, secret provider, resource limits,
rollout strategy, or registry permissions.

## Knowledge Claims

| Claim ID                          | Kind             | Statement                                                                                                                                                                                                        | Confidence | Source refs                                                                                         |
| --------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| `claim:build:framework-selection` | decision-context | BuildKit plus Buildx Bake is the repository default because it preserves explicit Dockerfile ownership, fits the existing Docker/Compose direction, expresses multiple bounded targets, and is registry-neutral. | high       | `source:local:phase-3-contract`, `source:docker:bake`, `source:docker:multi-stage`                  |
| `claim:build:effect-separation`   | procedure        | A canonical build target must not push by default. Publication requires an explicit publish target or `--push` invocation and separate effect authority.                                                         | high       | `source:docker:bake-cli`, `source:local:phase-3-decisions`                                          |
| `claim:build:platform`            | procedure        | Reporting Phase 3B builds the `linux/amd64` image even when the local engine is `linux/arm64`; local emulation is lower-grade evidence than a native provider build.                                             | high       | `source:docker:multi-platform`, `source:local:docker-observation`, `source:local:phase-3-decisions` |
| `claim:build:identity`            | fact             | Tags are mutable aliases. After publication, the manifest digest is the deployment identity and GHCR can pull an image by digest.                                                                                | high       | `source:github:container-registry`, `source:local:phase-3-decisions`                                |
| `claim:build:attestations`        | fact             | Buildx supports SBOM and provenance attestations. How attestations are preserved or exposed depends on the selected output and registry, so their presence must be observed rather than inferred.                | high       | `source:docker:buildx-build`, `source:docker:bake-cli`                                              |
| `claim:build:inspection`          | procedure        | `docker buildx bake --print <target>` resolves a Bake target without executing the build and should precede builds when variables or target inheritance can change outputs.                                      | high       | `source:docker:bake-cli`                                                                            |
| `claim:build:secret-boundary`     | procedure        | Secrets must not be supplied through Dockerfile `ARG` or `ENV` or copied into layers; if a build secret is unavoidable, use a BuildKit secret mount and ensure it is unrelated to runtime database delivery.     | high       | `source:docker:build-secrets`, `source:local:phase-3-contract`                                      |
| `claim:build:source-label`        | procedure        | GHCR-bound images should include `org.opencontainers.image.source=https://github.com/pociie/collab-mono` so the package can be associated with its repository.                                                   | high       | `source:github:container-registry`                                                                  |

## Sources And Provenance

| Source ID                          | Authority           | Locator                                                                                                                                                  | Revision or observation                                           | Supports                                                                              | Limitations                                                                                            |
| ---------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `source:local:phase-3-contract`    | owner-document      | [Phase 3 production container and migration delivery](../../../docs/plan/backend-platform/phases/phase-3-production-container-and-migration-delivery.md) | repository contract observed 2026-08-12                           | `claim:build:framework-selection`, `claim:build:secret-boundary`                      | Phase contract supplies authority boundaries, not vendor capability truth.                             |
| `source:local:phase-3-decisions`   | owner-document      | [Phase 3 HITL decision packet](../../../docs/plan/backend-platform/phase-3-hitl-decision-packet.md)                                                      | accepted user direction observed 2026-08-12                       | `claim:build:effect-separation`, `claim:build:platform`, `claim:build:identity`       | Does not prove the registry, provider CI, or staging environment exists.                               |
| `source:local:docker-observation`  | runtime-observation | `docker version --format '{{json .}}'; docker buildx version; docker buildx ls`                                                                          | Docker 29.5.3, Buildx 0.34.1, BuildKit 0.30.0 observed 2026-08-12 | `claim:build:platform`                                                                | Local Docker Desktop observation only; the engine is `linux/arm64` and provider capability is unknown. |
| `source:docker:bake`               | primary-external    | [Build with Bake](https://docs.docker.com/guides/bake/)                                                                                                  | official documentation observed 2026-08-12                        | `claim:build:framework-selection`                                                     | Examples do not define this repository's target names or authority.                                    |
| `source:docker:bake-cli`           | primary-external    | [docker buildx bake](https://docs.docker.com/reference/cli/docker/buildx/bake/)                                                                          | official documentation observed 2026-08-12                        | `claim:build:effect-separation`, `claim:build:attestations`, `claim:build:inspection` | CLI flags vary with the installed Buildx version.                                                      |
| `source:docker:buildx-build`       | primary-external    | [docker buildx build](https://docs.docker.com/reference/cli/docker/buildx/build/)                                                                        | official documentation observed 2026-08-12                        | `claim:build:attestations`                                                            | Attestation persistence still depends on exporter and registry behavior.                               |
| `source:docker:multi-stage`        | primary-external    | [Multi-stage builds](https://docs.docker.com/build/building/multi-stage/)                                                                                | official documentation observed 2026-08-12                        | `claim:build:framework-selection`                                                     | Does not choose the correct runtime files for the Reporting workspace.                                 |
| `source:docker:multi-platform`     | primary-external    | [Multi-platform builds](https://docs.docker.com/build/building/multi-platform/)                                                                          | official documentation observed 2026-08-12                        | `claim:build:platform`                                                                | Emulation performance and native dependency compatibility require project validation.                  |
| `source:docker:build-secrets`      | primary-external    | [Build secrets](https://docs.docker.com/build/building/secrets/)                                                                                         | official documentation observed 2026-08-12                        | `claim:build:secret-boundary`                                                         | A secure build mount does not define runtime secret delivery.                                          |
| `source:github:container-registry` | primary-external    | [Working with the Container registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)   | official documentation observed 2026-08-12                        | `claim:build:identity`, `claim:build:source-label`                                    | Package permissions, billing, retention, and publication are not yet observed for this repository.     |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `container-build capability reviewer`
- Method: `official Docker and GitHub capability comparison, local installed-tool observation, repository fit review, and publication-authority counterexample review`
- Residual uncertainty: `provider builder version, native linux/amd64 execution, GHCR package permission, registry attestation behavior, image reproducibility, and staging runtime remain unobserved`

## Framework Selection And Alternatives

| Candidate                       | Disposition            | Reason                                                                                                                                           |
| ------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| BuildKit + Buildx Bake          | selected               | Declarative Dockerfile targets, platform/output separation, local and CI portability, metadata, SBOM, and provenance fit the accepted contract.  |
| plain `docker build` scripts    | bounded diagnostic use | Suitable for one-off inspection, but weaker as the canonical multi-target policy and easier to couple accidentally to ad hoc flags.              |
| Cloud Native Buildpacks         | not selected           | Adds a second image-construction model while this service needs explicit control over Prisma generation, workspace artifacts, and runtime files. |
| provider-specific image builder | not selected           | Couples the build contract to an unobserved provider and conflicts with the current provider-neutral Woodpecker/Docker direction.                |

Reconsider the choice only when the repository stops owning Dockerfiles, the CI
provider cannot run BuildKit safely, or a measured supply-chain/runtime need
cannot be met with Bake targets and OCI outputs.

## Project Usage Procedure

1. Put image construction in a service-owned multi-stage Dockerfile. Keep
   domain/application packages unaware of Docker, registry names, and build
   metadata.
2. Define canonical Bake targets in a checked-in HCL or Compose-compatible Bake
   file. The ordinary Reporting target sets `platforms = ["linux/amd64"]`, the
   OCI source label, SBOM/provenance policy, and no registry push output.
3. Pass the exact Git commit as a validated variable and derive only the alias
   `ghcr.io/pociie/collab-reporting:sha-<git-sha>`. Reject empty, symbolic, dirty,
   or unreviewed identities in delivery automation.
4. Inspect the resolved contract with `docker buildx bake --print <target>`.
5. Run the Phase 3B build without `--push`. Record source commit/tree, platform,
   builder versions, resolved target, image or OCI digest, runtime user, and
   local inspection results as `E2` or independently repeated `E3` evidence.
6. Keep any publish target separately named and non-default. Invoking it, adding
   registry credentials, or using `--push` requires registry-publisher approval.
7. After an authorized push, observe the registry manifest digest and deploy by
   `ghcr.io/pociie/collab-reporting@sha256:<manifest-digest>`. Do not treat
   `latest`, `staging`, `production`, or a commit tag as deployment evidence.
8. Validate attestations, package association, and provider-native
   `linux/amd64` behavior independently. A local cross-build cannot satisfy the
   Phase 3D provider or staging gates.

## Relationships

- `knowledge:architecture:nestjs-prisma-postgresql-platform`
- `knowledge:governance:repository-policy`
- `knowledge:tool:git`
- [Phase 3 production container and migration delivery](../../../docs/plan/backend-platform/phases/phase-3-production-container-and-migration-delivery.md)
- [Phase 3 HITL decision packet](../../../docs/plan/backend-platform/phase-3-hitl-decision-packet.md)
- [Branch Operation Governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)

## Retrieval Cues

`Dockerfile`, `BuildKit`, `docker buildx`, `docker buildx bake`, `docker-bake.hcl`,
`linux/amd64`, `Apple Silicon cross-build`, `GHCR`,
`ghcr.io/pociie/collab-reporting`, `sha-<git-sha>`, `OCI digest`, `SBOM`,
`provenance`, `attestation`, `--print`, `--load`, `--push`, `image publication`,
`Phase 3B image`, `Phase 3D staging`.

## Unknowns And Conflicts

- Local Buildx reports support for both `linux/amd64` and `linux/arm64`, but the
  local engine is `linux/arm64`; native provider build behavior is unobserved.
- A local Docker image store or some exporters may not preserve attestations in
  the same form as a registry. Record actual output metadata and verify the
  authorized registry result rather than promising an unattached artifact.
- Phase 3B may define the registry-shaped tag as metadata without contacting
  GHCR. Any command that authenticates or pushes is a separate external effect.
- CPU/memory limits and secret-file mounts belong to the selected runtime or
  deployment contract, not to the image-build framework itself.

## Invalidation And Refresh

Refresh when Docker, Buildx, or BuildKit changes materially; the production
architecture changes; GHCR is replaced; the selected CI provider changes its
Docker capabilities; attestation/exporter semantics change; or the Phase 3
effect boundary is revised. Quarantine the page if an official source conflicts
with its build/publish separation or an accepted owner document supersedes the
registry and platform decisions.

## Non-Authority Boundary

This page describes capability and project procedure. It cannot authorize a
Docker daemon mutation outside an approved task, registry login or publication,
credential access, database migration, staging or production deployment,
release, merge, or a phase transition. Those effects require the selected plan,
exact revision, live preflight, validation, and the named `judang` authority.

## Change History

- 2026-08-12: Selected BuildKit with Buildx Bake for Reporting Phase 3B,
  documented `linux/amd64`, GHCR tag/digest identity, attestations, alternatives,
  and the build-versus-publish/deploy authority boundary.

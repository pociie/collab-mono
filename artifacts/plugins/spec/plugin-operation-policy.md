# Artifact Plugin Operation Policy

## Purpose

This policy defines how a source-managed Plugin moves from authored capability
composition to an optional host projection and a separately admitted runtime
use. It does not install a Plugin, create credentials, select an Agent, or
grant an effect.

## Lifecycle

| Stage           | Required record                                                              | Stop condition                                |
| --------------- | ---------------------------------------------------------------------------- | --------------------------------------------- |
| author          | native descriptor, exact member/owner refs, version, rubric                  | copied semantics or unresolved owner          |
| qualify         | mandatory rubric results, native member validation, negative cases           | any mandatory failure                         |
| package         | host projection plus exposed/reference-only capability kinds                 | host claims unsupported capability            |
| attest          | member digests, source revision, builder/validator identity, dependency refs | missing or unverifiable subject identity      |
| distribute      | source tree, host archive, or OCI artifact identity                          | mutable tag without digest-bound verification |
| materialize     | install/materialization receipt, host/environment profile, selected version  | incompatible host or stale policy             |
| admit           | Plugin selection, Tool Capability Resolution, instruction/effect admission   | selection interpreted as permission           |
| execute         | invocation receipt, effect class, read-back or deterministic result          | undeclared effect or widened environment      |
| observe         | low-cardinality metrics plus access-controlled trace evidence                | sensitive/high-cardinality metric labels      |
| update          | changed members/host/provenance requalification and consumer compatibility   | silent member or policy drift                 |
| rollback/retire | replacement, rollback, consumer migration, revocation and evidence retention | live consumers or unresolved effects          |

## Execution Environment

Each Plugin declares one or more `executionProfiles`. A profile describes the
maximum host environment, not a granted environment. Runtime policy narrows it
and produces a receipt.

- filesystem, network, process, and secret access are separate axes;
- secrets are runtime-injected and never stored in Plugin source;
- host-native Skills and MCP surfaces are distinguished from repository Tools
  that remain reference-only until an adapter exposes them;
- a sandbox or WASI component may strengthen isolation, but its presence does
  not establish business authority or acceptance;
- material effect execution still passes capability, instruction, authority,
  effect, and settlement admission.

The WebAssembly Component Model is a possible portable isolation target because
components declare imported/exported interfaces and the host supplies the
platform. It is an optional execution profile, not the required Plugin format:
[Component Model concepts](https://component-model.bytecodealliance.org/design/component-model-concepts.html).

## Distribution And Integrity

Source checkout reuse is the baseline. A distributed archive should bind the
exact Plugin descriptor, native member revisions, host projection, and
validation result. A future registry may use OCI artifact manifests for
content-addressed distribution and `subject` associations without changing
the provider-neutral descriptor:
[OCI artifact manifest guidance](https://specs.opencontainers.org/image-spec/manifest/).

Build or source provenance should follow SLSA 1.2 concepts: identify the
subject, build type, builder, external parameters, and resolved dependencies,
then verify them against consumer expectations. Provenance is evidence, not an
automatic trust decision:
[SLSA 1.2](https://slsa.dev/spec/v1.2/) and
[artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts).
When a full bill of materials is warranted, use an SPDX 3.0.1 projection rather
than extending `artifact-plugin.json` into a dependency database:
[SPDX 3.0.1](https://spdx.dev/wp-content/uploads/sites/31/2024/12/SPDX-3.0.1-1.pdf).

## Policy Layers

1. Plugin source policy defines the maximum reusable composition.
2. Project/team policy admits available versions and environments.
3. Agent/Loop binding narrows capability candidates for one responsibility.
4. Runtime policy chooses a concrete host and exact capability.
5. Effect and acceptance owners decide actions and outcomes independently.

No later layer may widen an earlier owner or capability envelope. Missing
provenance, incompatible execution profiles, stale member refs, or unavailable
admission evidence yield `require_context` or `hold`, not an implicit fallback
to unrestricted execution.

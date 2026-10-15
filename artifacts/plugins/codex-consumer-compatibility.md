# Codex Consumer Compatibility

## Purpose

This policy defines how an independently versioned package under
`artifacts/plugins/<domain>/<plugin-id>/` remains consumable by Codex and by an
application that embeds a Codex runtime. It is a packaging compatibility
policy, not a Plugin-to-Loop binding contract, an installation catalog, or
runtime authority.

The package keeps two identities deliberately separate:

- `artifact-plugin.json#id` is the repository identity
  `<domain>/<plugin-id>` used by Artifact discovery and lifecycle governance;
- `.codex-plugin/plugin.json#name` is the Codex package name `<plugin-id>` used
  by a Codex host.

Their versions must match exactly. The package directory basename, Codex name,
discovery front-matter name, and compatibility declaration package name must
also match. An application must not derive one identity by stripping or adding
an arbitrary namespace.

## Supported Consumer Surfaces

Every current package declares `consumerCompatibility` inside its own
`artifact-plugin.json` and validates that declaration with its package-owned
schema. The declaration has three required surfaces:

| Surface             | Integration mode | Meaning |
| ------------------- | ---------------- | ------- |
| `codex_plugin_host` | `manifest`       | Codex discovers only capabilities honestly exposed by `.codex-plugin/plugin.json`. |
| `codex_sdk`         | `host_runtime`   | An embedding application starts or controls Codex; Plugin installation and loading remain host runtime state and require a live probe. |
| `codex_app_server`  | `host_runtime`   | An App Server client initializes its own connection and consumes the host's installed capability state; experimental Plugin-management RPC is not required. |

`codex_sdk` and `codex_app_server` compatibility does not mean that an
application may parse `artifact-plugin.json` as a Codex manifest. It also does
not guarantee that one runtime has installed or enabled the package. The
consumer owns current runtime/version/configuration observation and must bind a
live installation-state receipt before relying on the Plugin.

## Current Portability Class

Current Artifact Plugins are `repository_bound` and distributed as source-tree
packages. Their thin Codex Skills can route to native repository Artifacts that
remain outside the Plugin directory. A compatible consumer therefore supplies:

1. the repository root as the working context;
2. the exact repository revision used to qualify the package;
3. current Plugin installation/enabled state from the selected Codex host; and
4. the effective host sandbox, approval, filesystem, network, and Tool policy.

Copying only one Plugin directory into an archive is not a portable
self-contained distribution. Such a transition requires a new package version,
an explicit distribution mode, dependency closure, provenance, and complete
requalification. Missing repository context fails closed; it is not repaired by
copying native Artifacts into the Plugin.

## Manifest And Tool Configuration Rules

- `.codex-plugin/plugin.json` is the only Codex package manifest.
- Manifest component paths are Plugin-root-relative, begin with `./`, remain
  inside the package, and resolve to existing files or directories.
- `skills` points to `./skills/` when the Codex projection exposes Skills.
- `.mcp.json` and `.app.json` are optional. A manifest declares `mcpServers` or
  `apps` only when the corresponding companion file exists and the descriptor
  exposes the same capability kind.
- A repository Tool listed in `artifact-plugin.json` remains reference-only
  until a real MCP/App adapter exposes it. A Tool ref is never callable merely
  because a Codex manifest exists.
- Starter prompts are a bounded array of at most three strings, each no longer
  than 128 characters.
- Plugin installation, enablement, authentication, app settings, MCP
  credentials, approval modes, and App Server `clientInfo` belong to the
  consumer host. They are never persisted in an Artifact Plugin descriptor.
- External applications must not depend on experimental Plugin-management RPC
  for ordinary execution compatibility. They may use such methods only behind
  a separately versioned adapter and runtime capability probe.

No marketplace file is generated under `artifacts/plugins`. A personal,
repository, team, or remote marketplace is an external distribution and
installation concern. It may reference these source packages, but it does not
become their lifecycle owner or a canonical Artifact Plugin catalog.

## Product And Adapter Boundary

`apps/plugins/**` contains Collab product UI/runtime Plugins,
`@collab/service-plugin-catalog` owns server-side product activation, and
`@collab/app-tool-runtime` owns product Tool runtime manifests. None of those
contracts is interchangeable with an Artifact Plugin or Codex manifest.

An application embedding Codex integrates through a dedicated adapter or
composition boundary. The adapter may:

- launch or initialize the Codex SDK/App Server;
- bind repository root and qualified revision;
- observe installed Plugin and Skill state through a supported host surface;
- translate an application request into a Codex turn; and
- retain runtime receipts outside `artifacts/plugins`.

It must not import Artifact Plugin JSON into a product domain model, register an
Artifact Plugin in the product Plugin Catalog, infer Tool callability from a
reference-only descriptor entry, or treat provider success as work acceptance.

## Compatibility Lifecycle

A change to the Codex manifest, compatibility declaration, package portability,
supported consumer surface, capability exposure, SDK/App Server behavior,
configuration ownership, or experimental-API dependency invalidates the prior
compatibility evidence. The package owner increments the package version and
reruns package-local validation plus repository compatibility fitness.

Runtime drift is recorded in the active work memory and routed to Plugin
Lifecycle Management. It never silently rewrites package source. Compatibility
validation has `authorityEffect: none`: a passing result proves structural
alignment only, not installation, authentication, capability admission, Tool
invocation, effect approval, or outcome acceptance.

## Validation

```sh
node governance/artifacts/codex-plugin-consumer-compatibility-fitness.mjs
node governance/artifacts/test-codex-plugin-consumer-compatibility-fitness.mjs
node governance/artifacts/artifact-plugin-fitness.mjs
```

The first checker validates every package declaration and Codex manifest and
ensures application/configuration source does not directly couple product
contracts to `artifacts/plugins`. The second command verifies negative cases.
The Artifact Plugin fitness entrypoint runs both.

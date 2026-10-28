# Codex Home Configuration Bundle

This package distributes the portable part of the personal Codex home without
copying the home directory itself. It installs a named `collab` profile,
renders the personal operating contract with the current repository path, and
can optionally install Orca hooks and declared Codex integrations.

The source of truth is split deliberately:

- `manifest.json` declares payloads, integrations, and the privacy boundary;
- `profiles/collab.config.toml` contains portable profile defaults;
- `hooks/orca-hooks.json` contains the optional Orca hook payload;
- the personal instruction template lives under
  `artifacts/agents/agent-operation/references/`;
- `scripts/install.mjs` plans or applies an installation;
- `scripts/doctor.mjs` validates the tracked bundle or an installed home.

The bundle never distributes authentication, sessions, history, databases,
project trust, hook trust hashes, logs, caches, installation identifiers, OAuth
state, or other mutable runtime data.

## Quick Start

Preview the exact changes first:

```sh
node config/codex-home/scripts/install.mjs \
  --repo-root "$PWD" \
  --codex-home "${CODEX_HOME:-$HOME/.codex}" \
  --with-orca-hooks
```

Apply the same plan:

```sh
node config/codex-home/scripts/install.mjs \
  --repo-root "$PWD" \
  --codex-home "${CODEX_HOME:-$HOME/.codex}" \
  --with-orca-hooks \
  --apply
```

Add `--install-integrations` only when the local machine should also reconcile
the declared plugins and MCP server definitions. Authentication remains a
separate local action.

Validate the result:

```sh
node config/codex-home/scripts/doctor.mjs \
  --repo-root "$PWD" \
  --codex-home "${CODEX_HOME:-$HOME/.codex}"
```

Start Codex with the installed profile using `codex --profile collab`.

Run the focused tests with:

```sh
node --test config/codex-home/tests/*.test.mjs
```

See
[`docs/operations/codex-home-configuration-deployment.md`](../../docs/operations/codex-home-configuration-deployment.md)
for update, trust, rollback, and fresh-machine procedures.

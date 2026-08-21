# Owner Surface Protocol

## Purpose

Use this protocol to acquire exact externally owned tool information without
turning it into framework policy or a long-lived copied manual.

## Source Record

For each selected surface record:

| Field | Meaning |
| --- | --- |
| `provider` and `surface` | CLI, API, MCP, connected app or local binary |
| `capability` | provider-neutral capability required by the consumer |
| `ownerSourceRef` | exact official page or version-matched guide locator |
| `ownerRevision` | advertised revision, installed version or `unknown` |
| `observedAt` | timestamp for the actual observation |
| `inputOutputErrorContract` | schemas/fields and documented failures, by reference |
| `projectPolicyRef` | separate authority, target and effect rule |
| `freshness` | current, stale or unknown plus invalidation triggers |
| `limitations` | conflicts, missing guarantees and unsupported inferences |

Never combine CLI, plugin, connector, server and API revisions into one
version unless the owner explicitly publishes that compatibility guarantee.

## Retrieval Procedure

### Orca

Use the public CLI's version-matched discovery surface before constructing an
exact command:

```sh
orca skills get orca-cli
orca agent-context --json
orca status --json
```

The guide owns exact command syntax. `agent-context` advertises the installed
command schema; `status` is a current environment observation. Neither grants
project authority. Retain only sanitized revision and capability evidence in a
portable artifact.

### MCP

Read the current MCP tools specification, then the concrete server owner's
documentation. Record advertised tool names and schemas as untrusted evidence;
narrow the host-visible toolset and validate inputs, outputs and errors. Keep
authentication and mutable connection data local.

Owner locator:
`https://modelcontextprotocol.io/specification/draft/server/tools`.

### GitHub

Read the project GitHub integration policy first, then current GitHub CLI/API
or MCP owner documentation for the selected surface. For MCP, bind only the
required toolset or individual tools. Reread repository, target, permission and
result state before and after any separately authorized effect.

Owner locator:
`https://docs.github.com/en/copilot/how-tos/provide-context/use-mcp-in-your-ide/configure-toolsets`.

### OpenAI

Use current official OpenAI documentation for OpenAI-specific tool and model
behavior. Keep tool descriptions concise and explicit about return fields,
types and errors; name allowed tools, handoffs, retry and stopping limits; and
evaluate final output. This is instruction-design evidence, not provider access
or project authority.

Owner locator:
`https://developers.openai.com/api/docs/guides/latest-model`.

## Compatibility Decision

Return one of:

- `ready`: all required capability and freshness evidence is present;
- `ready_with_limitations`: non-blocking gaps are owned and bounded;
- `ask_human`: project authority or a material tradeoff is unresolved;
- `blocked`: a required capability, target, source or safety boundary is
  absent.

On version mismatch, prefer a version-matched owner guide plus current
observation for exact provider semantics, preserve the reusable-profile drift,
and open a knowledge refresh through its owner. Do not silently rewrite the
profile during unrelated work.

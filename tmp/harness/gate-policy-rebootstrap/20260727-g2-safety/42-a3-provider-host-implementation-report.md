# A3 provider-host empty-allowlist implementation report

## packet_status

`DEFER_RETURN`

The authorized internal A3 slice is implemented and its focused tests pass, but
the Track A A3 safety claim is not closable in the authorized owner set.
Inspection found direct legacy SDK construction paths that accept nonempty MCP
or tool state in two out-of-scope framework agent factories. Per the report-40
stop condition and coordinator direction, this packet does not claim A3 PASS
and G2 remains deferred.

## provenance

- Active authority: G2 shared evidence, A1 reports 94/95/36/97, A2 final report
  92, A3 readiness report 40, and return report 41.
- Coordinator corrections applied:
  - every rejected readiness decision includes `wouldBlock: true`;
  - stable projection and registration reason codes remain in the internal
    vocabulary;
  - CLI readiness precedes local-context work and all visible stream events;
  - probe and model commands share one adapter-owned executable snapshot;
  - exact SDK readiness is re-evaluated immediately before every in-scope SDK
    Agent construction.
- No public export, Gateway, root, dependency, manifest, lockfile, A1, A2, A4,
  Track B, or P1-P4 file was edited by this slice.

## within_scope_semantics

### strict internal decision

`provider-host-empty-v1` has one ready state with type-level and runtime
`nativeToolAllowlist: []` and `mcpAllowlist: []`. Rejections use fixed,
value-free reason codes and carry `wouldBlock: true`; there is no
development-open, approval, or capability-enabling branch. Malformed or
inconsistent readiness fails closed through the fixed
`ProviderHostEnforcementError` message.

### CLI mechanisms

- Claude and Ollama use the existing admitted `CliCommandRunner` for exact
  `claude_version_probe` / `ollama_version_probe` commands.
- The probe receives the same immutable adapter `executable` value later used
  by the model command; neither path independently rereads environment state.
- Only Claude `2.1.178 (Claude Code)` and Ollama
  `ollama version is 0.31.1` are ready. Missing, drifted, stderr-bearing, or
  unreadable output rejects without retaining output.
- Codex is statically unavailable with
  `provider_host_mechanism_unavailable` before a runner call, client fallback,
  or model process.
- Claude text/structured/repair and stream commands emit only the report-36
  strict empty-tool/empty-MCP argv. Ollama emits all three explicit
  experimental false flags on every path.
- Readiness runs before `prepareInput`, local-tool work, or initial stream
  events, and again immediately before a streamed model command. Structured
  repair re-attests before the repair command.

### SDK mechanisms

- OpenAI Agents and Core must both resolve as `0.11.6` on every check.
  In-scope OpenAI Agent constructors explicitly receive `tools: []` and
  `mcpServers: []`.
- Strands must resolve as `1.4.0` on every check. Its in-scope Agent constructor
  explicitly receives `tools: []`.
- Package metadata is read without caching; no reflection or permissive
  fallback establishes readiness.

### MCP registries

Both authorized legacy MCP registries reject every named MCP before registry
lookup, projection filtering, server/client/transport construction, DNS,
process, network, or connect. Empty declarations preserve their prior empty
active/failed and close/disconnect behavior.

## exact_authorized_files_changed

- `application/model-execution/provider-host-enforcement.ts` (new)
- `adapters/outbound/model-execution/provider-host-mechanism-attestation.ts`
  (new)
- `adapters/outbound/model-execution/cli/cli-model-adapter.ts`
- `adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts`
- `adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts`
- `adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts`
- `adapters/outbound/model-execution/cli-workflow-ai-client.ts`
- `adapters/outbound/model-execution/workflow-ai-client-factory.ts`
- `adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
- `adapters/outbound/model-execution/openai-agents-workflow-ai-client.ts`
- `adapters/outbound/model-execution/strands-agents-runtime-driver.ts`
- `adapters/outbound/framework/openai-agents/mcp-server-registry.ts`
- `adapters/outbound/framework/strands/mcp-client-registry.ts`
- `test/provider-host-enforcement.test.ts` (new)
- `test/provider-host-mcp-registration.test.ts` (new)
- `test/cli-workflow-ai-client-dip.test.ts`
- `test/agent-runtime-driver.test.ts`
- this report

## focused_validation

Node `v22.17.0`, npm `10.9.2`:

```text
npm --prefix apps/components/core-domain/agent-runtime run typecheck
PASS

npm --prefix apps/components/core-domain/agent-runtime test -- --run \
  test/provider-host-enforcement.test.ts \
  test/provider-host-mcp-registration.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/agent-runtime-driver.test.ts \
  test/agent-execution-selection.test.ts \
  test/runtime-tool-projection.test.ts
PASS: 7 files, 64 tests
```

The focused proof covers exact admitted probe commands, executable identity
sharing, exact version and drift behavior, `wouldBlock: true`, no readiness
cache, Codex zero-runner rejection, named-MCP zero-registry-read rejection,
empty declaration compatibility, stable non-leaking evidence, and the
authorized factory failure shape.

The required A1 compatibility test was also run under Node 22/npm 10:

```text
npm --prefix apps/components/core-domain/agent-runtime test -- --run \
  test/runtime-host-invocation-admission.test.ts \
  -t "keeps generated prompt carriers option-safe but denies legacy Claude and Ollama argv"
FAIL: 1 failed, 59 skipped
```

That A1-owned test still requires legacy bare Claude/Ollama argv. The A3
implementation must emit the report-36 strict argv, so the assertion cannot
remain true. It was not edited because it is outside this dispatch.

Full package, build, lint, Gateway, fitness, installed mechanism, and network
validation were not represented as passing after the stop condition. The
earlier focused typecheck and A3 matrix are evidence only, not closure.

## stop_condition_and_minimal_owner_expansion

The direct bypass is exact:

1. `adapters/outbound/framework/openai-agents/agent-factory.ts`
   accepts caller-supplied nonempty `mcpServers`, passes them to `new Agent`,
   and clone paths can preserve that registration.
2. `adapters/outbound/framework/strands/agent-factory.ts`
   accepts `mcpClients`, registers them as `tools`, and reconstructs agents
   from extracted tool state.

The minimal serialized owner expansion is:

- the two factory source files above;
- `test/workflow-declaration-runners.test.ts` for zero-construction,
  clone/reconstruction, and ordinary empty-declaration compatibility; and
- `test/runtime-host-invocation-admission.test.ts` only to replace the
  intentional fail-closed-interval legacy argv expectation with the final
  strict argv/admission expectation.

No compile-workflow, public contract, export, Gateway, root, dependency, A1
policy/runner, A2, or A4 expansion is recommended. If either legacy factory
cannot reject nonempty material and explicitly construct empty registrations
inside that bounded set, A3 must remain deferred.

## compatibility_and_residual_risk

- Ordinary supported Claude/Ollama command shapes are intentionally changed
  from the temporary legacy interval to explicit strict-disable shapes.
- Ordinary exact-version OpenAI/Strands in-scope model paths retain their
  existing model/output behavior with explicit empty registrations.
- A1 admission and A2 result/event admission ordering remain intact.
- Named MCP and Codex CLI requests are intentionally fail closed.
- Residual high risk: the two out-of-scope legacy agent factories can still
  construct SDK agents with nonempty registration, so the global empty
  provider-host invariant is not yet true. G2 must remain deferred until the
  serialized owner expansion closes and independently validates those paths.

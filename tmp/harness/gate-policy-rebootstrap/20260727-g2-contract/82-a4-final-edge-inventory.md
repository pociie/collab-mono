# A4 Final-Edge Inventory

## Verdict

**RETURN**

Packet `90` cannot be implemented honestly within its approved path family.
The current code has both (a) no authoritative configuration revision,
approval-settlement revision, expiry, or revocation source and (b) a
production-reachable legacy `WorkflowAIClient` execution family that does not
carry `executionCompatibility` and is not in the A4 path authorization.
Packet `90` itself makes either condition a return to an explicit decision
gate.

This is a read-only independent inventory. It does not implement A4, change a
runtime path, or propose activation.

## Bound decision material

| Material                                      | SHA-256 / state                                                                    |
| --------------------------------------------- | ---------------------------------------------------------------------------------- |
| `90-public-contract-decision-request.md`      | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986`                 |
| `92-public-contract-decision-final-review.md` | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578`                 |
| `93-public-contract-decision-record.md`       | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6`; approved `yes` |
| Active plan                                   | A4, Gateway mapping, and activation remain `not_started`; G2 remains `deferred`    |
| Current source                                | No `executionCompatibility` symbol exists in Agent Runtime or Chat Gateway         |

Record `93` binds the user's `yes` to the exact packet-90 hash. It does not
authorize correction of a newly discovered missing source, carrier, file, or
edge taxonomy. Review `92:119-122` also says any additional required path
returns to an explicit decision gate.

## Return findings

### R1 — no authoritative revision, settlement, expiry, or revocation source

Packet `90:700-702,851-854` requires a return if immutable configuration
revision or approval settlement needs another owner/public file, if either
lacks an authoritative source, or if revocation freshness cannot be checked
immediately.

Current owner material cannot supply the required values:

- `domain/execution-configuration/configuration.ts:27-34` exposes only an ID,
  grants, approvals, boundary, contract, and optional capability link.
- `configuration-ref.ts:1-25` contains only one string `id`; it has no
  revision.
- `approval.ts:9-14` contains `id`, `grantRef`, reason, and one `granted`
  boolean. `approval.ts:68-78` can only turn that boolean on and snapshot it.
  There is no settlement identity/revision, issued/observed time, expiry, or
  revocation state/source.
- `configuration-policies.ts:40-84` receives only a detached
  `ConfigurationSnapshot` and decides whether any approval boolean is false.
  It cannot determine whether an earlier true value was subsequently revoked.
- `Configuration.snapshot()` at `configuration.ts:459-468` provides no
  monotonic or content-bound revision from which current settlement freshness
  could be established.

Hashing or numbering that detached snapshot inside the one authorized policy
file would create a derivative, not an authoritative current settlement or
revocation source. Consequently the packet's required fields
`configurationRevision` and `approvalSettlementRevision`, and its final-edge
revocation check, cannot be implemented without expanding owner scope.

### R2 — a production-reachable legacy model-client family has no A4 carrier

The packet models only driver creation and driver execution carriers.
`ServerAIClientRequest` at
`chat-gateway/application/ports/outbound/runtime/runtime-model-client.ts:18-24`
has no `executionCompatibility`; only
`ServerAgentRuntimeDriverRequest:31-35` is selected for the additive carrier.

The legacy family is nonetheless production wired:

1. `runtime-adapter.providers.ts:46-50` publishes `MODEL_CLIENT_FACTORY`.
2. `server-ai-clients.ts:173-195` calls
   `runtimeModelAdapters.createWorkflowAIClient`.
3. `prompt-run-model-execution-collaboration.ts:53-88` calls that factory and
   exposes its client to agent reply, structured generation, and context
   review.
4. `workflow-modification.service.ts:32-43` independently calls the same
   factory.
5. Agent Runtime `composition/model-interaction.ts:54-62` binds the client to
   model-interaction use cases; `generate-agent-reply-use-case.ts:58-66` calls
   `streamText`/`generateText`, while
   `generate-structured-output-use-case.ts:17-22` calls
   `generateStructured`.
6. `workflow-ai-client-factory.ts:16-25` also has no compatibility carrier. It
   can construct `OpenAIAgentsWorkflowAIClient` at `:54-60` or
   `CliWorkflowAIClient` at `:63-67`.
7. The OpenAI client constructs `OpenAIProvider` at
   `openai-agents-workflow-ai-client.ts:77-88`, constructs an SDK `Agent` at
   `:98-110`, constructs a `Runner` at `:91-95`, and invokes `Runner.run` at
   `:113-124`, `:129-135`, and `:140-164`.
8. The CLI client performs local-tool preparation and then command execution;
   its runner ultimately spawns at `cli-command-runner.ts:233-248` or
   `:341-358`.

The same legacy client is also reachable behind a forced `local_cli` outer
driver selection because `LocalCliSurfaceDriverBuilder.build` calls the
workflow-client factory at `agent-runtime-driver-factory.ts:194-206`.

None of `openai-agents-workflow-ai-client.ts`,
`workflow-ai-client-factory.ts`, `cli-workflow-ai-client.ts`,
`cli-command-runner.ts`, the legacy model-interaction use cases, or the
Gateway `MODEL_CLIENT_FACTORY` consumers is an authorized A4 path. A check on
the newer outer driver does not protect the independent Gateway model-client
callers. This invalidates review `92` finding H2's assertion that the listed
carrier chain covers the current call order.

### R3 — the authorized local-tool file cannot realize packet-90 ordering

Packet `90:496` requires `local_tool_invoke` after A1 input admission and
before the runner/browser/host call. The only authorized final-edge file is
`local-tool-context.ts`.

- Curl: `local-tool-context.ts:180-186` performs an A2 runtime-policy hook and
  then enters `fetchUrlWithCurl`. Inside that same file, `:109` opens the
  network proxy before `:113-144` calls the runner.
- Browser: `local-tool-context.ts:220-225` performs the A2 hook and then calls
  the browser collaborator.
- Actual A1 network admission occurs only inside the out-of-scope
  `runtime-network-egress-proxy.ts:291-297`. That function then creates and
  listens on a local server at `:298-338`.
- Browser execution continues in the out-of-scope `browser-fetch.ts:120-187`:
  proxy open, dynamic Playwright load, Chromium launch, context/page creation,
  and navigation.
- CLI A1 command admission occurs inside the out-of-scope
  `cli-command-runner.ts:233-240` or `:341-348`, immediately before spawn.

A check in `local-tool-context.ts` before either collaborator call is before
A1, not after it. A check after returning from the collaborator is after the
host effect. Curl cannot insert the check after proxy admission without also
allowing the proxy's local-server side effect first. Satisfying the exact
ordering therefore requires an A1 admission/token collaboration or edits in
the proxy/browser/runner family, all outside the approved A4 paths.

### R4 — unenumerated provider/process/browser/network edges

Packet `90:480,507-511` declares its `edgeKind` union exhaustive and stops on
any discovered provider callback, constructor, process, browser, network, or
irreversible edge that cannot be folded into a nearby kind.

The legacy family exposes model-host invocations that are neither public
`driver_stream`/`driver_run` nor tool invocations:

- OpenAI `Runner.run`:
  `openai-agents-workflow-ai-client.ts:116-124,131-135,142-164`.
- CLI model/version processes:
  `cli-workflow-ai-client.ts` delegates to `CliCommandRunner`; actual spawn is
  `cli-command-runner.ts:243-248,353-358`.
- Network proxy listener/DNS/outbound socket:
  `runtime-network-egress-proxy.ts:291-338,360-370,456-516`.
- Browser process/network:
  `browser-fetch.ts:130-187`.

The exhaustive union has no legacy model-client/model-host invocation kind.
Labeling these as `driver_stream`, `driver_run`, or `local_tool_invoke` would
violate the packet's no-folding rule.

The current driver family also has host-support SDK constructors adjacent to
the enumerated `sdk_agent_construct`:

- `openai-agents-runtime-driver.ts:226-234`: `OpenAIProvider`, `Runner`.
- `strands-agents-runtime-driver.ts:105-112`: `OpenAIModel`.
- `openai-agents-workflow-ai-client.ts:84-95`: `OpenAIProvider`, `Runner`.

These may not themselves perform network I/O, but they create the provider
objects that own the later host calls. Packet `90` gives them no independent
stable edge identity and expressly says a newly found constructor cannot be
silently absorbed by `sdk_agent_construct`.

## Stable-edge inventory

In the matrix, `all` means one edge record per applicable configuration grant
of kind `tool | skill | mcp | assistant_hook | runtime_policy_hook`; it does
not collapse grants or subjects. “Covered” assesses whether packet 90 names a
file where the required check could be placed without another discovered
blocker.

| Current edge and exact anchor                                                                                                                                                                         | Reachability now                                                                                                                                                                                | Grant kind / packet-90 `edgeKind`                      | Required pre-side-effect point                                                                           | Current collaborator and test/fake                                                                                                                                                   | Authorized family coverage                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Gateway outer create: `runtime-text-response-generation.ts:39-55`, factory call `:42`                                                                                                                 | Production callable; test-runtime branch also callable                                                                                                                                          | `all` / `outer_driver_create`                          | Before `factory.create`; missing material must not call even the fake                                    | `AgentRuntimeDriverFactoryPort`; `runtime-text-response-generation.test.ts:80-103,150-161` has `vi.fn` factory/driver                                                                | **Yes**, Gateway carrier/check files are named                                         |
| Gateway server adapter: `server-ai-clients.ts:197-228`; test fake at `:201-202`, real adapter at `:205-215`                                                                                           | Production and test-runtime callable                                                                                                                                                            | `all` / `outer_driver_create`                          | Before test fake creation or real adapter call                                                           | `ServerRuntimeModelAdapterFactory`; test-runtime driver is an in-file fake                                                                                                           | **Yes**, if it blocks before the environment branch                                    |
| Agent Runtime outer factory: `agent-runtime-driver-factory.ts:256-303`; resolver `:264`, selection `:273`, builder `:282`                                                                             | Production callable                                                                                                                                                                             | `all` / `outer_driver_create`                          | First operation, before resolver/selector/builder                                                        | Injected resolver, selector, builder; `agent-runtime-driver.test.ts:1804-1888` records all three                                                                                     | **Yes**                                                                                |
| Outer driver constructors: OpenAI `agent-runtime-driver-factory.ts:149-162`, Strands `:171-182`, local `:194-214`                                                                                     | Callable after selection; SDK/CLI host execution remains A3-attested                                                                                                                            | `all` / `outer_driver_create`                          | Covered at factory entry and rechecked for exact selected-surface subject before `new`                   | Surface builder registry; fake builder at `agent-runtime-driver.test.ts:1890-1942`                                                                                                   | **Yes**                                                                                |
| Local driver stream: `local-cli-agent-runtime-driver.ts:77-148`; delegate calls `:97-104,:123-130,:139`                                                                                               | Production callable                                                                                                                                                                             | `all` / `driver_stream`                                | First generator advancement, before projection or delegate acquisition/advancement                       | Injected `WorkflowAIClient`; fake at `agent-runtime-driver.test.ts:1503-1587`                                                                                                        | **Yes**, but its legacy client may require additional downstream edges                 |
| OpenAI driver stream: `openai-agents-runtime-driver.ts:197-293`; provider calls `:238-246,:256-285`                                                                                                   | Callable when exact A3 SDK attestation and credentials are available                                                                                                                            | `all` / `driver_stream`                                | First generator advancement, before projector, SDK construction, or `Runner.run`                         | Projectors and attestation injectable; SDK `Agent`/provider/runner are concrete and have no zero-call fake                                                                           | **Yes** for entry check; **insufficient** for hidden constructors                      |
| Strands driver stream: `strands-agents-runtime-driver.ts:177-244`; provider calls `:215-228`                                                                                                          | Callable when exact A3 SDK attestation and credentials are available                                                                                                                            | `all` / `driver_stream`                                | First generator advancement, before projector, SDK construction, or generator acquisition/advance        | Projectors and attestation injectable; SDK `Agent`/model are concrete                                                                                                                | **Yes** for entry check; **insufficient** for hidden constructor                       |
| Driver run: local `local-cli-agent-runtime-driver.ts:150-155`, OpenAI `openai-agents-runtime-driver.ts:295-300`, Strands `strands-agents-runtime-driver.ts:246-251`                                   | Public methods callable; Gateway production currently selects `stream`                                                                                                                          | `all` / `driver_run`                                   | Method entry before collector or call to `this.stream`                                                   | Injected result collectors; local collaborator tests at `agent-runtime-driver.test.ts:1589-1656`                                                                                     | **Yes**; run and nested stream remain independent checks                               |
| Direct OpenAI SDK Agent: `openai-agents-runtime-driver.ts:214-225`                                                                                                                                    | Callable only after A3 exact-version attestation                                                                                                                                                | `all` / `sdk_agent_construct`                          | Immediately before `new Agent` after independent current freshness check                                 | Concrete SDK constructor; no injected constructor fake in this driver                                                                                                                | **Yes** path; current fake seam is missing                                             |
| Direct Strands SDK Agent: `strands-agents-runtime-driver.ts:194-212`                                                                                                                                  | Callable only after A3 exact-version attestation                                                                                                                                                | `all` / `sdk_agent_construct`                          | Immediately before `new Agent` and before `modelFor` constructs `OpenAIModel`                            | Concrete SDK constructor; no injected constructor fake in this driver                                                                                                                | **Yes** path; supporting model constructor remains unenumerated                        |
| Legacy model-client Agent: `openai-agents-workflow-ai-client.ts:98-110`                                                                                                                               | **Production reachable** through `MODEL_CLIENT_FACTORY`, and reachable through forced local outer selection                                                                                     | `all` / `sdk_agent_construct`                          | Immediately before `new Agent`, with the same preparation snapshot and current settlement                | Attestation injectable, but Agent/Runner concrete; no A4 carrier or zero-call constructor fake                                                                                       | **No** — file and carrier family are out of scope                                      |
| Legacy framework OpenAI Agent/clone: `framework/openai-agents/agent-factory.ts:26-27,79-100,104-131,135-158`                                                                                          | No non-test production caller of workflow engine found; tests call directly                                                                                                                     | `all` / `sdk_agent_construct`                          | Before injected factory at `:119` and before each `base.clone` at `:90`                                  | Injected `OpenAIAgentFactory`; `workflow-declaration-runners.test.ts:380-504` has factory/clone spies                                                                                | **Yes**                                                                                |
| Legacy framework Strands Agent/reconstruction: `framework/strands/agent-factory.ts:21,99-125,129-152`                                                                                                 | No non-test production caller of workflow engine found; tests call directly                                                                                                                     | `all` / `sdk_agent_construct`                          | Before factory calls at `:114` and `:147`                                                                | Injected `StrandsAgentFactory`; tests `workflow-declaration-runners.test.ts:506-625`                                                                                                 | **Yes**                                                                                |
| Provider-native tool callback/invocation                                                                                                                                                              | **Unreachable**: all current provider agent configurations use `tools: []` (`openai-agents-runtime-driver.ts:223`, `strands-agents-runtime-driver.ts:203`, framework factories `:123` / `:117`) | `tool` / `provider_tool_invoke`                        | Before a future provider callback                                                                        | No current callback or fake                                                                                                                                                          | N/A now; any future callback is a new stop/review                                      |
| OpenAI MCP registry lookup: `mcp-server-registry.ts:21-36`                                                                                                                                            | Positive path **unreachable**: A3 empty-name check at `:31` precedes loop                                                                                                                       | `mcp` / `mcp_registry_lookup`                          | Before `registry.find` at `:36`                                                                          | Registry array; Proxy proves zero reads at `provider-host-mcp-registration.test.ts:13-32`                                                                                            | **Yes**                                                                                |
| Strands MCP registry lookup: `mcp-client-registry.ts:20-35`                                                                                                                                           | Positive path **unreachable**: A3 check at `:30`                                                                                                                                                | `mcp` / `mcp_registry_lookup`                          | Before `registry.find` at `:35`                                                                          | Same Proxy test                                                                                                                                                                      | **Yes**                                                                                |
| OpenAI MCP server construction: stdio `mcp-server-registry.ts:64-78`, HTTP `:79-87`                                                                                                                   | **Unreachable** under A3; framework engine also has no production caller                                                                                                                        | `mcp` / `mcp_server_construct`                         | Immediately before each server constructor                                                               | Concrete SDK constructors; no constructor factory fake                                                                                                                               | **Yes** path; zero-constructor seam absent                                             |
| Strands transport construction: stdio `mcp-client-registry.ts:46-56`, HTTP `:58-60`                                                                                                                   | **Unreachable** under A3                                                                                                                                                                        | `mcp` / `mcp_transport_construct`                      | Before transport/URL construction, DNS, process, or network                                              | Concrete MCP SDK transports; no factory fake                                                                                                                                         | **Yes** path; zero-constructor seam absent                                             |
| Strands client construction: `mcp-client-registry.ts:57,60`                                                                                                                                           | **Unreachable** under A3                                                                                                                                                                        | `mcp` / `mcp_client_construct`                         | Immediately before each `new McpClient`                                                                  | Concrete SDK client; no factory fake                                                                                                                                                 | **Yes** path; zero-constructor seam absent                                             |
| MCP connect: OpenAI `mcp-server-registry.ts:89`; Strands `mcp-client-registry.ts:63`                                                                                                                  | **Unreachable** under A3                                                                                                                                                                        | `mcp` / `mcp_connect`                                  | Immediately before each `connect()`                                                                      | Concrete server/client; current test covers only A3 rejection/empty list                                                                                                             | **Yes**                                                                                |
| MCP tool callback/invocation                                                                                                                                                                          | **Unreachable**: A3 rejects every named MCP before lookup; no repository-owned callback exists                                                                                                  | `mcp` / `mcp_tool_invoke`                              | Before a future exact SDK/repository tool call                                                           | No current callback or fake                                                                                                                                                          | N/A now; cannot infer future coverage from connect check                               |
| Curl local tool: caller `local-tool-context.ts:178-186`; proxy/runner `:98-154`                                                                                                                       | Callable for admitted `web.fetch` from CLI workflow client                                                                                                                                      | `tool` / `local_tool_invoke`                           | After A1 network/command admission and before proxy listener/process/network host effect                 | Injected runner/discovery; local-context fake at `chat-runtime-context.test.ts:1952-1997`; spawn fake in `runtime-host-invocation-admission.test.ts:351-379`                         | **No exact ordering** within authorized file                                           |
| Browser local tool: `local-tool-context.ts:211-225`; browser host `browser-fetch.ts:120-187`                                                                                                          | Callable for admitted `browser.fetch` from CLI workflow client                                                                                                                                  | `tool` / `local_tool_invoke`                           | After A1 URL admission and before proxy/browser launch/navigation                                        | Injected `browserFetch`; local fake `chat-runtime-context.test.ts:1972-1991`; browser seams in `runtime-host-invocation-admission.test.ts:1836-1865`                                 | **No exact ordering** within authorized file                                           |
| Executable skill/script dispatch                                                                                                                                                                      | **Absent/unreachable**. `local-skill-context.ts:334-359` only discovers and reads `SKILL.md` excerpts                                                                                           | `skill` / `skill_execute`                              | Before any future process/script execution                                                               | Filesystem-backed read-only loader; no executor                                                                                                                                      | N/A now; read-only loading is not execution                                            |
| Executable assistant-hook dispatch                                                                                                                                                                    | **Absent/unreachable**. Current assistant-hook data is manifest/planning material only                                                                                                          | `assistant_hook` / `assistant_hook_dispatch`           | Before any future executable dispatch                                                                    | No dispatcher or fake exists                                                                                                                                                         | N/A now; future executor needs a fresh anchor review                                   |
| Runtime-policy hook dispatch: entry `runtime-policy-hooks.ts:179-215`; preparation caller `prepare-runtime-execution-use-case.ts:595`; local before/after callers `local-tool-context.ts:180,220,229` | Callable; current built-ins are pure validators                                                                                                                                                 | `runtime_policy_hook` / `runtime_policy_hook_dispatch` | Before every dispatcher selection/call, independently for before-subagent, before-tool, and after-result | Preparation injects `policyHookDispatcher`; fake at `prepare-runtime-execution-materials.test.ts:1610`; direct tests at `chat-runtime-context.test.ts:1529-1549,1672-1729,2025-2070` | **Yes**, if the unchanged snapshot can reach every caller; R1 still prevents freshness |

## Reachability conclusion

The A3 distinction is exact:

- Provider-native **tools** are unreachable because every SDK Agent currently
  receives an explicit empty tool list.
- Positive MCP lookup/construction/transport/connect/tool execution is
  unreachable because `requireEmptyProviderHostMcpNames` rejects every
  nonempty name before lookup. The legacy framework workflow engines also have
  no non-test production call site.
- Read-only skill loading and assistant-hook manifest material do not create
  executable edges.
- Provider **model** execution is not globally unreachable. The OpenAI and
  Strands outer drivers can call their SDKs when exact A3 mechanism/version
  attestation and credentials are present. The production legacy
  `MODEL_CLIENT_FACTORY` can do the same, and CLI model execution can spawn
  admitted Claude/Ollama processes. A3's empty provider-native-tool and MCP
  registrations do not protect those model-host calls.
- Every currently unreachable packet-90 edge still needs fail-closed A4
  handling where packet 90 requires it. A3 rejection is not permission to omit
  the A4 edge identity or to make a later nonempty path callable.

## Zero-invocation validation plan

This plan is a prerequisite specification, not authorization to implement it.
It cannot pass until R1-R4 receive a fresh decision and bounded owner changes.

1. Build one immutable owner snapshot fixture and one independent current
   settlement/revocation source. Generate table cases for missing, accessor,
   malformed, reserialized/lookalike, wrong object identity, wrong
   configuration ref, wrong configuration revision, wrong settlement
   revision, wrong grant, wrong edge, wrong subject, stale observation,
   expired approval, revoked approval, evaluated block, and effective block.
2. For `outer_driver_create`, assert zero Gateway factory calls, zero test
   driver creations, zero model resolver/selector/builder calls, and zero
   surface-driver/client constructors for every rejected case.
3. For each public `stream`, create the iterable and advance it. Assert zero
   projector, workflow-client, SDK constructor, runner, agent-stream, browser,
   process, and network calls. Creating an unadvanced async generator alone is
   not sufficient evidence.
4. For each public `run`, assert zero result-collector and nested stream calls.
   Then separately prove that an accepted run performs both the distinct
   `driver_run` and `driver_stream` checks.
5. Add injectable/observable constructor seams for direct OpenAI/Strands
   drivers and the legacy client. Assert zero `Agent`, `OpenAIProvider`,
   `Runner`, and `OpenAIModel` constructions on every rejection. Do not use an
   A3 failure as the sole proof of A4 behavior.
6. Retain the current Proxy registry test and add counters for MCP server,
   transport, client, connect, and tool collaborators. For nonempty synthetic
   names, prove A3 remains first-order fail-closed without registry reads; for
   isolated A4 tests, use authorized test doubles so every rejected A4 case
   proves zero calls at the exact stage.
7. Split A1 admission from local host execution with an owner-approved,
   single-use admitted input/lease. Test order as `A1 admit -> A4 current
freshness -> proxy/listener/runner/browser host`. Counters must cover DNS,
   `server.listen`, `spawn`, Playwright load, Chromium launch, page navigation,
   and outbound socket connect, not just the final HTTP result.
8. For runtime-policy hooks, count dispatcher selection and each concrete
   dispatch separately for before-subagent, before-tool, and after-result.
   Missing/revoked/stale A4 material must yield zero hook calls.
9. Keep explicit absence tests for provider tool callbacks, MCP tool
   callbacks, executable skill dispatch, and executable assistant-hook
   dispatch. A source scan plus construction tests must fail if a new callback
   or executor appears without a new edge decision.
10. Run focused owner/Gateway tests, full package typecheck/test, repository
    typecheck/fitness, scope diff, no-leak scans, Prettier, and no-index
    whitespace checks. No test may use activation, nonempty relaxation
    allowlists, real credentials, or real external hosts.

## Protected scope

This review protects all production code, tests, the active plan, package and
workspace manifests, dependencies and lockfiles, configuration, governance,
boundary maps, public exports/subpaths, CLI/socket/status/trace/reply shapes,
packets `90`/`92`, record `93`, and all existing audit/decision artifacts.
Only this report is authorized to change.

It also preserves these semantic floors:

- A1 path/network/process admission and A2 input/result admission ordering;
- A3 exact mechanism/version checks and empty provider-native-tool/MCP
  registrations;
- strict-only A4 with no `development_open` exception;
- no provider, MCP, tool, skill, hook, grant, credential, write authority,
  external action, or distributed A2A activation;
- no Gateway-manufactured decision, approval, revision, or settlement;
- no folding of a discovered edge into a nearby stable kind; and
- G2 remains deferred and G3 remains a later separate activation decision.

## Sequencing advice

1. Stop A4 implementation and return R1-R4 to a fresh explicit decision
   request. The existing standing `yes` does **not** authorize the required
   additional owner sources, carrier files, A1 collaboration, or taxonomy.
2. The new packet must first select an authoritative configuration revision
   and current approval settlement/revocation source owned by Agent Runtime.
3. It must then decide whether to retire/deny the legacy `MODEL_CLIENT_FACTORY`
   execution family or add the same immutable carrier and final-edge checks
   through its exact Agent Runtime and Gateway call graph.
4. It must enumerate stable kinds for direct legacy model-host/process/network
   invocation and decide the treatment of provider-support constructors.
5. It must authorize an A1-to-A4 admitted-input handoff that permits the
   required local-tool order without weakening A1/A2/A3.
6. Only after that decision may one Agent Runtime writer implement
   materialization, public projection, and final edges serially; a different
   read-only validator must execute the zero-invocation plan.
7. Do not start Gateway mapping, pass G2, or propose activation from this
   report.

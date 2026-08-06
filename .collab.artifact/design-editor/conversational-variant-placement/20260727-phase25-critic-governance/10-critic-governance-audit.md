# Phase 25 Vision-Critic Governance Audit

## Decision

`local_contract_gap_confirmed; no credentialed provider run authorized`

The active plan names the remaining slice precisely: the generator ceiling exists,
but critic cost/quota is outside the transactional envelope and provider/ledger
readiness has no credential-redacted UI projection
(`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:2401-2406`).
Current code is safe against a **generator-only** ceiling denial, but enabling the
vision critic can still issue paid calls that were neither quoted nor reserved.
Phase 25 should therefore be a local fake-provider and read-model slice; it should
not contact OpenAI or claim provider-account billing evidence.

## Current state, with exact evidence

| Area                            | What is implemented                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Audit result                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Generator quote and reservation | Generator capability carries a metered currency and per-image estimate (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-port.ts:18-22`); composition requires an operator estimate (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-images-http-adapter.ts:390-426`). The orchestrator reserves `maxCandidates` before `port.start` (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:123-173`, `:192-216`).                                                                                                                                                                                                                         | Closed for the current generator-only logical unit.                                                                                                                                                                                                                                                                                                                                                                                                          |
| Transactional ledger            | The file ledger has one quote and one `consumedUnits` scalar per operation (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/file-image-generation-governance.ts:11-24`), serializes authorization under one lock (`:44-139`, `:210-246`), and derives global reserved/settled totals (`:336-356`).                                                                                                                                                                                                                                                                                                                                                                                                       | Cannot represent generator and critic line items or separate quotas.                                                                                                                                                                                                                                                                                                                                                                                         |
| Observed generator settlement   | The provider event contract exposes `candidate-started` (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-port.ts:77-90`), the reducer deduplicates starts within a dispatch round (`:301-341`), and the orchestrator sums initial plus regeneration projections and settles that count (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:217-218`, `:484-507`). Existing cancel/partial/replay tests cover zero, one, and bounded regenerated generator units (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.test.ts:55-199`, `:527-618`).                                                                                              | Closed at terminal settlement, but starts are not journaled incrementally for a process death before settlement.                                                                                                                                                                                                                                                                                                                                             |
| Critic port and adapter         | Critic capability exposes only availability, provider/model, and abort support (`apps/agent/collab-agent-mcp/src/design-editor/design-image-quality-critic-port.ts:36-59`). The OpenAI Responses adapter may make up to three HTTP attempts (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-responses-image-quality-critic.ts:21-55`, `:77-128`) and its composition requires only provider, key, and model (`:160-184`).                                                                                                                                                                                                                                                                        | No billing quote, quota, logical-unit event, usage receipt, or governance identity.                                                                                                                                                                                                                                                                                                                                                                          |
| Orchestration order             | Generator capability and generator authorization are evaluated first; generator dispatch finishes before critic capability is read (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:98-173`, `:212-235`). Critique is then invoked once per eligible materialized result and again after bounded regeneration (`:248-416`, `:445-493`).                                                                                                                                                                                                                                                                                                                                                             | A missing/invalid critic quote cannot deny the combined operation before the generator call.                                                                                                                                                                                                                                                                                                                                                                 |
| Durable operation               | The operation stores one generator-shaped governance record (`apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-contracts.ts:35-46`), and finalization validates only one scalar unit cost/count (`apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-store.ts:250-317`). Quality metrics count accepted evaluations, rejections, and thrown critiques (`:318-345`), not billable critic starts.                                                                                                                                                                                                                                                                                                      | Critic authorization and observed settlement cannot be reconstructed from the operation artifact.                                                                                                                                                                                                                                                                                                                                                            |
| Cancellation/replay/restart     | Pre-dispatch abort releases the generator reservation (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:174-189`); terminal replay returns before capability or provider dispatch (`:81-86`); restart reconciles an authorized operation against the ledger before terminalization (`apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-store.ts:351-425`).                                                                                                                                                                                                                                                                                                                        | These semantics cover only the generator scalar. A reserved ledger record with observed-but-unsettled calls is currently released as zero (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/file-image-generation-governance.ts:168-195`), and reconciliation scans operation artifacts but cannot discover a ledger-only orphan (`apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-store.ts:361-380`). |
| Environment readiness           | `.env.example` declares generator quote/ceiling/quota and critic provider/model, but no critic quote/quota (`.env.example:61-72`). The README calls the critic optional and documents no critic billing envelope (`apps/agent/collab-agent-mcp/README.md:40-75`). Runtime composition silently returns `undefined` for an invalid generator ledger config (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:232-261`) and independently constructs generator and critic adapters (`:2756-2792`).                                                                                                                                                                                                           | Disabled and incomplete critic configurations cannot be distinguished by the orchestrator or UI as a typed readiness decision.                                                                                                                                                                                                                                                                                                                               |
| Root env propagation            | Turbo runs in strict env mode but passes only `OPENAI_API_KEY`; no Design Editor image/critic quote, quota, provider, model, or timeout names are declared (`turbo.json:3-40`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A shell can be correctly configured while a root Turbo task receives an incomplete configuration.                                                                                                                                                                                                                                                                                                                                                            |
| Read model and UI               | Concept-set projection copies only operation state and generation metrics (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:323-355`). The source and browser transport types likewise expose metrics but no governance/readiness projection (`apps/agent/collab-agent-mcp/src/design-editor/design-concept-contracts.ts:220-240`, `apps/tools/design-editor/src/mcp/toolTypes.ts:162-211`). The gallery renders regeneration and quality-result counts only (`apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx:369-392`); the diagnostics drawer contains batch, preview, source, candidate, and validation panels only (`apps/tools/design-editor/src/DesignEditorApp.tsx:2418-2452`). | Operators cannot see config readiness, combined authorization, observed generator/critic units, or ledger capacity.                                                                                                                                                                                                                                                                                                                                          |
| Tool/bridge surface             | `getDesignConceptSets` returns concept sets and artifact paths, not provider diagnostics (`apps/agent/collab-agent-mcp/src/tools/design-editor-tools.ts:1105-1144`), and the safe bridge has no diagnostic tool (`apps/tools/design-editor/server/mcpToolRouter.ts:1-39`). The browser bridge also forwards the raw MCP result (`apps/tools/design-editor/server/mcpBridgeServer.ts:89-105`).                                                                                                                                                                                                                                                                                                                                              | No credential-redacted diagnostic projection exists; any new projection must be allowlisted and tested through the full serialized bridge response.                                                                                                                                                                                                                                                                                                          |

## Exact gaps to close

### P0 — One atomic authorization must contain both provider lines

`ImageGenerationGovernancePort.authorize` currently accepts one provider/model,
one unit cost, and one limit (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-governance-port.ts:25-47`).
The ledger record repeats that scalar shape. Two sequential authorizations would
not be sufficient: a generator reservation could succeed, a critic reservation
could fail, and the system would need compensating release across a crash window.

Use one authorization and one ledger transaction with these line items:

```ts
type DesignImageGovernanceUnit =
  | 'generator-candidate'
  | 'vision-critic-evaluation';

interface DesignImageGovernanceQuoteLine {
  unit: DesignImageGovernanceUnit;
  providerId: string;
  modelId: string;
  currency: string;
  unitCostMinor: number;
  unitLimit: number;
}

authorize({
  operationId,
  idempotencyKey,
  lines: DesignImageGovernanceQuoteLine[],
}): Promise<
  | {
      approved: true;
      authorizationId: string;
      lines: Array<DesignImageGovernanceQuoteLine & {
        authorizedMinorUnits: number;
      }>;
      authorizedMinorUnits: number;
    }
  | {
      approved: false;
      reason:
        | 'invalid-quote'
        | 'currency-mismatch'
        | 'cost-ceiling-exceeded'
        | 'generator-quota-insufficient'
        | 'critic-quota-insufficient';
      detail: string;
    }
>;
```

The generator line limit is `plan.budget.maxCandidates`. When the critic is
ready, the critic line uses the same worst-case logical limit: every bounded
generator candidate can produce at most one logical critic evaluation. Internal
HTTP retries remain inside that logical unit, matching the existing
provider-neutral generator convention; the operator estimate must include the
adapter's bounded retry policy. The ledger checks the sum of both line costs
against the existing run cost ceiling and checks generator and critic quotas
independently, under the same file lock, before either provider is invoked.

### P0 — Readiness and the combined denial must happen before provider call 1

The two capabilities must be read before authorization, and both capability
implementations must remain local/pure. Use typed readiness instead of parsing
free-form reasons:

```ts
type ProviderReadiness = 'disabled' | 'incomplete' | 'ready';

interface DesignImageProviderReadiness {
  status: ProviderReadiness;
  code:
    | 'provider-not-selected'
    | 'credential-missing'
    | 'model-missing'
    | 'quote-missing'
    | 'quota-missing'
    | 'governance-ledger-ready'
    | 'ready';
}
```

An unset critic provider is explicitly `disabled` and may preserve today's
unevaluated-image behavior. Once the operator selects a critic provider,
missing credential/model/cost/quota is `incomplete` and must terminalize the
operation as unavailable before generator `start` or critic `critique`. A ready
critic contributes its quote line to the single authorization. This removes the
current behavior in which critic capability is not evaluated until after the
generator has completed.

Add operator-owned variables:

```text
COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR
COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA
```

Keep `COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR` as the combined run ceiling and
`COLLAB_DESIGN_EDITOR_IMAGE_QUOTA` as the generator-candidate quota. Declare all
Design Editor image/critic variables in Turbo's strict env contract; do not
change the root config opportunistically unless Phase 25 explicitly selects
that guarded structure slice.

### P0 — Journal observed units before advancing to the provider call

Quality outcome counters cannot be used as billing evidence. A malformed or
refused critic response can consume a provider unit while
`qualityEvaluatedCandidateCount` stays zero
(`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:342-415`);
an integrity failure can throw before any provider call
(`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-responses-image-quality-critic.ts:131-157`).

Extend the governance port with an idempotent journal:

```ts
observeUnit({
  authorizationId,
  operationId,
  unit,
  unitId, // bounded stable ID; duplicate IDs are replayed, not recounted
}): Promise<'recorded' | 'replayed'>;

settle({ authorizationId, operationId }): Promise<{
  status: 'settled';
  lines: Array<{
    unit: DesignImageGovernanceUnit;
    observedUnits: number;
    settledMinorUnits: number;
  }>;
  settledMinorUnits: number;
}>;
```

For generation, consume `candidate-started` and await
`observeUnit(generator-candidate, dispatchRound + candidateId)` before asking the
async iterator for its next event. The production adapter yields that event
before its fetch (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-images-http-adapter.ts:150-177`), so the ledger write can precede the network call. Metered adapters must emit an
explicit start; the current success/failure implicit-start fallback is
compatibility accounting, not crash-exact provider evidence.

For the critic, add a logical `evaluation-started` callback/event after contained
PNG integrity succeeds and immediately before the first Responses fetch. Await
the governance journal before that fetch. Emit it once per logical evaluation,
not per internal HTTP retry, with a stable ID such as
`round:<n>:candidate:<id>`. If the callback fails, the adapter makes no provider
call.

### P0 — Persist line-item settlement and reconcile crash windows

Replace the operation's scalar `governance` projection with a combined
authorization and per-line settlement. At minimum it must retain:

```ts
governance: {
  authorizationId: string;
  currency: string;
  status: 'authorized' | 'settled' | 'released';
  authorizedMinorUnits: number;
  settledMinorUnits: number;
  lines: Array<{
    unit: 'generator-candidate' | 'vision-critic-evaluation';
    providerId: string;
    modelId: string;
    unitCostMinor: number;
    unitLimit: number;
    authorizedMinorUnits: number;
    observedUnits: number;
    settledMinorUnits: number;
  }>;
}
```

Reconciliation must derive settlement from the ledger's durable observed unit
IDs. A stale reservation with zero observations is released; a stale
reservation with observations settles exactly those generator and critic
lines. Repeated reconciliation returns the same result. It must also scan and
release a stale ledger reservation that has no matching durable operation
authorization—the crash window between ledger authorization
(`design-image-generation-orchestrator.ts:143-160`) and operation authorization
(`:161-172`) is otherwise invisible to the current operation-driven scan.
Unknown or mismatched identities remain fail-closed.

## Required terminal semantics

| Scenario                                                  |                  Generator settlement |                                Critic settlement | Required outcome                                                                              |
| --------------------------------------------------------- | ------------------------------------: | -----------------------------------------------: | --------------------------------------------------------------------------------------------- |
| Combined cost or either quota denied                      |                                     0 |                                                0 | `unavailable`; generator start 0; critic start 0                                              |
| Abort before authorization/provider dispatch              |                                     0 |                                                0 | `cancelled`; no reservation remains                                                           |
| Abort after authorization but before first generator unit |                                     0 |                                                0 | release both lines                                                                            |
| Partial generation, one image reaches critic              |                 exact observed starts |            1 if evaluation-started was journaled | terminal `partial`/`failed` according to existing image state rules; unused capacity released |
| Critic integrity failure before evaluation-started        |                exact generator starts |                                                0 | retry/failure evidence is non-billable locally                                                |
| Critic refusal/error after evaluation-started             |                exact generator starts |                                                1 | critic failure remains fail-closed for quality, but accounting settles the observed unit      |
| Abort during critic after evaluation-started              |                exact generator starts |                                                1 | cancellation wins; no regeneration; observed unit remains settled                             |
| Bounded regeneration                                      | initial + regenerated observed starts | one per eligible logical critique in both rounds | never exceed either authorized line limit                                                     |
| Terminal idempotency replay                               |                             unchanged |                                        unchanged | no capability, authorization, observation, generator, or critic call                          |
| Restart after observed units but before terminal settle   |                 ledger-observed count |                            ledger-observed count | reconcile to `cancelled` with exact settled lines; repeat is idempotent                       |
| Restart with zero observed units                          |                                     0 |                                                0 | release; retry capacity becomes available                                                     |

## Credential-redacted diagnostic contract

Add a read-only adapter capability and safe MCP tool such as
`designEditor.getImageProviderDiagnostics`. It may call local capability
methods and a read-only ledger snapshot only; it must never call generator
`start`, critic `critique`, or a remote readiness endpoint.

The response should be an allowlisted projection, not a dump of `process.env`,
adapter options, ledger records, request headers, or caught error objects:

```ts
interface DesignImageProviderDiagnostics {
  schemaVersion: 'design-editor/image-provider-diagnostics/v1';
  generatedAt: string;
  aggregateReadiness: 'disabled' | 'incomplete' | 'ready' | 'denied';
  generator: {
    readiness: ProviderReadiness;
    code: string;
    providerId?: string;
    modelId?: string;
    credential: 'configured' | 'missing'; // status only
    unit: 'generator-candidate';
    currency?: string;
    unitCostMinor?: number;
    unitLimit?: number;
    conditioningMode?: 'none' | 'reference-image';
    supportsAbort?: boolean;
  };
  critic: {
    readiness: ProviderReadiness;
    code: string;
    providerId?: string;
    modelId?: string;
    credential: 'configured' | 'missing'; // status only
    unit: 'vision-critic-evaluation';
    currency?: string;
    unitCostMinor?: number;
    unitLimit?: number;
    supportsAbort?: boolean;
  };
  governance: {
    readiness: 'ready' | 'incomplete' | 'ledger-mismatch';
    maxCostMinor?: number;
    generatorQuotaUnits?: number;
    criticQuotaUnits?: number;
    reservedMinorUnits?: number;
    settledMinorUnits?: number;
    reservedUnitsByKind?: Partial<Record<DesignImageGovernanceUnit, number>>;
    observedUnitsByKind?: Partial<Record<DesignImageGovernanceUnit, number>>;
  };
  redaction: {
    credentialValuesExposed: false;
    environmentDumpExposed: false;
    authorizationHeadersExposed: false;
  };
}
```

Use stable readiness codes and UI-owned display copy; do not forward arbitrary
adapter errors as diagnostic reasons. Provider/model IDs, bounded numeric
quotes, capability flags, and aggregate ledger totals are allowed. API key
value, length, prefix, suffix, hash/fingerprint, raw environment variable
values, authorization headers, image data URLs, temporary asset refs, and
per-operation ledger records are forbidden.

Project the current operation's line-item governance alongside
`imageOperationRef` for gallery status, and expose the global diagnostic
separately for the diagnostics drawer. Add a small “이미지 provider” diagnostics
panel showing generator/critic readiness, combined reserved/settled cost, and
per-kind quota usage. Do not show this only after a failed generation; the
operator needs it before dispatch.

Because the browser bridge currently includes `rawResult`
(`apps/tools/design-editor/server/mcpBridgeServer.ts:99-105`), either omit that
field for this tool or prove the entire bridge response—including
`rawResult`—contains no sentinel secret. Add the tool to
`SAFE_DESIGN_EDITOR_TOOLS` and load it with the existing snapshot only when
diagnostics are enabled, or load it unconditionally if the read remains purely
local and bounded.

## Minimal file contract

| File                                                                                                                        | Minimal Phase 25 responsibility                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-governance-port.ts`                                  | Replace scalar quote/settlement with atomic line items; add idempotent observed-unit journal and redacted snapshot type.                                                                              |
| `apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/file-image-generation-governance.ts`      | Persist line items and stable observed unit IDs under the existing lock; enforce combined cost plus per-kind quotas; reconcile observed and orphaned reservations.                                    |
| `apps/agent/collab-agent-mcp/src/design-editor/design-image-quality-critic-port.ts`                                         | Add typed readiness/billing and one logical evaluation-start event/callback.                                                                                                                          |
| `apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-responses-image-quality-critic.ts` | Require explicit operator critic quote/quota once opted in; emit/await logical start after integrity validation and before fetch; never expose credentials.                                           |
| `apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts`                                     | Resolve both readiness states, atomically authorize both lines, journal both observed unit kinds, and settle/release them together before durable terminal projection.                                |
| `apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-contracts.ts` and `design-image-operation-store.ts`   | Persist and validate combined authorization/settlement; make restart reconciliation ledger-observation authoritative. Use an additive/versioned reader if existing v1 artifacts must remain readable. |
| `apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts`                                           | Compose typed config once, expose read-only redacted diagnostics, project operation governance, and reconcile ledger-only stale reservations.                                                         |
| `.env.example`, `apps/agent/collab-agent-mcp/README.md`, selected `turbo.json` slice                                        | Document the critic logical unit, quote, quota, combined ceiling, retry estimate, readiness states, and strict env propagation.                                                                       |
| `apps/agent/collab-agent-mcp/src/design-editor/app-adapter.ts` and `src/tools/design-editor-tools.ts`                       | Add read-only diagnostic adapter method/capability and MCP tool; return only the allowlisted projection.                                                                                              |
| `apps/tools/design-editor/server/mcpToolRouter.ts`, `src/mcp/designEditorApi.ts`, `src/mcp/toolTypes.ts`                    | Allowlist, fetch, and type the diagnostic; include line-item operation governance in the transport.                                                                                                   |
| `apps/tools/design-editor/src/DesignEditorApp.tsx` and a focused diagnostics panel                                          | Render explicit generator, critic, and ledger readiness plus observed settlement without rendering credentials or raw errors.                                                                         |

## Required deterministic tests

1. **Atomic provider-call-0 denial** — extend
   `design-image-generation-orchestrator.test.ts` near the existing
   generator-only denial (`:21-53`) with fake generator and critic counters.
   Deny once because critic cost pushes the combined ceiling over, and once
   because critic quota is zero; assert generator `start`, critic logical start,
   and critic `critique` are all zero and no reservation remains.
2. **Observed line settlement matrix** — extend the current generator
   zero/one/partial tests (`:55-271`) for successful critic, critic refusal after
   start, integrity failure before start, partial materialization, bounded
   regeneration, and cancellation during critic. Assert line-level operation
   settlement and file-ledger totals, not quality-result counters alone.
3. **Combined cross-instance ledger** — extend
   `file-image-generation-governance.test.ts:13-72` to prove two runtimes cannot
   oversubscribe combined cost, generator quota, or critic quota; duplicate
   observed unit IDs replay exactly and different kinds do not collide.
4. **Restart/crash windows** — extend
   `file-image-generation-governance-recovery.test.ts:13-115` and
   `design-image-operation-store.test.ts:232-369` for generator+critic
   observations before terminalization, repeat reconciliation, zero-observation
   release, already-settled preservation, mismatched identity fail-closed, and
   stale ledger-only reservation cleanup. A retry must regain both quotas.
5. **Terminal replay** — extend the existing orchestrator replay assertion
   (`design-image-generation-orchestrator.test.ts:55-107`) to assert no second
   authorize/observe/capability/generator/critic action.
6. **Configuration truth table** — extend
   `openai-responses-image-quality-critic.test.ts:23-42` and
   `openai-image-provider-composition.test.ts:5-34` for critic disabled,
   opted-in incomplete (missing model, key, cost, or quota), ready, currency
   mismatch, and strict-env propagation. All cases are local and make zero
   fetches.
7. **Diagnostic redaction** — add adapter/tool/bridge tests with a unique
   sentinel API key and arbitrary error containing that sentinel. Assert the
   fully serialized MCP and HTTP bridge responses contain neither the secret,
   `Bearer`, raw env objects, nor headers; assert only
   `credential: configured|missing`. Cover disabled, incomplete, ready, denied,
   and ledger-schema/config-mismatch states with provider counters fixed at
   zero.
8. **UI projection** — add a focused diagnostics-panel DOM test plus a gallery
   operation-settlement test. Assert generator and critic labels, per-kind
   observed units, combined reserved/settled amounts, incomplete/denied copy,
   and accessible status semantics; assert the sentinel secret and raw
   diagnostic reason never render.
9. **Safe tool routing** — update the router allowlist test for the diagnostic
   read while continuing to reject non-allowlisted/source-apply tools. The
   diagnostic call must not increase any provider call counter.

## Exit boundary

Phase 25 is locally complete only when the combined fake-provider denial proves
provider-call-0, both observed unit kinds survive partial/cancel/replay/restart
semantics, and the full browser bridge/UI projection passes sentinel-secret
redaction. Provider-account receipts, real quota behavior, and real critic
quality remain separately approved operational evidence; this audit performed
no paid or credentialed request.

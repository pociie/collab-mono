# G2 Hard-Safety Gap Fan-In — First Track A Slice

## Decision

- Parent gate: `G2=defer`
- Campaign: `chat-gateway-gate-rebootstrap-core`
- Track: `Track A`
- Selected capability:
  `route-runtime-posture-hard-safety-secret-result-admission`
- Selected slice:
  `g2-track-a-agent-runtime-secret-result-admission-v1`
- A1 path/shell host admission: `not_selected_for_implementation`
- A3 provider-native host enforcement: `not_selected_for_implementation`
- A4 execution-time grant compatibility: `blocked_on_public_decision`
- Track B P1-P4: `not_selected`
- Public contract or socket change: denied
- Runtime capability activation: denied

The first safety slice strengthens strict admission only. It does not pass G2,
activate `development_open`, enable a provider/tool/MCP, authorize a grant, or
select product work.

## Evidence

- Shared packet:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/00-shared-evidence.md`
- Owner finding:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/10-agent-runtime-hard-safety-finding.md`
- Parent G2 fan-in:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/80-g2-fan-in-report.md`
- Current focused baseline:
  - Agent Runtime: 6 files / 131 tests passed
  - Chat Gateway: 5 files / 21 tests passed

## Why A2 Is First

- It is Agent Runtime-owned and can remain internal.
- It requires no package export, inbound/composition signature, socket
  payload, root configuration, provider registration, or grant change.
- It closes a current result-admission gap rather than opening a capability.
- A1 and A3 share host/driver files and depend on a reusable result-admission
  seam; A4 requires an explicit public-contract decision.

## Authorized Paths

Only these Agent Runtime files and the run-local report are authorized:

- `apps/components/core-domain/agent-runtime/domain/tooling/secret-bearing-material-policy.ts`
- `apps/components/core-domain/agent-runtime/domain/tooling/tool-guard-policy.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-driver-event-admission.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-tool-context.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
- `apps/components/core-domain/agent-runtime/test/chat-runtime-context.test.ts`
- `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/20-a2-implementation-report.md`

If an index, package export, public port, Gateway source, additional adapter,
or root file is required, stop and return a scope-expansion finding.

## Exact Contract

1. Add an internal classifier that examines textual material without returning
   or recording the matched value.
2. Stable evidence may contain only:
   - classifier/rule id;
   - field category;
   - decision/reason code;
   - count or boolean.
3. Classify at least:
   - bearer authorization values;
   - private-key material;
   - common API/token prefixes using synthetic fixtures;
   - credential assignment/URI material with a value.
4. Extend result validation beyond `content` to every textual
   `content`/`summary`/`error` field owned by the current tool-result shape.
5. Route local success and failure results through the same admission path
   before agent context, trace, error, or audit egress.
6. Wrap Agent Runtime driver events/output before they leave the owner:
   tool detail, reasoning, text delta, error, and final output must not expose
   classified material to a Gateway consumer.
7. Preserve existing prompt-injection removal and size bounds. When multiple
   rules apply, the stricter removal/block wins.
8. Ordinary non-secret results remain shape- and behavior-compatible.
9. Classifier failure or unclassifiable textual admission fails closed.
10. Provider-internal tool-result context is not claimed as covered; all
    provider-native tools and MCP result capabilities remain denied.

## Required Tests

- Synthetic secret in content, summary, error, tool detail, reasoning delta,
  text delta, final output, and driver error.
- Local curl/browser failure cannot bypass admission.
- Prompt injection plus secret retains neither the injected nor secret value.
- Neither rule evidence, reason, labels, thrown error, snapshots, nor fake
  Gateway consumer includes the synthetic matched value.
- Ordinary Korean/English response, non-sensitive error code, and existing
  prompt-injection/size behavior remain compatible.
- Rejected driver material never reaches the downstream event/output fake.
- The test fixture must use synthetic values and must not resemble a real
  repository credential.

## Validation

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/chat-runtime-context.test.ts \
  test/agent-runtime-driver.test.ts
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  adapters/inbound/cli/terminal-chat-client.test.ts
npm run fitness
git diff --check
```

An independent validator must inspect the complete authorized diff and prove
that no secret fixture or matched value appears in emitted evidence.

## Stop Conditions

- A public or package export change is required.
- A matched value, regex detail, or raw material appears in evidence.
- A provider result cannot be admitted before leaving Agent Runtime.
- Classifier failure falls through to allow.
- Ordinary non-secret output compatibility requires Gateway-side
  recomputation.
- The slice enables provider-native tools, MCP, shell, network, credentials,
  grants, external actions, distributed A2A, or P1-P4.


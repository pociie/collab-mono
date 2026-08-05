# D1M Mode-Model Authority Amendment Decision

## Decision

`YES-PENDING-INDEPENDENT-REVIEW`

Amend D1 only enough to let Agent Runtime define and expose the model-selection and budget
admission material required by the already-approved private `communication` lane. This applies
the user's standing structural-consistency instruction to the owner-correct contract.

D1M does not activate a mode by itself. Source work remains stopped until an independent reviewer
returns `PASS-D1M-MODE-MODEL-AUTHORITY` over the exact decision bytes.

## Why The Amendment Is Required

D1 commit `3405b4e` intentionally forbids Agent Runtime policy/export changes and allows
unavailable activation to return to legacy execution. Preflight proved that these two rules are
unsafe once purpose/profile commitment has occurred:

- Gateway cannot truthfully translate `small` into a concrete model;
- legacy fallback can reintroduce request-selected high reasoning, specialist, tool, or workflow
  behavior;
- stored budgets do not bound the actual generation edge.

D1M supersedes only those two points. Every other D1 exclusion remains in force.

## Authorized Owner Contract

Agent Runtime may add:

```text
domain/execution-mode/runtime-mode-model-preparation.ts
application/ports/inbound/prepare-runtime-mode-model-execution.ts
application/prepare-runtime-mode-model-execution.ts
composition/runtime-mode.ts
inbound.ts
```

The contract is exposed through the existing Agent Runtime inbound and composition subpaths. It
is not a Socket/CLI, React, request DTO, or event contract.

### Exact Input

- `schemaVersion: 1`;
- one strictly validated owner-derived execution profile;
- a credential-free provider roster containing only plain
  `{ providerId, providerKind, modelIds, connectionAvailable }` records;
- `inputUtf8Bytes`, calculated over all Gateway-owned system, history, and current-user strings.

Prompt content, request provider/model/reasoning preferences, credentials, paths, tools, and
authority material cannot choose the catalog entry.

### Exact Output

The use case returns a deep-frozen discriminated result:

- `ready`: policy version, catalog version, exact provider ID/kind and model ID, model tier,
  reasoning effort, workflow, sole capability, invocation/input limits, and zero-grant/hard-safety
  markers;
- `unavailable`: a stable value-free reason enum and the same policy/catalog versions.

No credentials, prompt text, paths, provider errors, or private authority material appear in the
result.

## Initial Catalog Decision

Catalog version: `runtime-mode-model-catalog-v1`.

The first `small` entries are restricted to model IDs already present in the repository's default
provider configuration:

| Priority | Provider kind | Exact model ID              |
| -------- | ------------- | --------------------------- |
| 10       | `anthropic`   | `claude-haiku-4-5-20251001` |
| 20       | `openai`      | `codex-mini-latest`         |
| 30       | `openai`      | `o4-mini`                   |

Selection is deterministic by catalog priority, then provider ID, then model ID. It considers
only an exact provider-kind/model-ID match whose roster entry says the existing private
connection preparation is available. Unknown IDs fail closed. Regex, substring, aliases, request
preferences, team default model, and implicit provider order are forbidden selection inputs.

Every entry, tier, priority, accounting rule, or selection-rule change requires a catalog version
bump and a new owner review. Removing or downgrading an entry follows the same rule.

## Communication Budget Semantics

For the `communication` profile:

- `contextTokenBudget: 8_000` becomes a conservative maximum of 8,000 UTF-8 input bytes across
  system/history/current-user strings;
- `costBudget: 1` means one charged attempted model invocation;
- retry, worker, and loop counts remain zero;
- parallelism is one;
- attachments, structured generation, context reviewer, runtime driver, tools, MCP, shell,
  browser, workspace, artifact/session writes, and fallback generation are forbidden.

The owner output carries these limits. A private Gateway wrapper must check the exact transcript
before credentials reach the model adapter, consume the one-shot invocation allowance immediately
before `conduct`, and reject any second attempt. Cancellation does not refund an attempted call.

## Failure Semantics Amendment

The following remain pre-commit legacy fallback cases:

- flag omitted, disabled, or invalid;
- non-communication or confidence below the accepted threshold;
- malformed or unavailable purpose/profile derivation before communication commitment.

After exact communication/profile commitment, catalog unavailability, connection failure, budget
rejection, invalid runtime material, generation failure, or cancellation is fail-closed on the
communication lane. It must produce the established failure/cancellation terminal outcome and
must not invoke legacy execution.

## Still Forbidden

- changes to Conversation source or ownership;
- public Socket/CLI mode fields or event/read-model changes;
- React workflow observation UI;
- positive workspace authority, `development_open`, or gate policy changes;
- `single_task`, `loop`, or `deep_loop` activation;
- credentials or adapter execution in Agent Runtime domain/application;
- name heuristics or hidden Gateway catalog rules;
- specialist/sub-agent/worker/flow creation in the effective communication lane;
- package-root, workspace-root, boundary-map, or governance allowlist changes.

## Required Review And Validation

D1M review must confirm exact owner placement, catalog contents, deterministic selection,
value-free output, budget accounting, later-mode extensibility, no public contract impact, and the
narrow supersession of D1. Implementation later requires Agent Runtime focused/full tests,
Gateway owner-consumption tests, package/root checks, the full communication acceptance matrix,
live built-process smoke, and independent `PASS-COMMUNICATION-ACTIVATION`.

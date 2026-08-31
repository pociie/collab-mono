---
name: tool-surface-doctor
description: Use when an external CLI, API, MCP server, agent runtime, or orchestration adapter must be qualified, diagnosed, or compared without runtime mutation; especially for startup/readiness ambiguity, missing acknowledgement/output/completion, archive-versus-release gaps, version drift, and reusable provider-adapter documentation.
---

# Tool Surface Doctor

Evaluate one external-tool adapter revision through the provider-neutral
qualification contract. Use bounded inspection only to collect sanitized local
availability evidence. Do not use this skill to grant or perform an effect.

## Preconditions

1. Resolve six-mode structure and preserve missing or conflicting facts.
2. Resolve ownership, phase, capability, effect, instruction admission,
   acceptance, source-control and settlement separately.
3. Select the exact adapter manifest, revision, target class and required
   lifecycle stages.
4. Read the current provider official documentation and installed
   version-matched owner guide. Stop rather than guessing exact syntax.
5. Keep raw prompts, transcripts, reasoning, secrets, local paths and runtime
   handles in the policy-bounded private envelope.

## Operation

Build once when the package output is absent or stale:

```sh
npm --prefix apps/tools/tool-surface-doctor run build
```

Discover the closed report-only surface:

```sh
node apps/tools/tool-surface-doctor/dist/adapters/inbound/cli.js capabilities --json
```

Evaluate a sanitized `tool-adapter-qualification/v1` record:

```sh
node apps/tools/tool-surface-doctor/dist/adapters/inbound/cli.js evaluate \
  --input <portable-qualification.json> \
  --json
```

Collect a bounded read-only Orca/Codex observation when relevant:

```sh
node apps/tools/tool-surface-doctor/dist/adapters/inbound/cli.js inspect \
  --profile orca-codex \
  --json
```

Inspection is not qualification. It reports version, availability, advertised
capability names and MCP inventory counts but cannot prove provider session,
protocol initialization, agent readiness, instruction acknowledgement, output,
completion, archive, or release.

## Decision Rules

- Require all declared required stages to be `verified` before accepting
  `qualified` or `qualified_with_limitations`.
- Preserve a terminal unsuccessful observation as `closed_unsuccessful`; use
  `incomplete` for non-terminal or insufficient observation.
- Keep input acceptance, Task acknowledgement, output, completion, Dispatch
  closure, evidence archive and resource release independent.
- Record the stop initiator and root-cause certainty separately. Confirm
  provider failure only from provider-owned evidence.
- Use a common failure category plus a provider-specific detail code.
- Select report-only, typed no-op, alternate adapter or fail-closed explicitly.
- Requalify on adapter, version, guide, target, capability, policy or failure
  fingerprint drift.

## Stop Rules

Stop on private content in a portable record, stale/unknown owner guidance,
unresolved external outcome, missing required evidence, schema drift, or an
operation that would mutate the provider/runtime. Runtime probe, configuration
change, worker dispatch, terminal input, release and source mutation require a
separately admitted workflow.

## References

Read [Qualification Protocol](references/qualification-protocol.md), the
project [Tool Adapter Qualification](../../../../../docs/reference/operations/tool-adapter-qualification.md)
procedure, [Tool Capability Resolution Governance](../../../../agent-loop/execution-preparation/tool-capability-resolution/governance.md),
and [Tool Adapter Contract](../../../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md).

## Output

Return adapter and target refs, exact observation fingerprint, every lifecycle
stage result, normalized failure/detail codes, stop provenance, root-cause
certainty, archive and release outcomes, limitations, fallback, and
`authorityEffect: none`.

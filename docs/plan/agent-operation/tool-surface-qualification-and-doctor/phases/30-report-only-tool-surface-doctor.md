# Phase 30: Report-Only Tool Surface Doctor

## Objective

Implement a reusable private engineering CLI under `apps/tools/**` for
qualification evaluation and bounded, sanitized local tool inspection.

## Module Shape

- `domain/`: lifecycle stages, outcomes, failure vocabulary, and pure
  qualification policy;
- `application/`: evaluate and inspect use cases plus ports;
- `adapters/inbound/`: CLI and JSON-file input;
- `adapters/outbound/`: allowlisted process runner, Orca/Codex probes, and
  sanitized observation mapping;
- `composition/`: dependency wiring only.

## Commands

- `capabilities --json`: declares the CLI contract and explicit exclusions;
- `evaluate --input <record> --json`: validates and classifies a portable
  qualification record;
- `inspect --profile orca-codex --json`: runs only bounded read-only version,
  doctor, status, and MCP inventory commands and emits a sanitized observation.

Inspection does not claim live worker readiness, task acknowledgement, output,
completion, archive, or release. Those remain `unknown` or `not_applicable`
until supplied by a separately admitted qualification record.

## Acceptance Checks

- Domain and application layers import no process, filesystem, Orca, Codex, or
  MCP implementation.
- The command runner is injected and allowlisted.
- Tests use fake adapters; no test requires a live provider.
- CLI output contains no absolute paths, runtime handles, secrets, prompt
  bodies, transcript bodies, or private reasoning.
- The Phase 3 fixture yields the same decision as the contract checker.

## Exclusions

No session creation, terminal input, Task/Dispatch mutation, worker stop or
release, MCP configuration, Git mutation, network write, or provider effect.

## Successor

Phase 40 begins only after package-scoped typecheck, test, and build succeed.

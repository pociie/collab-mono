# Orca Orchestration Execution Adoption Solution Report

## Current Status

The selected solution is an additive, validated repository candidate. It
composes existing logical-DAG, admission, provenance and convergence contracts
through a provider-specific Orca pilot manifest and a source-managed execution
skill. Runtime activation and independent acceptance remain separate. The
first bounded capability smoke closed unsuccessfully and is preserved as
failed/unknown stage evidence rather than normalized to success.

The follow-up repository candidate adds a provider-neutral qualification
contract, sanitized failed-pilot fixture, private report-only
`tool-surface-doctor` CLI and reusable skill. It diagnoses the boundary without
retrying runtime execution or promoting the Orca adapter.

## Selected Design

1. keep logical workflow, Orca runtime, model-agent and worktree graphs distinct;
2. map admitted assignments to one Run, Tasks, dependencies and Dispatches;
3. obtain exact commands from installed version-matched guides at point of use;
4. supervise events and acknowledgements instead of inferring completion from
   terminal output;
5. keep mutable provider state local and publish only sanitized probe evidence;
6. qualify first-use capability through a bounded smoke before relying on it in
   later `instruction-execution-admission/v2` packets.
7. evaluate every lifecycle stage through one reusable qualification contract;
8. keep provider inspection read-only and sanitized behind an internal
   hexagonal tool, with provider mutations outside that tool.

No new coordinator profile or generic DAG schema is added because current
profiles and contracts already own those concerns.

## Traceability

| Problem        | Candidate control                                              | Validation                                    | Current result                                                                                             |
| -------------- | -------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| P-ORCA-DAG-001 | materialization mapping and granular pilot manifest            | manifest checker and focused review           | mitigated for repository consumers                                                                         |
| P-ORCA-DAG-002 | explicit gates, owner-guide refresh and non-authority boundary | skill/prompt checks                           | mitigated for repository consumers                                                                         |
| P-ORCA-DAG-003 | four-graph separation and non-inference rules                  | reference and fitness checks                  | mitigated for repository consumers                                                                         |
| P-ORCA-DAG-004 | stage-specific probe, qualification checker and settlement     | failed fixture, doctor and convergence checks | contained diagnostically: closure/release verified; acknowledgement/output/completion/archive unsuccessful |
| P-ORCA-DAG-005 | separately gated bootstrap phase                               | complete required-stage qualification         | pending after closed-unsuccessful pilot                                                                    |

## Compatibility And Migration

The existing report-only adapter remains valid and unchanged. The new manifest
is a separate `pilot` candidate. Existing loops and agent profiles do not
activate it automatically. Consumers opt in only after fresh context,
admission and owner decisions; promotion to `active` requires a later lifecycle
decision.

## Validation Ledger

Required candidate checks:

- tool-adapter manifest checker;
- skill package validator;
- prompt-engineering contract checker and digest verification;
- changed-document formatting/link checks;
- loop-architecture and repository governance fitness;
- final privacy, diff and worktree-settlement review.

Observed results on 2026-08-20:

- pilot adapter manifest: zero issues;
- prompt-engineering contract and integrity: zero issues;
- skill package validation: valid, using an isolated `uv` PyYAML environment
  because the default Python lacked `yaml`;
- target-file Prettier check: passed using the integration checkout's installed
  dependency against this worktree's configuration;
- reference-knowledge fitness: passed with 31 indexed pages;
- repository `npm run fitness`: passed after setting `NODE_PATH` and `PATH` to
  the integration checkout's dependency installation; the first attempt failed
  only because this isolated worktree had no local `node_modules`;
- bounded capability smoke: incomplete. Placement, Dispatch closure and
  resource release were verified; Task acknowledgement remained unknown and
  output/`worker_done` failed. See [dated pilot](pilot-2026-08-20.md).
- tool-adapter qualification checker: failed-pilot fixture valid with 4
  verified, 6 unknown and 3 failed stages; status `closed_unsuccessful`, root
  cause unproven and provider failure not confirmed;
- private tool-surface doctor: package typecheck, 19 tests with coverage and
  build passed;
  the CLI evaluator matched the Python checker and its read-only inspection
  emitted no runtime handles or local paths;
- generic tool-surface-doctor skill: generated through the skill template and
  validated independently from the provider-specific skill.
- root typecheck and repository fitness: passed after generating the ignored,
  reproducible reporting Prisma client omitted by the local ignore-scripts
  dependency install; Turbo reported no package-level fitness tasks.

A skipped or failed check remains visible and is never normalized to success.

## Normal, Rejection And Unknown Paths

- Normal: exact graph and gates -> guide refresh -> Run/Task inventory -> ready
  placement -> acknowledgement -> output -> `worker_done` -> Dispatch closure
  -> validation -> release/retention -> convergence.
- Rejection: any missing authority, admission, target, capability, write
  isolation or dependency invariant stops before the related effect.
- Unknown: uncertain provider outcome triggers reread and stop; resources are
  released or explicitly retained before waiting or exit.

## Rollback And Stop Conditions

Remove or retire the pilot binding on capability drift, critical false
acceptance, unbounded retry, privacy leakage, missing lifecycle readback or
unowned release. A repeated unchanged fingerprint routes to replan. Rollback
does not erase the problem report or historical sanitized evidence.

## Residual Risks And Promotion Boundary

- one smoke is not representative runtime parity;
- provider version and capability behavior can change independently;
- report-only checkers cannot authenticate provider truth or grant authority;
- the first Codex worker remained at an MCP startup view, but the coordinator
  stopped after three bounded waits; current guide semantics make those waits
  checkpoints, so provider failure and causal root remain unproven;
- release succeeded without a preserved output archive, proving that release
  and evidence retention require separate stages;
- PR publication, review acceptance, merge and runtime activation require
  separate current owner decisions.

The candidate remains uncommitted in the existing feature branch and draft PR
worktree. No publication or delivery mutation was performed by this slice.

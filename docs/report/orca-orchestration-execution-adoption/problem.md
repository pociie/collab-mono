# Orca Orchestration Execution Adoption Problem Report

## Metadata

- Status: `implementation-selected`
- Observation date: `2026-08-20`
- Scope: repository contracts, Orca public CLI/owner guides, Codex agent
  guidance and local worktree/branch behavior
- Owner: `owner:work-orchestration-coordinator`
- Plan: [Orca orchestration execution adoption](../../plan/agent-operation/orca-orchestration-execution-adoption/00-roadmap.md)
- Evidence boundary: dated observations and sanitized claims; raw provider
  output, runtime handles, transcripts and authority material are excluded

## Expected State

An admitted finite workflow DAG can be materialized and supervised on Orca
without conflating provider lifecycle, model-agent topology, Git state,
project authority, validation, acceptance or settlement.

## Problems

### P-ORCA-DAG-001 — Logical work and provider resources lack an exact mapping

- Trigger: a plan says “use agents” or “run in parallel” without defining
  assignment nodes, dependencies, output contracts, fan-in and resource policy.
- Evidence: existing contracts define these facts separately, while the
  report-only Orca adapter advertises observation but no placement/release
  mutation.
- Impact: ad hoc Tasks, missing dependencies and unverifiable completion.
- Cause hypothesis: orchestration is treated as a generic capability instead
  of a composition-layer materialization.
- Verification: exact logical-to-Run/Task/Dispatch mapping and manifest checks.
- Disposition: `implementation-selected`.

### P-ORCA-DAG-002 — Tool availability and guide syntax are mistaken for authority

- Trigger: an installed CLI, visible command or successful call is treated as
  permission, phase admission or accepted work.
- Evidence: Orca `1.4.185` exposes orchestration capabilities, but project
  ownership/effect gates remain outside the provider.
- Impact: wrong-target mutations and false state advancement.
- Cause hypothesis: provider semantics and project policy are collapsed.
- Verification: adapter/skill contain `canWidenAssignment: false`, explicit
  gates and non-authority reporting.
- Disposition: `implementation-selected`.

### P-ORCA-DAG-003 — Four independent graphs are conflated

- Trigger: Orca worktree lineage, a Codex subagent tree or Git branch ancestry
  is used as the workflow dependency graph.
- Evidence: each surface has different identities, transitions and lifecycle
  guarantees; official OpenAI guidance positions model-directed subagents for
  independent bounded work, not deterministic shared-state graphs.
- Impact: lost dependencies, wrong Git base/PR target and unowned resources.
- Cause hypothesis: “agent graph” is used without naming its graph type.
- Verification: four-graph table and cross-graph non-inference checks.
- Disposition: `implementation-selected`.

### P-ORCA-DAG-004 — Completion, validation and settlement collapse

- Trigger: `worker_done`, terminal exit or a written file is reported as phase
  completion, acceptance, integration and release.
- Evidence: current admission and runtime-convergence contracts model transport,
  Task acknowledgement, output, completion, Dispatch closure and disposition
  separately.
- Impact: false success and leaked workers/terminals.
- Cause hypothesis: one terminal event is overloaded with project semantics.
- Verification: stage-specific capability probe and per-resource settlement.
- Disposition: `implementation-selected`.

### P-ORCA-DAG-005 — The first capability probe has a bootstrap gap

- Trigger: orchestration v2 admission requires a verified exact adapter probe,
  but a first probe has not yet run.
- Evidence: the admission contract requires six verified stages for
  orchestration.
- Impact: circular claims that the pilot was already production-admitted.
- Cause hypothesis: capability qualification and production execution are not
  distinguished.
- Verification: separately gated capability smoke, followed by later admission.
- Disposition: `bounded-pilot-incomplete`; the first attempt verified
  placement, closure and release but did not observe Task acknowledgement,
  output or `worker_done`.

## Facts, Interpretations And Decisions

- Fact: the installed Orca observation advertises
  `orchestration.contract.v1`.
- Fact: the existing report-only adapter lacks worker placement, instruction
  submission, completion send, disposition mutation and release capabilities.
- Interpretation: the repository has enough common contracts; the missing
  layer is a narrow Orca pilot binding and operating skill, not another common
  DAG schema.
- Decision: add an additive pilot manifest and source-managed skill, then run a
  bounded bootstrap probe without claiming runtime activation.

## Unknowns And Blocking Conditions

- Runtime behavior can drift independently of the installed guide and must be
  reread at point of use.
- A first successful smoke cannot establish representative runtime parity.
- Missing exact target, worker acknowledgement, output, Dispatch closure or
  resource disposition blocks a successful probe claim.

## Scope And Non-Scope

In scope: plans, project reference, problem/solution ledger, pilot adapter,
execution skill, prompt contract, deterministic validation and bounded local
probe. Non-scope: product runtime implementation, implicit team routing,
provider permissions, commit/push/PR mutation, merge, adapter activation and
independent acceptance.

## Acceptance Criteria

P-ORCA-DAG-001 through 004 are mitigated for repository consumers when exact
mappings, gates and validators pass. P-ORCA-DAG-005 remains pending until a
complete fresh probe exists. No problem is `resolved` for runtime merely from
tracked documentation.

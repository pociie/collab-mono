# Agent Review Architecture Roadmap

- Plan ID: `agent-review-architecture`
- Plan status: `active`
- Owner: `loop-architecture-and-agent-review-owners`
- Parent architecture ref: `artifacts/loop-architecture/core/workflow-loop-agent-responsibility-governance.md`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Selected base: `a0e017ada9b394e244872f3674f4a65e10e5bcc2`
- Canonical state namespace: `.collab/memory/agent-review-architecture/`
- Authority effect: `none`
- Runtime-calibration hold: `owner-directed; Phase 20 remains planned and must not execute without a new explicit release after Phase 10 acceptance`

## Objective

Provide one reusable, provider-neutral way to select, bind, execute, observe,
invalidate, and settle agent-backed review without confusing review output with
candidate acceptance, integration, governance approval, or control activation.

This roadmap is ordering context. Each phase document is its execution
contract. Mutable attempts, reviewers, findings, retries, decisions, runtime
handles, and settlement state remain under the canonical state namespace.

## Phase Sequence

| Order | Phase                                       | Contract                                                                                                      | Plan status |
| ----: | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------- |
|    10 | review architecture contract and loop       | [10-review-architecture-contract-and-loop.md](phases/10-review-architecture-contract-and-loop.md)             | selected    |
|    20 | runtime calibration and control disposition | [20-runtime-calibration-and-control-disposition.md](phases/20-runtime-calibration-and-control-disposition.md) | planned     |

Only digest-bound transition records may advance Phase 10 or select Phase 20.
Source creation, checker success, or an agent recommendation does not advance
this roadmap. The owner direction recorded on `2026-08-17` permits Phase 10 to
reach `accepted`, but defers its completion. A later explicit release must
complete Phase 10 and make the exact Phase 20 revision `ready` in the same
governing transition; until then Phase 20 remains `planned` and unselected.

## Architecture Decisions

- Reuse the common `pipeline`, `fan_out_fan_in`, `expert_pool`, and
  `generator_validator` patterns rather than inventing review-only topology
  names.
- Use `fan_out_fan_in` for a voting panel. Use `expert_pool` only for an
  evidenced decision that selects one specialist from capability candidates;
  it is optional for multi-lens and panel review rather than their topology.
- Record `supervisor` and `hierarchical_delegation` as execution wrappers, not
  review verdict patterns.
- Resolve the six-mode execution mode first, then select a distinct review mode
  from risk, rubric clarity, lens independence, correction value, assurance
  requirements, and observable cost.
- Keep deterministic checks, reviewer findings, acceptance, integration,
  residual-risk approval, activation, and settlement as separate outputs.
- Keep reviewers read-only. A finding returns to the candidate owner for a new
  immutable revision; the reviewer never silently repairs the subject it
  judges.
- Treat model diversity, reviewer count, agreement, and completion as evidence
  characteristics, not independence or correctness proofs.
- Use existing reviewer-competence and assurance contracts only when the
  selected risk and authority boundary requires them.
- Keep the new contract and loop report-only through Phase 20.

## Plan-wide Invariants

- One exact candidate digest, policy digest, evidence-bundle digest, rubric-set
  digest, and review-plan digest bind every activated reviewer.
- Every model-backed reviewer references a prompt-engineering contract without
  storing prompt bodies, transcripts, or private reasoning.
- Review assignments are distinct from reusable profiles and carry exact
  runtime identity, authority intersection, output, expiry, and settlement.
- Fan-in retains missing inputs, dissent, limitations, and rejected findings;
  aggregation never converts agreement into acceptance authority.
- Multiple reviewers bind unique reviewer owners and output artifact refs,
  per-reviewer correlation evidence and one shared correlation matrix. Reviewer
  identities remain distinct from candidate, acceptance, and integration
  owners. A repeated output contract type is allowed for separately identified
  panel vote artifacts.
- Worker-backed review binds an exact capability probe, queue/concurrency
  capacity, fan-in timeout, bounded context requests, partial-completion policy
  and cost envelope before activation.
- A review architecture record cannot self-assert validated status; independent
  validation and phase transition remain separate receipts.
- Evaluator-optimizer correction is bounded to two revisions for one changing
  fingerprint; a repeated fingerprint stops and routes to replan or HITL.
- Runtime observation uses the operational-observability and workflow-pattern
  contracts at exact digests, canonical accepted-outcome joins, the common
  pattern metric bundle, and no high-cardinality identity dimensions.
- A dynamic reviewer is permitted only for a validated registered-profile
  coverage gap and expires with its task-specific bundle.

## Compatibility

- Preserve existing loop ids, project profile ids, output contracts, authority
  mappings, reviewer-competence records, and assurance transition semantics.
- Existing loops may adopt the new package by reference; they need not rewrite
  their current review bindings during report-only adoption.
- An absent agent-review architecture record is a migration observation, not a
  runtime denial, until a separately accepted control transition says
  otherwise.

## Roadmap Completion Contract

- the architecture selection contract and reusable loop pass focused and
  repository-wide checks;
- representative single-reviewer, multi-lens, evaluator-optimizer, and
  assurance cases produce exact, settled runtime evidence;
- calibration covers false positives, false negatives, disagreement,
  correlation, reviewer drift, cost, and operator intervention;
- rollback and grandfathering are demonstrated;
- an authorized owner records a retain, revise, reject, or bounded promotion
  decision;
- all phase and worktree resources settle and no phase remains selected.

## Global Stop Conditions

- a reviewer would mutate the candidate or accept its own work;
- a profile, prompt, model, tool, agreement count, or lifecycle event would be
  treated as authority;
- the candidate, rubric, policy, evidence bundle, reviewer assignment, or
  governing contract changes without invalidation and re-review;
- review topology cannot retain dissent or attribute accepted outcomes;
- privacy-sensitive material would enter tracked source or metrics;
- shared-worktree ownership, retry, lifecycle, or settlement state is unknown.

## Publication Boundary

Phase 10 may publish the research page, report-only architecture contract,
reusable loop package, skill, examples, and deterministic checks. Phase 20 may
publish sanitized runtime calibration and propose a control disposition. Only
an independently accepted governance transition may strengthen enforcement.

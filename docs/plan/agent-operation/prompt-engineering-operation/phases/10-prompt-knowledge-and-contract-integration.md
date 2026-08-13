# Phase 1: Prompt Knowledge And Contract Integration

## Purpose And Active Slice

Create one bounded, reusable prompt-quality slice for Loop Architecture:
source-traceable knowledge, a sanitized Orca/Codex operating audit, a
provider-neutral prompt contract with deterministic checks, and discovery
links used by generated loops and dynamic agents.

- Active slice: `prompt-knowledge-and-contract-integration/v1`.
- Owner: prompt-contract publication owner.
- Execution surface: isolated task worktree based on accepted
  `origin/integration`.
- Work purpose: engineering governance and reusable quality assurance.
- AI execution-mode candidate: `single_task`; no delegation or new agent
  runtime is selected.
- Evidence tier: primary external sources, repository owner contracts,
  sanitized runtime observations, deterministic fixtures, and validation
  receipts.
- Authority effect: none.

## Source Documents And Skills

- [Roadmap](../00-roadmap.md)
- [Knowledge Governance](../../../../../artifacts/loop-architecture/core/knowledge-governance.md)
- [Dynamic Agent Composition Contract](../../../../../artifacts/loop-architecture/package/dynamic-agent-composition-contract/README.md)
- [Agent workflow](../../../../operations/agent-workflow.md)
- `loop-plan-generation` and `loop-operation` repository skills
- current official prompting, reasoning, and evaluation guidance plus original
  method papers listed in the resulting knowledge page

## Current Pressure And Baseline

The current repository has strong authority, lifecycle, knowledge, and
composition contracts, but no single reusable contract connects prompt-method
selection to failure class, context budget, tool boundary, evaluation,
privacy, and stopping evidence. Sanitized local observations also show long
session amplification, repeated waiting, stale lifecycle projections, and a
wrong-base example. These observations motivate controls but do not prove one
prompt caused any individual failure.

Preflight baseline:

- exact task root and accepted Git head verified before edits;
- clean isolated worktree, one writer, expanded path claims, and explicit
  integration predecessors;
- installed Orca capability and GitHub delivery capability smoke-tested;
- raw logs, prompts, transcripts, credentials, handles, and absolute local
  paths excluded from tracked artifacts.

## Owned Paths

- `AGENTS.md` routing rule;
- `artifacts/knowledge/{README.md,index.md}` and one AI knowledge page;
- prompt-engineering contract package;
- dynamic-agent composition and loop skill routing;
- loop artifact registry;
- this plan and `docs/report/prompt-engineering-operation/**`.

No application source, root workspace map, package name, provider runtime, or
external product implementation is owned by this slice.

## Non-Scope And Forbidden Expansion

This phase does not select a model, expose or request chain-of-thought, retain
raw conversations, dispatch workers, intercept runtime prompts, change product
behavior, create a hard gate, merge a PR, or settle external runtime state.
Those outcomes require a separately selected owner plan and evidence.

## Required Work

1. Distinguish facts, primary-study results, local observations, inferences,
   and repository decisions.
2. Describe direct/zero-shot, examples, decomposition, tool-grounded action,
   retrieval, self-consistency, feedback revision, search, structured output,
   and programmatic optimization with activation conditions and limitations.
3. Define composition conflicts and mitigations, including correlated samples,
   faulty decomposition, self-critique without external feedback, tool loops,
   evaluator bias, long-context loss, injection, overfitting, and cost growth.
4. Publish `prompt-engineering-contract/v1` as references and bounded controls,
   never raw prompt text or hidden reasoning.
5. Check instruction-layer order, method prerequisites, evaluation coverage,
   privacy defaults, effect uncertainty, and retry/stop budgets.
6. Make material generated-loop and dynamic-agent instruction work discover
   and validate the contract before runtime materialization.
7. Record what is enforced locally and what remains report-only or dependent
   on external runtime adoption.

## Context Budget And Evidence Strategy

- Stable context capsule: repository routing, knowledge governance, prompt
  knowledge IDs, contract revision, active objective, and validation refs.
- Task capsule: selected failure class, method IDs, exact consumer ref,
  protected claims, output/evidence contract, and stopping policy.
- Excluded by default: full repository tour, historical plans, raw logs, raw
  prompt bodies, transcripts, hidden reasoning, and unrelated tool schemas.
- Advisory budget: one contract revision cycle after focused failures; no
  worker fan-out; at most two equivalent failure fingerprints before replan.
- Canonical evidence ledger: the solution report. Generated command output is
  validation evidence, not a second status authority.

## Tool Readiness And Capability Boundaries

Read-only inspection, local file editing, tests, Git commit/push, and draft PR
creation are in scope. The Git base and PR target are resolved independently.
No external merge, review acceptance, branch protection change, runtime prompt
interception, or agent dispatch is authorized.

## Validation Ladder And Retry Policy

Run failed-only corrections at the narrowest invalidated level, then expand:

```sh
python3 artifacts/loop-architecture/package/prompt-engineering-contract/scripts/test_check_prompt_engineering_contract.py
python3 artifacts/loop-architecture/package/prompt-engineering-contract/scripts/check_prompt_engineering_contract.py artifacts/loop-architecture/package/prompt-engineering-contract/examples/prompt-engineering-contract.example.json
node governance/documentation/artifact-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run format:check
npm run fitness
```

If a focused correction changes schema meaning, rerun all contract fixtures and
knowledge/loop checks. If only Markdown formatting changes, rerun formatting,
links, and affected knowledge checks. Record unavailable commands honestly.

## Stop And Rollback Conditions

Stop and replan when implementation would:

- persist raw prompts, transcripts, hidden reasoning, secrets, or mutable
  runtime handles;
- grant or infer tool, write, approval, acceptance, integration, or model
  authority;
- require a provider-specific runtime or product change;
- overwrite conflicting accepted knowledge instead of preserving the conflict;
- repeat an unchanged validation failure twice;
- lose the exact accepted Git base or encounter unresolved overlapping writes.

Rollback removes contract routing and marks the candidate non-current; it does
not erase the audit or failed validation history.

## Plan Generation And Execution Readiness

- Plan status: `draft_pending_readiness` until the guarded review is accepted.
- Document role: `execution_plan`.
- Generation evidence refs: roadmap, repository owner documents, sanitized
  local audit aggregates, and primary prompting research.
- Document-validation refs: readiness analyzer and link/format checks.
- Review path: full guarded review because the slice crosses knowledge,
  dynamic-agent, loop-operation, and external delivery boundaries.
- Readiness artifact: to be recorded under the runtime-private
  `.collab/memory/prompt-engineering-operation/` boundary.
- Activation: only this active slice, after `ready` or
  `ready_with_warnings` is recorded.

## Branch Operation Contract

- Base branch: `origin/integration`.
- Work branch: `judangs/prompt-engineering-governance`.
- Source-control mode: `new_worktree_from_remote_base`.
- Branch scope: this bounded phase only.
- Push remote: `origin`.
- PR target: `integration`.
- Update policy: reread remote and predecessor state; merge the accepted remote
  base into a published branch when necessary, without inferring from Orca
  lineage.
- Commit policy: one reviewable semantic commit unless validation repair needs
  a separate commit.
- Delivery: draft PR with plans, changed contracts, validation, compatibility,
  predecessor conflicts, and residual risk.

## Completion Criteria

- reusable knowledge has source, applicability, conflict, limitation,
  invalidation, and non-authority sections;
- the contract schema, vocabulary, example, checker, and adversarial tests are
  mutually consistent;
- dynamic-agent and loop routes point to the contract without making it a
  prompt or authority source;
- the problem/solution ledger maps every issue to controls and remaining
  limits;
- focused and repository fitness checks pass at the candidate commit;
- worktree settlement and Git delivery checks pass;
- the branch is committed, pushed, and represented by a draft PR targeting
  `integration`.

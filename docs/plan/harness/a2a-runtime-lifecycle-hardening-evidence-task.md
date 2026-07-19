# A2A Runtime Lifecycle Hardening Evidence Task

## Purpose

Open the P4 lifecycle hardening evidence task for `a2a_runtime_behavior` without executing A2A runtime behavior.

P4 is not a normal feature slice. It requires lifecycle hardening because runtime A2A can add cost, concurrency, role ambiguity, tool-boundary risk, aggregation ambiguity, and rollback complexity. This task records the evidence and proposal fields required before an `agent-runtime` hardening proposal can open.

## Evidence Task Packet

| Field | Value |
|---|---|
| `selectedCandidate` | `a2a_runtime_behavior` |
| `taskState` | `completed` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` only after required evidence is filled; otherwise `ask_user_for_decision` or `reject_or_defer`. |
| `ownerModule` | `agent-runtime` for future lifecycle policy/execution; `harness-plan-workflow` for this evidence task. |
| `changedArtifact` | Lifecycle hardening proposal and evidence packet. No runtime A2A TypeScript artifact changes in this task. |
| `typescriptHandoffTarget` | `agent-runtime` |
| `moduleExecutionFlowBinding` | Suspected future flow: `collaboration policy selection -> lifecycle controlled runtime execution -> gateway projection`. |
| `acceptanceScenario` | Repeated local-execution failure scenario where bounded A2A role collaboration improves quality or safety without bypassing ownership, budget, aggregation, stop condition, rollback, or tool policy. |
| `runtimeImpact` | `lifecycle_hardening` only after evidence is accepted. This task itself changes no runtime behavior. |
| `publicSurfaceImpact` | `none`; any public lifecycle status field requires a separate public contract gate. |
| `patchEvidencePlan` | Capture CLI runtime policy/interruption evidence, run the P4 hardening intake runner, validate the generated draft, then fill hardening proposal fields only if repeated local-execution failure and lifecycle controls are available. |
| `typescriptTestScope` | No product test for this task. Future tests are justified only after the hardening proposal selects a concrete `agent-runtime` lifecycle/policy artifact. |
| `validationCommands` | CLI evidence capture command, P4 hardening intake runner, promotion intake validator, `validate-runners`, packet checker, and link checks. |
| `nextPacket` | If the evidence satisfies all hardening fields, open an `agent-runtime` lifecycle hardening proposal. If policy evidence is present but controls are incomplete, ask targeted questions. If evidence is absent or zero-count, reject or defer A2A runtime behavior. |

## Hardening Evidence Minimum

A2A runtime behavior may not open until all fields below are filled.

| Field | Required Evidence |
|---|---|
| Repeated local-execution failure | At least one concrete phase/prompt-run scenario where local phase execution repeatedly fails, stalls, or produces lower-quality output. |
| Plan-loop repeat-stop evidence | Required when the scenario is composed `docs/plan/harness` plan-loop operation: preserve `repeatStopRecommendation`, `currentLoopResult`, an unchanged decision-state fingerprint, `stopAfterUnchangedDecisionState=3`, or equivalent three-unchanged-iterations evidence. |
| Role contracts | Source role, target role/group, purpose, evidence refs, expected response contract, and timeout behavior. |
| Lifecycle owner/root | Start, stop, resume, interruption, cancellation, persistence decision, and rollback ownership. |
| Budget controls | Worker cap, cost bound, revision cap, token/time budget, and stop condition. |
| Aggregation rule | Synthesis contract, disagreement policy, rejection/escalation rule, and revision cap. |
| Tool boundary | Proof that A2A cannot widen tool, MCP, skill, hook, or runtime policy grants. |
| Observation plan | Quality, cost, latency, disagreement, rollback, and governance observations after execution. |
| Regression handoff | Scenario command or fixture proving A2A does not bypass ownership, stop conditions, budget, validation, or tool grants. |

If any field is missing, do not open runtime A2A code.

## Evidence Capture Commands

First capture CLI evidence that includes runtime policy interruption or collaboration policy snapshot material:

```sh
mkdir -p tmp/harness/a2a
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- \
  --content "<scenario prompt>" \
  --workspace "<workspace path>" \
  --scenario "<scenario-id>" \
  --patch-run-id "<run-id>" \
  --plan "docs/plan/harness/a2a-runtime-lifecycle-hardening-evidence-task.md" \
  --evidence-json tmp/harness/a2a/cli-evidence.json \
  --json
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js \
  --cli-evidence tmp/harness/a2a/cli-evidence.json \
  --output tmp/harness/a2a/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/a2a/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

Also keep the runner/source and document gates green:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-runtime-lifecycle-hardening-evidence-task.md
```

## Decision Rules

| Observation | Decision |
|---|---|
| `runtimePolicyInterruptionSummary` is missing or zero-count. | Reject or defer A2A runtime behavior. |
| Policy/interruption evidence exists, but repeated local-execution failure is not proven. | Ask a targeted question; do not open hardening proposal yet. |
| Repeated local-execution failure or insufficiency is proven, but lifecycle controls are incomplete. | Ask targeted hardening-control questions; do not open runtime code. |
| Lifecycle controls are named without repeated local-execution failure or insufficiency. | Reject or defer the hardening proposal; repeated lifecycle review alone is not A2A evidence. |
| Plan-loop composition is selected but repeat-stop or unchanged decision-state evidence is missing. | Reject the hardening proposal; broad discovery repetition must be proven by operational loop-state evidence, not inferred from document count. |
| All hardening evidence fields are filled. | Open an `agent-runtime` lifecycle hardening proposal, not direct A2A execution code. |
| Public lifecycle status must be exposed to clients. | Stop and open public contract gate before payload changes. |

## P4 Local Hardening Control Triage

Local source and evidence inspection on 2026-07-09 checked whether the current P4 material can open an `agent-runtime` lifecycle hardening proposal.

| Hardening Control | Local Observation | Decision |
|---|---|---|
| Repeated local-execution failure | The local environment probe produced `runtime_policy_interruption_not_observed` and `reject_or_defer`; no repeated prompt-run/phase scenario proves local execution is insufficient. | Cannot open hardening proposal. Needs repeated local-execution failure or insufficiency evidence, not only repeated lifecycle review. |
| Role contracts | `projectAgentRuntimeCollaborationPolicySnapshot` can represent A2A contracts and reject incomplete contracts as report-only evidence. No accepted source/target role set, expected response contract, timeout, or evidence refs are selected for runtime execution. | Keep report-only. Needs accepted role contracts before lifecycle work. |
| Lifecycle owner/root | No LoopRun/PhaseRun or equivalent A2A runtime root is accepted for start, stop, resume, cancellation, persistence, or rollback. Existing tests confirm report-only policy projection and fallback, not lifecycle execution. | Cannot open runtime behavior. Needs explicit lifecycle root and rollback owner. |
| Budget controls | Existing runtime collaboration code has spawn-budget concepts, and policy snapshots can mention risk controls, but no A2A worker cap, cost bound, revision cap, token/time budget, or stop condition is accepted for execution. | Keep as missing hardening evidence. |
| Aggregation rule | References require synthesis/disagreement rules, but no accepted aggregation contract or rejection/escalation policy is attached to a repeated failure scenario. | Cannot open hardening proposal. Needs synthesis and disagreement rule. |
| Tool boundary | Current policy references state A2A must not widen tool/MCP/skill/hook grants, but no proof ties a selected A2A scenario to preserved runtime tool grants. | Cannot open hardening proposal. Needs tool-boundary proof and regression. |
| Observation plan | Quality, cost, latency, disagreement, rollback, and governance observations are described as required, but no accepted observation plan exists for a selected scenario. | Keep evidence-gated. |
| Regression handoff | No command or fixture proves A2A improves quality while preserving ownership, stop conditions, budget, validation, rollback, and tool grants. | No product or hardening tests are justified yet. |
| Keep `local_phase_execution` | The current evidence supports this path: local execution is the default, incomplete A2A falls back to local mode, and zero-count policy evidence validates `reject_or_defer`. | This is the only locally proven state. |

Current conclusion: P4 has report-only collaboration policy and hardening-intake visibility, but no accepted lifecycle hardening proposal. The next valid P4 move is a targeted hardening evidence question only after a repeated local-execution failure scenario is identified. If that scenario and all controls are not selected, keep `local_phase_execution` and keep runtime A2A execution closed.

## Local Environment Probe

A local unavailable-team-service probe can verify that the P4 hardening intake runner and validator preserve a non-promotion decision, but it is not lifecycle hardening evidence.

| Field | Observed Result |
|---|---|
| `scenarioId` | `p4_a2a_environment_probe` |
| CLI evidence status | `captured_by_chat_gateway_cli` |
| Prompt-run result | `chat_reply_error` with environment-level `fetch failed` evidence. |
| Runtime policy observation | `runtimePolicyInterruptionSummary` present with zero interruption and collaboration policy counts. |
| Missing reason | `runtime_policy_interruption_not_observed` |
| Intake decision | `reject_or_defer` for `a2a_runtime_behavior`. |
| TypeScript handoff target | `not_applicable_support_only` |
| Intake validation | `harness_promotion_evidence_intake.py validate` accepted the generated draft. |

This result confirms the P4 capture -> intake -> validate path rejects lifecycle hardening when runtime policy interruption or A2A collaboration policy evidence is absent. After [A2A Lifecycle Hardening Decision Classifier Slice](./a2a-lifecycle-hardening-decision-classifier-slice.md), absent evidence should carry `decisionClassification = policy_evidence_absent`; observed policy evidence should carry `decisionClassification = lifecycle_hardening_decision_required`. Neither classification proves repeated local-execution failure or opens an `agent-runtime` lifecycle hardening proposal.

## Proposal Shape

When the evidence minimum is satisfied, the next packet should be a lifecycle hardening proposal with this shape:

| Section | Required Content |
|---|---|
| Owner and scope | `agent-runtime` owner, non-owner rules for `conversation` and `chat-gateway`, and explicit public-surface impact. |
| Lifecycle model | Start, stop, resume, cancellation, rollback, persistence decision, and compatibility path. |
| Role contracts | Source/target roles, expected response contract, timeout, retry/revision cap, and rejected reason semantics. |
| Budget and stop controls | Worker cap, cost/time/token budgets, stop condition, and escalation rule. |
| Aggregation | Synthesis contract, disagreement handling, validation, and no-hidden-memory rule. |
| Tool boundary | Tool/MCP/skill/hook grant boundary and proof that A2A cannot widen runtime permissions. |
| Validation | Focused `agent-runtime` tests, patch scenario regression, CLI evidence intake validation, packet checker, and link checks. |
| Rollback | How to disable A2A and return to `local_phase_execution` without breaking existing traces or policies. |

## Information Needed If Local Evidence Is Insufficient

Ask only these targeted questions after the intake draft is inspected:

| Question | Why It Is Needed |
|---|---|
| Which repeated local-execution failure should A2A solve? | Prevents adding distributed behavior because it is merely plausible. |
| Which lifecycle root owns A2A start/stop/resume/rollback? | Prevents hidden runtime roots. |
| What budget, worker cap, and stop condition bound the work? | Controls cost, latency, and runaway delegation. |
| What aggregation rule accepts or rejects multiple outputs? | Prevents ambiguous multi-agent synthesis. |
| How does A2A preserve tool grants and runtime policy boundaries? | Prevents privilege expansion. |
| Which regression proves the hardening is safer than local execution? | Justifies future tests and behavior changes. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not select runtime A2A execution or concrete runtime agents. |
| `chat-gateway` | Must not execute A2A, widen public socket payloads, or turn CLI policy evidence into prompt request metadata. |
| `agent-runtime` | Must not execute A2A until a later lifecycle hardening proposal and regression gates are accepted. |
| patch/support tooling | Must not treat policy/interruption evidence presence as runtime behavior permission. |

## Current Status

This lifecycle hardening evidence task is completed as the current P4 continuity record. It produced the plan-loop composition lifecycle hardening proposal, report-only boundary policy, proposal-only scheduler policy, report-only preflight policy, bounded local worker execution driver, and the safe defer for stronger runtime behavior.

Product runtime code is closed again after the bounded local driver slice. Reopen P4 only with a new filled intake that selects exact model/tool/MCP/hook invocation policy beyond disabled, public-surface contract decision, route ownership decision, raw-detail exposure decision, grant approval or denial behavior, rollback behavior, aggregation behavior, worker budget, and focused validation.

Local environment probe on 2026-07-09 produced CLI evidence and a validator-accepted P4 intake draft, but it classified the result as `reject_or_defer` because runtime policy interruption and collaboration policy evidence were not observed. With the decision classifier applied, zero-count drafts should carry `decisionClassification = policy_evidence_absent`. The next P4 attempt still needs repeated local-execution failure plus the full hardening evidence minimum before any lifecycle proposal can open.

Continuation recheck on 2026-07-10 added two value-free local fixtures for the P4 runner/validator boundary:

| Fixture | Generated Intake | Validation Meaning |
|---|---|---|
| `tmp/harness/a2a-policy-absent/cli-evidence.json` | `tmp/harness/a2a-policy-absent/promotion-intake.json` with `decisionClassification = policy_evidence_absent` | Policy/interruption evidence absence is accepted only as `reject_or_defer`; no product test or lifecycle proposal opens. |
| `tmp/harness/a2a-policy-present/cli-evidence.json` | `tmp/harness/a2a-policy-present/promotion-intake.json` with `decisionClassification = lifecycle_hardening_decision_required` and `lifecycleControlBoundary = runtimePermission=not_selected` | Policy/interruption evidence presence is accepted only as a hardening-decision intake; repeated local-execution failure, lifecycle root, budget, aggregation, stop condition, rollback, tool boundary, and regression evidence are still required before any `agent-runtime` hardening proposal. |

Continuation recheck on 2026-07-11 captured a live Codex prompt-run evidence record for `scenarioId = p4_a2a_live_codex_policy_evidence` under `tmp/harness/a2a/20260711-145000-p4-a2a-live-codex-policy-evidence/out`.

| Evidence | Observed Result |
|---|---|
| CLI evidence | `cli-evidence.json` completed with `chat_reply`, `provider = codex`, `model = gpt-5.5`, and no defects. |
| Runtime policy observation | `runtimePolicyInterruptionSummary` was present but every interruption, projection, agent-runtime interruption, collaboration policy, requested/selected mode, A2A eligibility, rejected reason, and evidence/resume count was zero. |
| Generated intake | `promotion-intake.json` from `a2a-runtime-policy-hardening-intake.js`. |
| Decision classification | `policy_evidence_absent`. |
| Lifecycle control boundary | `not_selected` with `fallback=local_phase_execution`; no runtime A2A lifecycle permission is selected. |
| Validation | `harness_promotion_evidence_intake.py validate tmp/harness/a2a/20260711-145000-p4-a2a-live-codex-policy-evidence/out/promotion-intake.json --plan-dir docs/plan/harness --format json` returned `ok: true`. |
| Operational meaning | This live evidence confirms the current local prompt-run path still rejects or defers A2A runtime behavior. It does not open an `agent-runtime` lifecycle hardening proposal. |

Continuation on 2026-07-11 selected a concrete plan-loop composition hardening candidate based on the repeated-loop failure observed while operating the harness plans: multiple completed P2/P3/P4 evidence packets were repeatedly reconciled as if they were still open work, and unchanged decision state kept returning to broad discovery instead of a bounded target/scenario. The filled intake at `tmp/harness/a2a-loop-composition-hardening/promotion-intake.json` validates with `promotionDecision = open_lifecycle_hardening_proposal`, and [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md) records the bounded proposal lane.

| Evidence | Operational Meaning |
|---|---|
| Repeated local-execution failure | Composed harness packets under `local_phase_execution` can stall in broad discovery/document reconciliation after three unchanged iterations instead of assigning separate reviewer responsibilities and aggregating one decision. |
| Repeat-stop evidence | The filled intake preserves the unchanged decision-state / `stopAfterUnchangedDecisionState=3` operating proof required by the validator before a plan-loop hardening proposal can open. |
| Proposed A2A role boundary | Bounded reviewer collaboration may be designed only inside `agent-runtime` lifecycle hardening; `chat-gateway` remains evidence capture/projection and `conversation` remains route meaning. |
| Required controls | Worker cap, token/time budget, revision cap, aggregation/disagreement rule, stop condition, rollback to `local_phase_execution`, and tool/MCP/skill/hook grant boundary. |
| Validation | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json` returned `ok: true`. |
| Runtime permission | No runtime A2A execution is approved. The next packet may select the concrete `agent-runtime` lifecycle artifact and schema for the bounded reviewer collaboration implementation slice. |

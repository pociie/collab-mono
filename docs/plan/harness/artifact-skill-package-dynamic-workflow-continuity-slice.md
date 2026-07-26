# Artifact Skill Package Dynamic Workflow Continuity Slice

## Purpose

Implement the first bounded P2 TypeScript slice for observed `skill_packages` material.

Goal:

```text
Preserve approved artifact capability refs from chat-gateway agent candidates into agent-runtime dynamic workflow planning material.
```

This slice does not promote skill packages into tool grants, hook loading, driver behavior, public payloads, or hard gates. It only prevents already-approved artifact refs from being lost before dynamic workflow planning and capability-card materialization.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_skill_package_dynamic_workflow_continuity` |
| `ownerModule` | `agent-runtime` owns the candidate/capability contract; `chat-gateway` owns the projection handoff. |
| `acceptedBaseline` | [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md), [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md) |
| `capabilityGap` | `skill_packages` can be observed in runtime manifest diagnostics, but dynamic workflow candidates and capability cards previously carried only legacy `skills`, `mcps`, and `assistantHooks`, losing richer `skillRefs`, `mcpRefs`, and `assistantHookRefs` before planning. |
| `contractChange` | Add optional artifact capability refs to `DynamicWorkflowMaterializationAgentCandidate` and `DynamicWorkflowAgentCapabilityCard`; preserve those refs when `chat-gateway` maps `CollabAgentEntry` values into `RuntimeExecutionPreparationInput.agentCandidates`. |
| `nonOwnerRules` | `chat-gateway` must only pass approved agent material through; it must not select tools, load hooks, apply artifact policies, or change public payloads. `agent-runtime` must treat refs as planning/capability evidence only in this slice. |
| `compatibilityPath` | All new fields are optional and omitted from projected candidates when absent, preserving existing exact candidate shapes for legacy team settings. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | The material-present P2 intake already observed `skillPackageRefCount = 1`; broader behavior still needs a separate scenario and policy boundary. |
| `validationCommands` | Focused `agent-runtime` and `chat-gateway` tests plus typecheck for `agent-runtime`, `chat-gateway`, and `conversation`; packet checker and link checks. |
| `regressionHandoff` | If future evidence says refs should affect grants, hook loading, or driver diagnostics, open a separate P2 policy slice with its own scenario and focused tests. Grant behavior must target the existing selected-agent capability/grant path, not this candidate continuity projection. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` changes a TypeScript planning/capability contract and `chat-gateway` changes the projection handoff. |
| `projection_only` | selected; artifact refs are preserved for planning evidence and capability cards, not executed. |
| `needs_patch_evidence` | rejected for this continuity slice because local P2 material-present evidence already selected the consumer-chain gap; required for any behavior beyond continuity. |
| `public_contract_change` | rejected; no socket payload or public contract shape changes. |
| `runtime_lifecycle_hardening` | rejected; no persisted lifecycle root, A2A execution, rollback, or stop condition is introduced. |
| `support_only` | rejected; this is a TypeScript module-owned feature slice. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-materialization.ts` | Adds optional `skillRefs`, `mcpRefs`, and `assistantHookRefs` to dynamic workflow agent candidates and capability cards, with defensive cloning. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.ts` | Projects approved agent artifact refs into `RuntimeExecutionPreparationInput.agentCandidates` while omitting absent fields. |
| `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-materialization.test.ts` | Covers preservation of artifact capability refs and defensive clone behavior in candidates/cards. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.test.ts` | Covers `chat-gateway` handoff of artifact refs into dynamic workflow candidates. |

## Acceptance Scenario

Acceptance scenario:

```text
Given a personal artifact-backed agent whose approved manifest includes a skill package ref,
when chat-gateway prepares runtime execution candidates for dynamic workflow planning,
then agent-runtime planning material and capability cards retain the skill package ref as advisory capability evidence,
and no tool grant, hook loading, driver behavior, public payload, or lifecycle behavior changes.
```

The concrete continuity target is dynamic workflow/capability planning. The slice answers only the question:

```text
Can planning see that richer artifact refs existed on the approved candidate?
```

It does not answer:

```text
Should that ref grant a tool, load a hook, override a policy, or change driver execution?
```

## Conflict Rule

Artifact refs in this slice are additive planning evidence.

| Conflict | Rule |
|---|---|
| Artifact refs vs team settings | Team settings and runtime policy still decide executable behavior; refs only describe candidate capability material. |
| Artifact refs vs route expectations | `conversation` remains owner of route meaning; refs must not recalculate route topology or route workflow expectations. |
| Artifact refs vs runtime tool policy | Tool policy and `ToolCapabilityProvisioning` remain the gate for grants, approvals, and denied capabilities. |
| Artifact refs vs public payload | No public payload field is added. Public exposure requires `public_contract_gate`. |

### Selected-Agent Grant Boundary

This slice preserves refs on dynamic workflow `agentCandidates`. It does not create a new runtime grant path.

Local continuation inspection on 2026-07-10 confirmed that selected `agent.skillRefs` can already flow through runtime capability load planning into `skillLoads`, and `DefaultRuntimeGrantSourceAssembler` can include those loads as `skill` grant sources. That existing selected-agent behavior is separate from this slice. Future P2 work must declare which path it changes:

| Path | May Change Only When |
|---|---|
| Candidate planning/capability material | A scenario proves a planning decision must change beyond ref continuity. |
| Selected-agent runtime capability/grant policy | A scenario names the grant, approval, denial, or conflict rule that should change and opens an `agent-runtime` policy slice. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not infer route meaning or coordination settlement from artifact refs. |
| `chat-gateway` | Must not apply artifact policies, grant tools, load hooks, or expose refs as public socket payload fields. |
| `agent-runtime` | Must not treat preserved refs as executable grants in this slice. |
| `harness-phase-contract / harness-engineering` | Must not treat material-present evidence as behavior approval. |
| `resources/artifacts` | Must not become direct runtime commands without an owner policy slice. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Agent-runtime planning/capability contract preserves artifact refs. | `npm --prefix core-domain/agent-runtime test -- dynamic-workflow-materialization.test.ts` | passed, revalidated 2026-07-10 |
| Chat-gateway projection handoff preserves artifact refs when present and omits them when absent. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- runtime-execution-preparation-request.test.ts` | passed, revalidated 2026-07-10 |
| Artifact manifest material-present intake keeps behavior target gated. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- artifact-manifest-promotion-intake.test.ts` | passed, revalidated 2026-07-10 |
| Agent-runtime TypeScript surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, revalidated 2026-07-10 |
| Chat-gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, revalidated 2026-07-10 |
| Conversation remains unaffected by the continuity slice. | `npm --prefix core-domain/conversation run typecheck` | passed, revalidated 2026-07-10 |
| Harness packet shape remains synchronized after adding this packet. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| Harness planning links remain valid. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-skill-package-dynamic-workflow-continuity-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns dynamic workflow candidate/capability contracts; `chat-gateway` owns the projection handoff. | satisfied |
| Contract impact is explicit. | Optional artifact refs are added to planning/capability material only. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules preserve route meaning, gateway mediation, runtime policy gates, and public payload boundaries. | satisfied |
| Compatibility path exists. | Optional fields are omitted when absent, so existing candidate projections remain stable. | satisfied |
| Validation matches scope. | Focused tests cover only the new continuity behavior. | satisfied |
| Patch regression need is decided. | Future behavior beyond continuity requires a separate policy/driver/hook/grant scenario. | satisfied |
| Current state is synchronized. | Current-state, README, and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A behavior, tool grant, hook loading, or hard gate is introduced. | satisfied |

## Next Action

Keep P2 broader behavior evidence-gated.

The next artifact promotion slice may only open if it selects a target beyond continuity, such as runtime preparation policy, tool grant policy, hook loading boundary, or driver-facing diagnostics, and records owner, scenario, conflict rule, impact, and focused validation.

# Loop Registry Binding Reference

## Purpose

이 문서는 계획 문서 front matter를 최소화하면서, Loop, Agent, Skill 구성을 파일 시스템 안에서 구조적으로 매칭하고 재사용하는 방법을 정리한다.

핵심 목표:

- 계획 문서 front matter는 Loop 매칭을 위한 얇은 포인터만 가진다.
- Loop에서 사용하는 기본 Agent set은 고정 등록한다.
- Agent가 사용하는 기본 Skill set도 고정 등록한다.
- 다른 Agent 또는 Skill 탐색은 Loop 시작, Phase 경계, 경계 불확실성, capability 부족 상황에서만 허용한다.
- Skill과 Agent 설정은 `artifacts/agents/`의 agent loop package와 `artifacts/loop-architecture/`의 공통 loop package 구조에 맞춰 관리한다.
- `resources/plan/<context>/` 문서는 같은 구조의 agent 구성을 다시 정의하지 않고, 해당 agent package를 실행할 slice, evidence, gate, handoff로 연결한다.
- `.collab.artifact`는 개인이 활성화한 agent/profile overlay와 local installation state를 저장하되, canonical agent/skill membership은 `artifacts/agents/`에서 해석한다.
- `conversation`, `chat-gateway`, `agent-runtime`은 registry 정보를 직접 실행하지 않고 각 모듈 책임에 맞는 read model 또는 projection으로 표현한다.

## Source References

- [Loop Package Standard](../../artifacts/loop-architecture/package/loop-package-standard.md)
- [Loop Context Contract](../../../artifacts/agent-loop/spec/loop-context-contract.md)
- [Loop Composition Guide](../../../artifacts/loop-architecture/core/loop-composition-guide.md)
- [Loop Skill Extraction](../../../artifacts/loop-architecture/skill/skill-extraction/references/loop-skill-extraction.md)
- [Phase Agent Capability Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-agent-capability-vocabulary.json)
- [Phase Communication Policy Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json)
- [Plan Document Loop Profile Reference](./plan-document-loop-profile-reference.md)
- [Phase A2A Communication Policy Reference](./phase-a2a-communication-policy-reference.md)

## Design Position

Plan front matter should not classify implementation details.

Do not put these fields in plan front matter:

- `kind`;
- `area`;
- `agentRoles`;
- `skills`;
- `primaryPattern`;
- `nestedPattern`;
- `communicationMethods`;
- `phaseInference`;
- `dynamicDiscovery`.

Instead, plan front matter should point to a Loop registry entry or allow discovery.

```yaml
---
loop:
  schema: loop-plan/v1
  ref: artifacts/agents/refactor/refactor-loop-governance-structure.md
  status: report_only
  profile: summary
---
```

For an unregistered plan:

```yaml
---
loop:
  schema: loop-plan/v1
  discover: true
  status: report_only
  profile: summary
---
```

The plan body remains the source evidence for Phase inference.
The registry provides reusable matching and composition material.

## Filesystem Ownership

Use this ownership split.

| Concern                                 | Location                                        | Meaning                                                                                                        |
| --------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Common loop mechanics                   | `artifacts/loop-architecture/`                  | Package standard, lifecycle, hooks, scripts, common skills.                                                    |
| Context-specific agent loop package     | `artifacts/agents/<agent-context>/`             | Reusable Loop package for an agent context, fixed agent composition, local skills, guardrails.                 |
| Canonical reusable skills               | `artifacts/**/skill/<skill-id>/`                | `SKILL.md`, `references/`, `scripts/`, `agents/openai.yaml`.                                                   |
| Project harness vocabulary and examples | `harness-phase-contract / harness-engineering/` | Report-only vocabulary, examples, and diagnostic scripts.                                                      |
| Active or historical plans              | `resources/plan/`                               | Work-context plans, evidence, gates, and handoff packets that bind artifact agent packages to a current slice. |
| Personal artifact overlay               | `.collab.artifact/agents/personal/`             | User-scoped active profile, installed agent refs, and local runtime artifact state.                            |
| Module projections                      | `conversation`, `chat-gateway`, `agent-runtime` | Read models, projections, and runtime-owned interpretation.                                                    |

Do not make `resources/plan` the source of truth for agent or skill membership.
Do not duplicate canonical `SKILL.md` content in the Loop registry.
Do not treat `.collab.artifact` as a replacement for canonical artifact packages; it is an overlay that selects, installs, or personalizes package-backed agents.

## Artifact Loop Package Shape

Context-specific Loop packages should follow the `artifacts/agents` package style when the loop is operated by an agent context such as `refactor`.

Recommended shape:

```text
artifacts/agents/<agent-context>/
  <loop>-governance-structure.md
  skill/
    <local-skill>/
      SKILL.md
      references/
      scripts/
      agents/openai.yaml
```

When a skill already exists in `artifacts/loop-architecture/skill/`, reference it instead of copying it.

If a future package needs multiple named agent roles inside one context, add role files under the package only after the package entry document names their distinct responsibilities. Do not infer role files from active plan sections alone.

## Agent Artifact Package Binding

Agent artifact packages are structural peers of the loop architecture package.
They are not passive references and they are not runtime settings by themselves.

Use this binding model:

```text
artifacts/loop-architecture/
  -> common loop mechanics, lifecycle, hooks, package checks

artifacts/agents/<agent-context>/
  -> reusable agent loop governance, local skills, local guardrails

resources/plan/<context>/
  -> current work packet, evidence, gate, selected slice, validation handoff

.collab.artifact/agents/personal/
  -> active personal profile and locally selected/installed agent overlays

conversation/chat-gateway/agent-runtime
  -> module-owned projections and runtime interpretation
```

Plans under `resources/plan/refactor/` and `docs/plan/harness/` may operate the same agent package structure, but they must not create a second, incompatible agent membership model. When a plan needs a refactor agent, it should resolve `artifacts/agents/refactor/` first, then record any missing capability as a package improvement candidate or a bounded dynamic discovery finding.

`.collab.artifact` may select a personal agent profile such as `front`, `back`, `test`, `plan`, or `design`. A harness loop may use that selection as local preference evidence only after resolving the canonical package or recording that no matching package exists. Personal overlay data can affect runtime only through explicit module-owned policy projection.

## Loop Registry Shape

`loop.yaml` defines reusable Loop binding material.

```yaml
schema: harness-loop/v1
id: refactor-module-loop
status: report_only

planMatching:
  pathHints:
    - resources/plan/refactor/
  titleHints:
    - Refactor Plan
  sourceSectionHints:
    - 단계별 실행 계획
    - 작업 중단 조건
    - 검증

frameworkRefs:
  - artifacts/loop-architecture
  - artifacts/agents/refactor
  - harness-phase-contract / harness-engineering

fixedAgents:
  - coordinator
  - implementer
  - reviewer
  - evaluator
  - synthesizer
  - specialist

phaseInference:
  defaultCommunicationMode: local_phase_execution
  a2a: conditional
  profileDetail: inferred

dynamicDiscovery:
  allowedAt:
    - loop_start
    - phase_boundary
    - boundary_uncertain
    - missing_capability
  agentDiscovery: allowed
  skillDiscovery: allowed
  constraints:
    - no_hidden_memory_dependency
    - no_a2a_without_contract
    - report_only_until_lifecycle_hardening
```

`planMatching` is discovery evidence only.
It should not replace reading the plan body.

`frameworkRefs` points to reusable framework material.
Modules may project these refs, but only `agent-runtime` interprets runtime-owned Phase execution meaning.

`fixedAgents` is the Loop's stable agent set.
It should be small enough to avoid agent inflation and broad enough to cover the Loop's repeated work.

`phaseInference` is a policy hint.
It is not a precomputed Phase profile.

`dynamicDiscovery` is an escape hatch.
It is allowed only at declared Loop or Phase boundaries.

## Agent Registry Shape

Agent files describe fixed reusable role profiles for the Loop package.

```yaml
schema: harness-agent/v1
id: reviewer
status: report_only

roleRef: reviewer

purpose:
  - Review output against architecture, boundary, validation, and governance criteria.

fixedSkills:
  - loop-operation
  - behavior-preserving-test-design
  - hexagonal-project-structure

capabilities:
  required:
    - boundary_review
    - validation_review
    - public_contract_review
  forbidden:
    - concrete_runtime_driver_selection
    - socket_payload_mutation
    - provider_specific_execution

communication:
  allowedMethods:
    - direct_handoff
    - evaluator_feedback
    - final_synthesis
```

`roleRef` must use a role from `phase-agent-capability-vocabulary.json`.

`fixedSkills` should reference local package skills or registered artifact skills.

Agent files must not contain provider-specific implementation classes, socket payloads, or runtime driver names.

## Skill Binding Shape

Skill binding should reference canonical artifact skill packages.

```yaml
schema: harness-skill-binding/v1
id: loop-operation
status: report_only

source:
  type: artifact_skill
  ref: artifacts/loop-architecture/skill/loop-operation/SKILL.md

useWhen:
  - continuing_loop_work
  - auditing_loop_state
  - updating_loop_documents

providedCapabilities:
  - loop_status_audit
  - next_slice_selection
  - validation_reporting

mustNot:
  - change_public_contract_without_proposal
  - promote_current_status_to_permanent_rule
```

When a skill is local to a context package, the canonical source remains its package `SKILL.md`.
Do not add extra fields to `SKILL.md` front matter to support Loop matching.

## Framework Refs Module Responsibility

`frameworkRefs` must be representable across the current modules without moving ownership.

| Module          | Responsibility                                                       | Allowed representation                                                                                                                | Must not do                                                                          |
| --------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `conversation`  | Interpret the user's request and route evidence to a Loop candidate. | Route expectation or coordination read model containing `loopRef`, `frameworkRefs`, and matching confidence.                          | Construct runtime packages, select concrete runtime agents, or evaluate tool grants. |
| `chat-gateway`  | Mediate prompt-run state and client-visible diagnostics.             | Internal prompt-run projection containing `loopRef`, `frameworkRefs`, profile status, and interruption summary.                       | Change public socket payloads or recalculate route meaning.                          |
| `agent-runtime` | Interpret runtime-owned Loop/Phase binding evidence.                 | Runtime read model containing fixed agent refs, skill refs, phase inference policy, communication mode, and dynamic discovery policy. | Publish socket payloads or classify user intent.                                     |

`frameworkRefs` are references to reusable framework material.
They are not executable runtime commands.

## Phase Inference Ownership

`phaseInference` must be split by module responsibility.

| Field                      | Owner                                           | Meaning                                                                                           |
| -------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `defaultCommunicationMode` | `agent-runtime`                                 | Default communication mode used when inferred Phase evidence does not justify A2A.                |
| `a2a`                      | `agent-runtime` with `chat-gateway` projection  | Runtime-owned A2A eligibility policy; gateway may only project waiting or diagnostic status.      |
| `profileDetail`            | `agent-runtime` read model, plan profile report | Whether detailed Phase profile is inferred from plan evidence rather than stored in front matter. |

`conversation` may expose that Phase inference is required.
It must not choose Phase architecture patterns or concrete runtime collaboration policy.

## Dynamic Discovery Ownership

Dynamic discovery is allowed only at explicit Loop and Phase boundaries.

| Field            | Owner                                                    | Meaning                                                                  |
| ---------------- | -------------------------------------------------------- | ------------------------------------------------------------------------ |
| `allowedAt`      | `agent-runtime`, with route evidence from `conversation` | Declares where extra agent or skill discovery may be attempted.          |
| `agentDiscovery` | `agent-runtime`                                          | Allows searching registered agent profiles beyond the Loop's fixed set.  |
| `skillDiscovery` | `agent-runtime`                                          | Allows searching registered artifact skills beyond an agent's fixed set. |
| `constraints`    | Framework and project harness, projected by all modules  | Guardrails that discovery cannot weaken.                                 |

Allowed discovery boundaries:

- `loop_start`: before a Loop profile is operated;
- `phase_boundary`: between inferred Phases;
- `boundary_uncertain`: when ownership or public contract meaning is unclear;
- `missing_capability`: when fixed agents and fixed skills cannot satisfy a Phase output contract.

Dynamic discovery must produce a report-only finding before changing fixed Loop membership.
If repeated evidence proves the fixed set is insufficient, update the artifact Loop package through the lifecycle process.

## Resolution Flow

```text
Plan markdown front matter
  -> loop.ref or discover
  -> common loop architecture package
  -> agent artifact package under artifacts/agents
  -> fixed agent composition
  -> agent fixed skills
  -> optional .collab.artifact personal overlay
  -> frameworkRefs
  -> phaseInference policy
  -> dynamicDiscovery policy
  -> inferred Phase profiles
  -> module projection or report-only findings
```

The resolver should not mutate the plan or the artifact package.
It should produce a Loop binding context that AI or module projections can use as evidence.

Recommended report shape:

```ts
interface ResolvedLoopBindingContext {
  readonly planRef: string;
  readonly loopRef?: string;
  readonly discoveredLoopRefs: readonly string[];
  readonly frameworkRefs: readonly string[];
  readonly agentArtifactPackageRefs: readonly string[];
  readonly fixedAgentRefs: readonly string[];
  readonly fixedSkillRefsByAgent: Readonly<Record<string, readonly string[]>>;
  readonly personalOverlayRefs: readonly string[];
  readonly phaseInference: {
    readonly defaultCommunicationMode: 'local_phase_execution' | 'a2a_policy_controlled';
    readonly a2a: 'disabled' | 'conditional';
    readonly profileDetail: 'inferred';
  };
  readonly dynamicDiscovery: {
    readonly allowedAt: readonly string[];
    readonly agentDiscovery: 'allowed' | 'forbidden';
    readonly skillDiscovery: 'allowed' | 'forbidden';
    readonly constraints: readonly string[];
  };
  readonly status: 'report_only';
  readonly findings: readonly string[];
}
```

## Findings

Use these findings when resolving Loop registry bindings.

| Finding                                 | Meaning                                                                                                                |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `missing_loop_ref`                      | Plan front matter does not point to a Loop and discovery is not enabled.                                               |
| `unknown_loop_ref`                      | Plan front matter points to a missing Loop registry entry.                                                             |
| `missing_fixed_agents`                  | Loop registry has no fixed agent set.                                                                                  |
| `missing_agent_artifact_package`        | A plan asks for an agent context but no matching `artifacts/agents/<context>/` package exists.                         |
| `unknown_agent_ref`                     | Loop fixed agent is not present in the package or registered artifact set.                                             |
| `missing_fixed_skills`                  | Agent registry has no fixed skill set.                                                                                 |
| `unknown_skill_ref`                     | Agent fixed skill cannot be resolved to a canonical artifact skill package.                                            |
| `personal_overlay_without_package`      | `.collab.artifact` selects or installs an agent that has no canonical artifact package or explicit compatibility note. |
| `framework_ref_not_projectable`         | A framework ref cannot be represented as module read-model or projection evidence.                                     |
| `phase_inference_owned_by_wrong_module` | Conversation or gateway is trying to own runtime Phase inference.                                                      |
| `dynamic_discovery_unbounded`           | Dynamic discovery has no allowed boundary or constraints.                                                              |
| `plan_frontmatter_too_specific`         | Plan front matter contains implementation classification that belongs in registry or inference output.                 |

## Front Matter Validation

Front matter validation should check only:

- `loop.schema`;
- `loop.ref` or `loop.discover`;
- `loop.status`;
- `loop.profile`.

It should reject or warn on:

- `kind`;
- `area`;
- `agentRoles`;
- `skills`;
- `phaseInference`;
- `dynamicDiscovery`;
- concrete agent implementation names;
- concrete provider, socket, SDK, or runtime driver details.

Front matter may reference an artifact package path, but it must not inline that package's fixed skills, hook rules, or runtime policy. Those fields belong in the artifact package, personal overlay, or a module-owned runtime policy projection.

## Implementation Order

Use this order when adding this structure to the repository.

1. Document the registry shape in `loop-base-framework`.
2. Normalize registered package paths to `artifacts/agents/<context>/` and `artifacts/loop-architecture/`.
3. Add report-only schemas under `artifacts/loop-architecture/package/harness-phase-contract/schemas`.
4. Add a resolver script that reads plan front matter, artifact agent packages, common loop architecture refs, and optional `.collab.artifact` overlays.
5. Add one pilot artifact agent package binding before migrating all plans.
6. Project resolver output into module read models without behavior changes.
7. Add module-local projection tests for the changed projection only.
8. Only after repeated evidence, harden selected checks through lifecycle acceptance.

Do not start by changing socket payloads, prompt-run lifecycle, or persisted runtime roots.

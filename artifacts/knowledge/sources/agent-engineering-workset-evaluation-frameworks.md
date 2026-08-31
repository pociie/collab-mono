# Agent Engineering Workset Evaluation Frameworks

## Knowledge Identity

- Knowledge ID: `knowledge:source:agent-engineering-workset-evaluation-frameworks`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `engineering-agent worksets, sandbox trials, simulated users, reasoning-effort experiments, multi-dimensional verification`
- Owners: `engineering-workset-simulation and engineering-evaluation knowledge owners`
- Tags: `Harbor, Reward-Kit, Inspect-AI, OpenEvals, GPT-5.6-Luna, workset, evaluation, simulated-user, domain-context, work-pattern`
- Last reviewed: `2026-08-29`
- Review cadence: `30 days or on framework, model, task-format, verifier, pricing, or local-adapter change`
- Content revision: `agent-engineering-workset-evaluation-frameworks/v6`
- Reuse role: `framework qualification and evaluation-boundary evidence`

## Summary

Use Harbor as the primary provider adapter for the Engineering Workset
Simulation Loop's task, sandbox, dataset and trial operation;
use Harbor Reward Kit as the default multi-dimensional verification layer;
use Inspect AI selectively for reasoning-effort sweeps, independent scorers,
reference agent patterns and trace analysis; and use OpenEvals selectively for
fast multi-turn user simulation. These tools provide mechanisms only. The
Engineering Workset Simulation Loop owns provider qualification, execution,
observation, privacy, and cleanup. Local Loop Architecture remains the owner of
routing, Workflow-pattern, Agent Architecture, Agent Swarm, coordination, and
transition semantics.

No reviewed external framework automatically supplies this repository's Swarm
lifecycle, Artifact responsibility, acceptance or settlement meaning. A
provider adapter must expose native Artifact selection, composition,
candidate change and validation events for verification.

Workset domain discovery is therefore a staged semantic-assessment problem,
not another deterministic routing catalog. Task purpose, actors, outcomes,
invariants, language, evidence, and unknowns are assessed before contribution
and topology requirements. Existing reusable structures are tested before a
residual pattern hypothesis is retained. A Plugin may package the exact native
assessment and validation capabilities, but does not own domain truth or
pattern semantics.

## Scope And Applicability

Use this analysis when selecting or qualifying an external execution harness,
simulated-user library, scorer, reasoning-effort experiment, or benchmark
adapter for the prompt-driven Engineering Workset. It applies to report-only
evaluation and no-effect shadow execution after exact framework, model,
dataset, adapter, privacy, budget and environment facts are frozen.

It does not establish local installation, provider availability, account
access, benchmark license compatibility, evaluator accuracy, runtime adoption,
Swarm semantics, execution authority, effect admission, acceptance or
settlement. Those facts require their own local evidence and owners.

For the selected Workset, the framework operates on isolated `artifacts/**`
repository fixtures. Agent Runtime, Chat Gateway and other product runtime
components are not consumers, dependencies or improvement targets.

## Source Findings

### Harbor task, dataset and agent model

Harbor defines tasks around an instruction, task configuration, environment,
optional solution, and tests. It supports multi-step tasks, network and MCP
configuration, resource requirements, and separate verifier environments.
Datasets are collections of tasks and may compose selected tasks from multiple
sources. Adapters translate external benchmarks into Harbor tasks and should
test parity between the original and converted forms.

Harbor includes Codex CLI among its agent integrations and supports custom
agents. The Cookbook contains simulated-user, multi-reward, MCP, and multi-step
examples. Hosted and cloud execution can run concurrent trials, but published
limits and Hub dataset counts are mutable provider facts; a run must capture
the observed version, account limits and exact dataset refs instead of copying
one count into a durable local contract.

As observed from the official Hub on 2026-08-28, the public dataset inventory
rendered 287 datasets over ten pages. The hosted job contract allowed
`n_concurrent_trials` from 1 through 1000, `n_attempts` from 1 through 10, and
at most 50,000 resolved trials per job. These values qualify a run-specific
queue ceiling; they are not a local architecture default and must be refreshed
before every population expansion. A repository may set a lower operational
ceiling such as 12 after local resource, provider, budget, and verifier
qualification.

The current official multi-step contract uses task schema `1.4`, ordered
`[[steps]]`, one shared environment, per-step instruction/tests/setup,
scalar or named-dimension `min_reward` early stopping, optional fresh or resumed
agent context, `mean` or `final` trial reward reduction, and per-step artifact
collection. This supports a readiness-verifier step before engineering
execution and a final independent verifier. It does not make a provider reward
the owner of local route, reasoning, Architecture, Swarm, or acceptance
semantics.

Multi-step remains a sequence for one configured Agent. Fresh versus resumed
trajectory changes conversation continuity; it does not instantiate reusable
Agent profiles or a multi-member Swarm. Harbor custom or ACP Agent integration
is the provider seam where an implementation may consume the native Subject
operation request, operate its internal topology, and return typed packets and
an operation receipt. Harbor still does not own route, Meta Loop, Workflow
Pattern, Agent Architecture, Agent Swarm, coordination, or settlement meaning.

The installed Harbor 0.22.0 environment contract validates every effective
network policy and rejects a provider that cannot enforce `no-network` or
`allowlist`. Its local Docker provider exposes those capabilities only when the
exact egress-control configuration is enabled; the capability is therefore
configuration-bound rather than a constant property of “Docker.” A Workset
adapter must inspect task, Agent, verifier, and step policies and bind them to a
version- and configuration-specific capability observation before environment
construction. An old failed local Docker observation cannot be generalized to
every Docker configuration, and the adapter must never weaken the requested
policy to public networking.

### Reward Kit

Harbor Reward Kit supports independent deterministic, model, agent and
trajectory criteria plus explicit aggregation policies. It is the smallest
default evaluation layer for one Harbor trial. Protected hidden graders require
a separate verifier environment; placing files in an intuitively named hidden
directory does not create isolation by itself.

For Artifact improvement, compose Reward Kit with
`knowledge:source:reward-gated-artifact-improvement-evaluation`. Use an
`all-pass` or `required-pass` root for protected eligibility, retain named
dimension results, and expose a weighted mean only as a diagnostic after the
protected sequence succeeds. A provider reward never becomes local adoption or
promotion authority.

### Inspect AI

Inspect provides datasets, solvers, agents, tools, scorers, sandboxes and
traces. It supports simple ReAct agents, custom agents, supervisor/handoff and
agent-as-tool patterns. The official multi-agent guidance recommends comparing
against a simple baseline because additional agents do not inherently improve
outcomes.

Inspect forwards supported reasoning-effort settings. For GPT-5.6-family
models, `max` is available and reasoning effort acts as a ceiling rather than a
guaranteed amount of reasoning. An eval-wide effort setting does not implement
mode-dependent per-call or per-turn switching; that behavior needs a custom
solver or evaluation-harness adapter.

Inspect intervention requires an interactive Agent turn loop. Operator
messages are delivered at the next turn boundary and every interrupt or
operator message is logged. A custom Agent without the interactive channel is
observe-only: it can be inspected or cancelled, but cannot accept a corrective
message. Therefore a Controller must not claim real-time correction merely
because it can stream a Harbor or evaluation transcript.

### OpenEvals

OpenEvals supplies multi-turn simulation with an LLM-simulated user, fixed
responses, stop conditions and trajectory evaluators. It is useful for rapid
requirement-discovery experiments but is not an engineering sandbox or hidden
result verifier.

### GPT-5.6 Luna

Official OpenAI documentation describes `gpt-5.6-luna` as optimized for
cost-sensitive, high-volume workloads. As observed on 2026-08-27, it supports
`none`, `low`, `medium`, `high`, `xhigh`, and `max` reasoning effort, a
1,050,000-token context window, and 128,000 maximum output tokens. Current
pricing and limits are provider facts and must be reread and frozen for each
budgeted trial program.

### Domain context and orchestration pattern boundary

The DDD Crew Bounded Context Canvas separates business purpose, strategic
classification, domain roles, inbound and outbound communication, ubiquitous
language, business decisions, assumptions, metrics, and open questions. This
is useful as an assessment lens for heterogeneous Workset documents because it
preserves semantic scope and uncertainty before implementation topology is
selected. The Canvas is a collaborative modeling aid, not a local product-
domain oracle or a runtime schema.

Microsoft Agent Framework documents sequential, concurrent, handoff, group-
chat, and Magentic orchestration as distinct control and communication
mechanisms. These are reference mechanisms for comparing contribution,
dependency, handoff, aggregation, and manager requirements. A matching
mechanism name does not establish a local Agent Architecture or Swarm: local
role ownership, dynamic membership, agreement, validation, authority, and
settlement contracts still need explicit evidence.

Together these sources support a two-step boundary: understand the task's
domain obligations first, then project only the execution-relevant work shape
into existing Workflow, Architecture, Swarm, and coordination candidates. A
new reusable pattern is justified by repeated distinct responsibility or
mechanism evidence, negative cases, typed contracts, outcome joins, and native-
owner validation—not by a new domain label or a single Workset result.

## Required Local Invariants

- Materialize Harbor's native task structure in run-private storage; do not
  invent local directory names and assume Harbor semantics.
- Operate Harbor only through the provider-neutral Engineering Workset
  Simulation Loop and keep its CLI, task, job, RewardKit, retry, and cleanup
  mechanics below `adapters/harbor/**`.
- Bind provider execution to the reusable Working Memory Loop before retaining
  mutable task, trial, trajectory or resource state; publish only the checked
  provider-neutral simulation-evidence envelope.
- Store tracked task metadata as refs and digests; keep prompt bodies,
  transcripts, secrets, hidden oracles and private reasoning untracked.
- Use a separate verifier environment for any oracle that the candidate agent
  must not observe.
- Map provider-neutral readiness criteria to Harbor named `min_reward` keys and
  stop when a required key is missing; retain the provider task schema and
  reward strategy in exact trial evidence.
- Treat `economy -> low`, `balanced -> medium`, and `deep -> high` as a testable
  local hypothesis, not a provider guarantee.
- Compare an architecture-enabled agent against the simplest compatible agent
  on the same frozen task revisions.
- Require local events for route transitions, Workflow progress, role
  delegation, Swarm membership, reassignment, validation and settlement.
- Project exact reusable topology into least-context role views, require
  actor-declared communication packets, and retain target-role receipt for
  addressed handoff evidence.
- If an aggregation owner runs before a later return edge, use a finite native
  aggregation replay turn; do not turn provider retry or transcript injection
  into hidden Swarm semantics.
- Keep task outcome, Artifact availability, architecture expressibility,
  selection correctness, candidate realization and evaluator uncertainty as
  separate results.
- Do not use one model as the sole task runner, oracle author, evaluator,
  promotion decider and activator.
- Freeze exact framework versions, model id or available snapshot, dataset ref,
  environment digest, adapter digest, evaluator digest and account limits.

## Knowledge Claims

| Claim ID                                            | Kind                 | Statement                                                                                                                                                                                                                                                                       | Confidence | Source refs                                                                                |
| --------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `claim:workset:harbor-runtime`                      | source               | Harbor is suitable for revision-bound engineering tasks, sandboxes, datasets, custom agents and repeated trials.                                                                                                                                                                | high       | `source:harbor:tasks`, `source:harbor:datasets`, `source:harbor:agents`                    |
| `claim:workset:harbor-step-gating`                  | source-and-inference | Harbor multi-step named rewards, early stopping, and per-step artifacts can project local pre/post observable checkpoints while criterion meaning remains local.                                                                                                                | high       | `source:harbor:multi-step`, `source:local:workset-simulation`                              |
| `claim:workset:harbor-custom-agent-seam`            | source-and-inference | A Harbor custom or ACP Agent can consume a provider-neutral Subject operation port and internally operate selected reusable roles, while Harbor multi-step alone does not create a Swarm.                                                                                       | high       | `source:harbor:agents`, `source:harbor:custom-agents`, `source:harbor:multi-step`          |
| `claim:workset:harbor-continuation-boundary`        | source-and-inference | Multi-step resume continues one supported Agent's native session, trajectory loading restores conversation but not files, and trial handoff resumes a finished supported single-session trial; none of these surfaces proves an interactive Controller-to-Subject role channel. | high       | `source:harbor:multi-step`, `source:harbor:load-trajectory`, `source:harbor:trial-handoff` |
| `claim:workset:harbor-network-capability-preflight` | source-and-inference | Restricted-network admission must bind every effective policy to a version- and configuration-specific provider capability observation before environment construction; local Docker support is conditional on egress-control configuration.                                    | high       | `source:harbor:installed-network-contract`, `source:local:workset-simulation`              |
| `claim:workset:reward-kit-default`                  | source-and-inference | Reward Kit can host the first independent criteria, while local non-compensatory reduction remains owned by Engineering Evaluation.                                                                                                                                             | high       | `source:harbor:reward-kit`, `source:local:engineering-evaluation`                          |
| `claim:workset:inspect-selective`                   | source-and-inference | Inspect is appropriate for effort sweeps, reference agents and independent scoring, but need not be a second full task runner in the first pilot.                                                                                                                               | high       | `source:inspect:reasoning`, `source:inspect:agents`, `source:inspect:scoring`              |
| `claim:workset:intervention-boundary`               | source-and-inference | Live correction requires an interactive Agent turn loop and remains logged; observe-only attachment cannot be counted as a Controller correction.                                                                                                                               | high       | `source:inspect:intervention`, `source:local:workset-simulation`                           |
| `claim:workset:simulated-user-boundary`             | source               | OpenEvals and Harbor examples support simulated-user testing, but requirement discovery still needs an explicit hidden scenario and evaluator.                                                                                                                                  | high       | `source:openevals:repository`, `source:harbor:cookbook`                                    |
| `claim:workset:swarm-not-provided`                  | inference            | External harness multi-agent primitives do not automatically implement local dynamic Swarm lifecycle, reallocation, aggregation, authority or settlement semantics.                                                                                                             | high       | `source:inspect:multi-agent`, `source:harbor:agents`, `source:local:pre-route`             |
| `claim:workset:luna-effort-experimental`            | source-and-inference | Luna effort settings support controlled experiments, but actual reasoning depth and per-mode benefit require observed usage and outcome evidence.                                                                                                                               | high       | `source:openai:luna`, `source:inspect:reasoning`                                           |
| `claim:workset:domain-before-topology`              | source-and-inference | Workset domain purpose, actors, communication, language, business decisions, assumptions and open questions should be preserved before execution topology requirements are projected.                                                                                           | high       | `source:ddd-crew:bounded-context-canvas`, `source:local:work-pattern-context`              |
| `claim:workset:orchestration-mechanism-boundary`    | source-and-inference | Reference orchestration mechanisms help classify contribution and communication shape, but do not by themselves prove local Architecture, Swarm, agreement, authority or settlement semantics.                                                                                  | high       | `source:microsoft:agent-orchestrations`, `source:local:work-pattern-context`               |

## Sources And Provenance

| Source ID                                  | Authority           | Locator                                                                                                                         | Observation                                       | Supports                                                                                | Limitations                                                                                   |
| ------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `source:harbor:tasks`                      | primary-external    | [Harbor Task Structure](https://www.harborframework.com/docs/tasks)                                                             | official docs observed 2026-08-27                 | task shape, multi-step, network, MCP, verifier environment                              | installed behavior still requires local qualification                                         |
| `source:harbor:multi-step`                 | primary-external    | [Harbor Multi-step Tasks](https://www.harborframework.com/docs/tasks/multi-step)                                                | official docs observed 2026-08-27                 | ordered shared-environment steps, named reward gates, resume policy, per-step artifacts | installed schema and agent resume capability still require qualification                      |
| `source:harbor:datasets`                   | primary-external    | [Harbor Datasets](https://www.harborframework.com/docs/datasets)                                                                | official docs observed 2026-08-27                 | datasets and composition                                                                | registry inventory is mutable                                                                 |
| `source:harbor:hub-inventory`              | primary-external    | [Harbor Hub Datasets](https://hub.harborframework.com/datasets)                                                                 | official Hub observed 2026-08-28                  | public dataset inventory, pagination, visibility and task counts                        | inventory order, count and metadata are mutable                                               |
| `source:harbor:hosted-jobs`                | primary-external    | [Harbor Hosted Job Submission](https://www.harborframework.com/docs/hosted-harbor/submitting-jobs)                              | official docs observed 2026-08-28                 | idempotency, attempts, concurrency and trial-count bounds                               | account, secret, provider and cost admission remain local                                     |
| `source:harbor:adapters`                   | primary-external    | [Harbor Adapters](https://www.harborframework.com/docs/datasets/adapters)                                                       | official docs observed 2026-08-27                 | benchmark translation and parity                                                        | local adapter must be implemented and tested                                                  |
| `source:harbor:agents`                     | primary-external    | [Harbor Agents](https://www.harborframework.com/docs/agents)                                                                    | official docs observed 2026-08-27                 | Codex and custom agents                                                                 | does not define local Swarm semantics                                                         |
| `source:harbor:custom-agents`              | primary-external    | [Harbor Custom Agents](https://www.harborframework.com/docs/hosted-harbor/custom-agents)                                        | official docs observed 2026-08-28                 | custom and ACP Agent provider seam                                                      | the custom Agent must implement and evidence its own internal topology                        |
| `source:harbor:load-trajectory`            | primary-external    | [Harbor Loading Trajectories](https://www.harborframework.com/docs/run-jobs/load-trajectory)                                    | official docs observed 2026-08-28                 | supported Agent session seeding and conversation-only restoration                       | restored conversation does not restore prior-run files or create a live Controller channel    |
| `source:harbor:trial-handoff`              | primary-external    | [Harbor Trial Handoff](https://www.harborframework.com/docs/run-jobs/handoff)                                                   | official docs observed 2026-08-28                 | local continuation of a finished supported single-session trial                         | current support is not a general multi-role mid-trial intervention surface                    |
| `source:harbor:reward-kit`                 | primary-external    | [Harbor Reward Kit](https://www.harborframework.com/docs/rewardkit)                                                             | official docs observed 2026-08-27                 | multiple criteria and aggregation                                                       | local protected-criterion policy still applies                                                |
| `source:harbor:installed-network-contract` | runtime-observation | installed Harbor 0.22.0 `harbor/environments/base.py` and `harbor/environments/docker/docker.py`                                | installed source inspected 2026-08-28             | fail-closed policy validation and Docker egress-control capability binding              | local installation path is not portable; exact package/version digest belongs in run evidence |
| `source:harbor:cookbook`                   | primary-external    | [Harbor Cookbook](https://github.com/harbor-framework/harbor-cookbook)                                                          | official repository observed 2026-08-27           | simulated user, multi-reward, MCP, multi-step examples                                  | examples are not production qualification                                                     |
| `source:inspect:agents`                    | primary-external    | [Inspect Agents](https://inspect.aisi.org.uk/agents.html)                                                                       | official docs observed 2026-08-27                 | built-in and custom agents                                                              | local evaluation adapter remains necessary                                                    |
| `source:inspect:multi-agent`               | primary-external    | [Inspect Multi-Agent](https://inspect.aisi.org.uk/multi-agent.html)                                                             | official docs observed 2026-08-27                 | supervisor, handoff, agents-as-tools, simple baseline guidance                          | no automatic arbitrary Swarm semantics                                                        |
| `source:inspect:intervention`              | primary-external    | [Inspect Agent Intervention](https://inspect.aisi.org.uk/intervention.html)                                                     | official docs observed 2026-08-28                 | interactive turn boundary, observe-only limit, logged operator intervention             | Harbor remains a separately qualified provider seam                                           |
| `source:inspect:reasoning`                 | primary-external    | [Inspect Reasoning](https://inspect.aisi.org.uk/reasoning.html)                                                                 | official docs observed 2026-08-27                 | effort mapping and ceiling behavior                                                     | per-turn changes require custom code                                                          |
| `source:inspect:scoring`                   | primary-external    | [Inspect Scoring](https://inspect.aisi.org.uk/scoring.html)                                                                     | official docs observed 2026-08-27                 | custom and model-graded scoring                                                         | calibration and independence remain local obligations                                         |
| `source:openevals:repository`              | primary-external    | [OpenEvals](https://github.com/langchain-ai/openevals)                                                                          | official repository observed 2026-08-27           | multi-turn simulated users and trajectory evaluation                                    | not an engineering sandbox                                                                    |
| `source:openai:luna`                       | primary-external    | [GPT-5.6 Luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna)                                                      | official OpenAI documentation observed 2026-08-27 | model id, use case, effort, context and output limits                                   | price, availability and account limits may change                                             |
| `source:ddd-crew:bounded-context-canvas`   | primary-external    | [DDD Crew Bounded Context Canvas](https://github.com/ddd-crew/bounded-context-canvas)                                           | source repository observed 2026-08-29             | purpose, roles, messages, language, decisions, assumptions, metrics and open questions  | modeling aid; no task truth, selection, or runtime authority                                  |
| `source:microsoft:agent-orchestrations`    | primary-external    | [Microsoft Agent Framework orchestration patterns](https://learn.microsoft.com/en-us/agent-framework/workflows/orchestrations/) | official documentation observed 2026-08-29        | sequential, concurrent, handoff, group-chat and manager-led orchestration mechanisms    | framework mechanisms do not establish local Artifact semantics                                |
| `source:local:engineering-evaluation`      | owner-document      | [Engineering Evaluation Contract](../../agent-loop/assessment/engineering-evaluation/contract.md)                               | current branch                                    | method, evidence and non-compensatory reduction                                         | report-only, no activation authority                                                          |
| `source:local:workset-simulation`          | owner-document      | [Engineering Workset Simulation Contract](../../agent-loop/assessment/engineering-workset-simulation/contract.md)               | current branch                                    | provider qualification, trial lifecycle, observation, privacy and settlement            | report-only, no Artifact or architecture ownership                                            |
| `source:local:pre-route`                   | owner-document      | [Pre-Route Workflow Resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)          | current branch                                    | local responsibility and non-authority boundaries                                       | source contract does not prove candidate quality                                              |
| `source:local:work-pattern-context`        | owner-document      | [Work Pattern Context Resolution](../../loop-architecture/components/work-pattern-context-resolution/README.md)                 | current branch                                    | staged rubric projection and reusable-pattern-gap boundary                              | report-only and dependent on supplied assessment                                              |

## Local Qualification Record

- Observation date: `2026-08-28`
- Harbor CLI/module: `0.22.0 observed in a run-private environment`
- Harbor provider limitations: `the Phase-10 local Docker configuration did not enable no-network enforcement; Harbor 0.22.0 Docker support is conditional on a separately observed egress-control configuration; public CodePDE Oracle mismatch observed; Legacy Bench Java 7 arm64 image build unavailable`
- Inspect CLI/module: `not installed or not discoverable`
- OpenEvals module: `not installed or not discoverable`
- Qualification disposition: `bounded Subject-operation seam qualified for one
Architecture-only Luna-medium lane and one Architecture-plus-Swarm Luna-high
lane; benchmark outcome superiority and general adoption remain unqualified`
- Qualified local evidence: `both changed-fingerprint r9 lanes completed with
Harbor reward 1.0, native checker pass, independent verifier pass, distinct
turn sessions, content-bound receipts, and terminal settlement`
- Residual uncertainty: `version compatibility beyond Harbor 0.22.0, account
and sandbox portability, public task import parity, Luna rate limits, matched
simple baseline, evaluator calibration, interactive Controller capability, and
local runtime cost`

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `framework research and independent architecture-audit roles`
- Method: `official documentation review, local command/module discovery,
responsibility-boundary comparison, and counterexample analysis`
- Residual uncertainty: `the two admitted local Luna Subject-operation arms
qualify architecture operation but not a public-workset arm, calibrated outcome
evaluator, matched topology baseline, or untouched holdout`

## Relationships

- `knowledge:architecture:prompt-driven-loop-architecture-realizability`
- `knowledge:ai:mode-aware-prompt-reasoning-assistance`
- `knowledge:source:engineering-loop-algorithms-evaluation`
- `knowledge:source:agent-workflow-orchestration-transition-reallocation`
- [Engineering Workset architecture](../../../docs/architecture/loop-architecture-engineering-workset-evaluation.md)

## Retrieval Cues

`Harbor workset`, `Reward Kit`, `Inspect reasoning effort`, `OpenEvals
simulated user`, `GPT-5.6 Luna evaluation`, `engineering agent benchmark`,
`hidden verifier`, `swarm trajectory`, `prompt-driven workset`, `domain
context`, `work-pattern requirement`, `timely rubric`, `dynamic
artifact`, `pattern promotion`.

## Unknowns And Conflicts

- The smallest compatible Harbor and Reward Kit versions are unknown until the
  qualification phase reproduces the required task, verifier and custom-agent
  paths.
- Harbor and Inspect can both run agent evaluations, but using both as full
  runners would duplicate task and trace ownership; Inspect remains optional
  until a Harbor-local limitation is demonstrated.
- Provider reasoning effort exposes a budget ceiling, while local evaluation
  needs observable obligation and outcome evidence; the correct per-mode
  mapping remains unknown.
- Public benchmark tasks improve realism but may not expose local routing,
  session, worktree, memory, authority and settlement requirements without a
  reviewed adapter and hidden scenario.
- Simulated users improve requirement-discovery coverage but can introduce
  model-correlated labels and behavior; fixed cases and human holdouts remain
  necessary.

## Invalidation And Refresh

Refresh when Harbor task, dataset, adapter, Reward Kit, agent or hosted-job
contracts change; when Inspect reasoning, agent, scorer or trace contracts
change; when OpenEvals simulation APIs change; when the Luna model, effort,
pricing or limits change; or when local qualification produces conflicting
evidence.

## Non-Authority Boundary

This analysis cannot install a framework, authorize a model or tool, admit a
prompt, activate a task or agent, select a mode, execute a Workflow, create a
Swarm, accept a result, mutate an Artifact, or promote an adapter.

## Change History

- 2026-08-28: Added the qualified Architecture-only and
  Architecture-plus-Swarm Subject-operation evidence, explicit continuation
  boundary, and official trajectory-loading and finished-trial handoff limits.
- 2026-08-27: Added candidate framework composition, limitations, local
  qualification gap, Luna effort boundary, verifier isolation, and local event
  requirements for prompt-driven Engineering Worksets.

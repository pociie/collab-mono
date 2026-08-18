# Loop Operation Modeling Agent CLI Adoption Roadmap

- Plan ID: `loop-operation-modeling-agent-cli-adoption`
- Plan status: `selected_execution_contract`
- Owner: `agent-operation-capability-owner`
- Accepted predecessor: `loop-operation-modeling-framework-qualification`
- Canonical state namespace:
  `.collab/memory/loop-operation-modeling-agent-cli-adoption/`
- Authority effect: `none`
- Runtime integration: `prohibited`

## Objective

Make the private `collab-loop-model` engineering CLI available as a reusable,
report-only agent capability while preserving six-mode pre-routing, agent
responsibility boundaries, exact-target tool admission, independent review,
and settlement. The CLI may inspect explicit operation documents and evaluate
pure phase candidates. It must not discover a workspace, change canonical
phase state, grant authority, approve work, settle resources, or activate a
product/runtime integration.

## Phase Sequence

| Order | Phase | Execution contract |
| ---: | --- | --- |
| 10 | responsibility and non-runtime fence | [10-responsibility-and-non-runtime-fence.md](phases/10-responsibility-and-non-runtime-fence.md) |
| 20 | reusable skill and tool contract | [20-reusable-skill-and-tool-contract.md](phases/20-reusable-skill-and-tool-contract.md) |
| 30 | CLI protocol and portable evidence | [30-cli-protocol-and-portable-evidence.md](phases/30-cli-protocol-and-portable-evidence.md) |
| 40 | report-only phase candidate evaluation | [40-report-only-phase-candidate-evaluation.md](phases/40-report-only-phase-candidate-evaluation.md) |
| 50 | agent composition and operation flow | [50-agent-composition-and-operation-flow.md](phases/50-agent-composition-and-operation-flow.md) |
| 60 | validation, review, and settlement | [60-validation-review-and-settlement.md](phases/60-validation-review-and-settlement.md) |

The roadmap supplies order only. Each phase document is its execution
contract. Mutable selection, attempts, candidate fingerprints, decisions, and
settlement remain outside `docs/plan/**`.

## Responsibility Decision

- the six-mode router selects the smallest complete operating mode on every
  prompt before a skill or tool is selected;
- reusable agent profiles declare bounded purpose, evidence, skill, stop, and
  reporting requirements;
- the CLI skill owns invocation procedure and interpretation only;
- a tool-adapter manifest owns capability, version, effect, and failure
  declarations;
- a local execution envelope owns exact paths and resolved executable details;
- `loop-operation-modeling` owns document-graph and phase-candidate
  calculations behind domain/application boundaries;
- reviewers produce advisory evidence; candidate, acceptance, integration,
  and settlement owners remain distinct.

## Plan-Wide Fences

- `runtimeIntegrationAuthorized` remains false.
- No prompt ingress, watcher, LSP, actor, timer, persistence, task mutation,
  session control, Git effect, external effect, or canonical state store may be
  introduced.
- No successful command, empty diagnostic set, or allowed phase candidate is
  approval, acceptance, integration, or settlement.
- Raw output containing absolute local paths stays local. Tracked or shared
  evidence is sanitized, portable, immutable, and non-authoritative.
- CLI readiness never permits a read-only reviewer to generate or modify
  source. Missing or stale executable evidence fails closed.
- Framework types remain in adapters. Domain and application language remains
  provider-neutral.

## Completion Contract

- one concise reusable Skill and current UI metadata are validated;
- one report-only inspector profile is registered without authority widening;
- the tool adapter, portable report, and operation-loop records are closed,
  checked, and adversarially tested;
- CLI capabilities, document inspection, and pure phase evaluation use stable
  subcommands and output semantics while the legacy graph syntax remains
  compatible;
- portable output contains no absolute path, credential, runtime handle,
  prompt, transcript, private reasoning, or replayable approval;
- agent composition binds routing, inspection, independent validation, and
  evidence handoff as separate responsibilities;
- package checks, loop checks, root typecheck, fitness, diff hygiene, and
  begin/end worktree settlement evidence are available;
- runtime integration remains prohibited and no public package export is
  opened.

## Validation Ladder

Run the skill and artifact checkers, package-scoped typecheck/test/build and
generated drift checks, operation-loop and agent-composition checks, black-box
CLI probes, root typecheck and fitness, then final worktree settlement. A
negative advisory result is evidence, not an execution failure, when its
portable report is valid and its exit status follows the command contract.

## Replan And External Blockers

Stop equivalent work when the same rejected fingerprint or unchanged external
blocker repeats. Replan on runtime-integration demand, public export demand,
canonical state ownership change, unsupported Node/Langium/XState revision,
unresolved output privacy, tool capability ambiguity, or ownership conflict.
Such a replan requires a different selected plan and must not silently widen
this one.

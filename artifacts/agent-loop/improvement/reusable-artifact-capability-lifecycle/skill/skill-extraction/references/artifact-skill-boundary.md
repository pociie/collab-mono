# Artifact And Skill Boundary

This is a bundled reference of the reusable-artifact lifecycle Skill.

Use this reference before deciding that a residual requirement should become a Skill.

## Select The Semantic Owner First

Choose the smallest artifact that owns the meaning. A Skill is a supporting procedure, not a fallback container for every reusable instruction.

| Requirement shape                                          | Primary reusable owner                                                       | Skill relationship                                                   |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| finite lifecycle, retry, recovery, convergence, settlement | owning `artifacts/agent-loop/**` Loop                                        | may describe one bounded operating procedure used by that Loop       |
| ordering, branching, fan-in, typed handoff among Loops     | `artifacts/workflows/**` Workflow                                            | must not copy the graph or Loop-local stages                         |
| one stable purpose, output, evidence, and stop boundary    | `artifacts/agents/**` Agent Profile                                          | may be referenced as supporting procedure                            |
| role independence, handoff, aggregation, dissent           | Agent Architecture                                                           | must not infer or recreate topology from prose                       |
| bounded dynamic role eligibility and dispatch              | `artifacts/agent-swarms/**` Agent Swarm                                      | may explain an admitted operation, not select live workers           |
| reusable transition/resource/effect condition              | `artifacts/gates/**` Gate definition                                         | must not contain live evaluation or approval                         |
| exact lifecycle timing, timeout, and receipt policy        | actual `artifacts/gates/hooks/**` Hook                                       | Skill may tell an agent when to consult the Hook                     |
| bounded repeatable human/agent procedure                   | Skill                                                                        | owns procedure inputs, outputs, stops, failures, and validation only |
| deterministic transformation or validation                 | Tool/checker under its native owner                                          | Skill tells the agent to run it; the script owns executable behavior |
| remotely discoverable multi-consumer capability            | MCP binding and adapter owner                                                | Skill may document qualified use without granting trust or effects   |
| sanitized provider/domain facts and freshness              | `artifacts/external/**`                                                      | Skill may own version-matched procedure, not volatile facts          |
| portable claims, provenance, limitations, refresh          | `artifacts/knowledge/**`                                                     | Skill references selected knowledge rather than copying a corpus     |
| framework Pattern, Algorithm, Component, Composition       | owning `artifacts/loop-architecture/components/**` or `compositions/**` unit | Skill may guide authoring but does not own the policy or algorithm   |

## Placement

- Put a functional Loop procedure under `artifacts/agent-loop/<domain>/<loop>/skill/<skill-name>/`.
- Put a reusable Agent-context procedure under `artifacts/agents/<context>/skill/<skill-name>/`.
- Put framework authoring and operation procedures under the functional Loop that performs that work; `artifacts/loop-architecture/skill/**` is not a semantic owner.
- Keep source-managed Skills separate from installed runtime copies. A mirror or installation is not another semantic owner.

## Composition Contract

For every Skill candidate, record or resolve:

- the owning Loop or Agent context and the functional requirement it supports;
- exact inputs, observable outputs, stop/failure/fallback behavior, and validation;
- referenced policy, knowledge, Tool, MCP, external artifact, or application port;
- declared effects and separate capability/authority decisions;
- lifecycle owner, review triggers, compatibility, supersession, and retirement;
- whether the candidate reuses, composes, or improves an existing artifact.

If the primary owner, consumer, or required capability is missing or conflicting, return `require_context`. Do not make the Skill the owner by default.

## Source Boundary

Keep prompt bodies, private reasoning, transcripts, credentials, mutable provider locators, live assignments, approvals, effect attempts, and run evidence outside tracked Skill source. Generated indexes and registry views are discovery projections; they do not grant ownership or adoption.

Canonical repository guidance:

- `docs/architecture/loop-architecture-artifact-composition.md`
- `artifacts/loop-architecture/README.md`
- `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md`
- the specification README under the selected native artifact family

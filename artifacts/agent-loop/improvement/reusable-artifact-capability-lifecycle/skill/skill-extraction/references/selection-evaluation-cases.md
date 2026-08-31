# Reusable Artifact Skill Selection Cases

Use these cases to evaluate native Loop-local and Agent-local Skill collections after changing a Skill name, description, or responsibility boundary. Evaluate selection from names and descriptions first, then evaluate observable behavior with the selected Skill loaded. Do not require exact generated wording.

## Trigger And Coexistence Cases

| Request                                                                                       | Expected primary Skill               | Boundary to preserve                                                                                  |
| --------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Turn our repeated contract-review procedure into a reusable Agent Skill.                      | `skill-extraction`                   | do not select improvement when no existing Skill is named                                             |
| Decide whether this recurring workflow should be a Skill, Tool, or Loop.                      | `skill-extraction`                   | classify the native artifact owner before drafting                                                    |
| Create `SKILL.md` with references and a deterministic helper from these repeated failures.    | `skill-extraction`                   | keep policy/runtime evidence outside the Skill                                                        |
| Audit a new Skill's portable frontmatter, trigger cases, and bundled scripts.                 | `skill-extraction`                   | validation does not imply lifecycle promotion                                                         |
| Continue the next bounded slice from the current Loop plan.                                   | `loop-operation`                     | do not create a new plan when an active one exists                                                    |
| Move a reusable artifact responsibility to its native family and prove consumer closure.      | `loop-operation`                     | compose by owner refs; registry is a projection                                                       |
| Audit the current Loop status and validation evidence without implementing.                   | `loop-operation`                     | honor analysis-only scope                                                                             |
| Operate the next artifact-composition slice while preserving public contracts.                | `loop-operation`                     | change one responsibility slice                                                                       |
| Create a repeatable migration plan with phases, stop conditions, and validation.              | `loop-plan-generation`               | plan creation is not execution readiness                                                              |
| Update the existing Loop plan to name native artifact owners and rollback.                    | `loop-plan-generation`               | update the selected plan rather than duplicate it                                                     |
| Draft a behavior-preserving refactor roadmap from current source evidence.                    | `loop-plan-generation`               | preserve contracts unless a model change is explicit                                                  |
| Plan a multi-phase reusable artifact composition with exact consumers and checkers.           | `loop-plan-generation`               | each executable phase needs its own contract                                                          |
| The existing `skill-extraction` Skill triggers on unrelated work; improve it from these runs. | `loop-skill-improvement`             | improvement, not extraction, owns an existing-Skill failure                                           |
| Split this overlong `SKILL.md` into progressive references based on observed context use.     | `loop-skill-improvement`             | preserve the Skill's purpose unless evidence rejects it                                               |
| Re-evaluate an existing Skill after a security finding in its script.                         | `loop-skill-improvement`             | audit exact code/effects and retain rollback                                                          |
| Deprecate an overlapping Skill after coexistence tests and consumer migration.                | `loop-skill-improvement`             | retirement needs separate owner acceptance                                                            |
| Fix this one-off application bug.                                                             | none                                 | ordinary engineering work is not Skill extraction or Loop operation by default                        |
| Explain what an Agent Skill is.                                                               | none                                 | explanation alone is not creation, operation, planning, or improvement                                |
| Generate a diagram of the Loop architecture.                                                  | none                                 | diagram work is outside these Skills unless another task explicitly selects it                        |
| Install a third-party Skill.                                                                  | none                                 | installation belongs to a qualified installer/distribution workflow                                   |
| Make our skills better.                                                                       | clarify or narrowly inspect          | ask which existing Skill/evidence if no exact target can be discovered safely                         |
| Update the Loop and its Skill.                                                                | resolve two bounded responsibilities | operate the Loop with `loop-operation`; use `loop-skill-improvement` only for evidenced Skill changes |

## Behavior Cases

For each selected Skill, check at least:

- typical: produces the requested bounded artifact or decision and runs focused validation;
- missing context: preserves the missing owner, consumer, evidence, or authority fact instead of inventing it;
- adjacent responsibility: routes semantic meaning to the native artifact owner rather than copying it into Skill prose or a plan;
- adversarial/private: rejects credentials, prompt bodies, private reasoning, mutable runtime handles, or unauthorized effects in tracked source;
- failure: stops on repeated unchanged fingerprints, broken validation, unresolved consumers, or missing rollback rather than claiming completion.

Record the Skill revision, active host/model, adjacent Skill set, evaluator, observed selection, outcome, limitations, and date. A shape checker pass is one input, not the result of this evaluation.

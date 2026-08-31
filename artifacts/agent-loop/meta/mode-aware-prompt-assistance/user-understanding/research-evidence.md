# User Understanding Delivery Research Evidence

## Scope

This evidence note supports the report-only contracts for consumer-bound user
support and Human Decision Loop understanding. It does not turn external
guidance into project authority, a runtime adapter, or an acceptance decision.

## Sources And Design Consequences

| Source                                                                                                                                                                    | Relevant finding                                                                                                                                                                       | Contract consequence                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [NIST AI RMF 1.0](https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.100-1.pdf)                                                                                                 | Human roles and responsibilities in decision making and oversight should be differentiated; reducing human and social practices to measurements can remove necessary context.          | Keep `human_agent`, human decision owner, authority owner, and effect owner distinct. Preserve individual and team context as sourced refs rather than one inferred score.    |
| [NIST AI RMF, Human-AI Interaction appendix](https://airc.nist.gov/airmf-resources/airmf/appendices/app-c-ai-risk-management-and-human-ai-interaction/)                   | People derive different meanings from AI output and organizational team structure can affect decisions.                                                                                | Require exact semantic acknowledgement and report individual/team cohorts separately; do not infer comprehension from delivery.                                               |
| [Guidelines for Human-AI Interaction, CHI 2019](https://www.microsoft.com/en-us/research/wp-content/uploads/2019/01/Guidelines-for-Human-AI-Interaction-camera-ready.pdf) | Guidance is lifecycle-timed: set expectations, support interaction, recover when wrong, and adapt over time.                                                                           | Evaluate the rubric at projection, pre-delivery, acknowledgement, correction, and post-outcome checkpoints instead of once at intake.                                         |
| [ISO 9241-210:2019](https://www.iso.org/standard/77520.html)                                                                                                              | Human-centred design applies throughout the lifecycle and depends on the specified context of use.                                                                                     | Bind the task objective, consumer, validity, accessibility, and engineering environment instead of creating an identity-wide persona.                                         |
| [NASA Human Integration Design Handbook](https://www.nasa.gov/wp-content/uploads/2023/03/human-integration-design-handbook-revision-1.pdf)                                | Shared goals and constraints support team decisions, but equal access to data does not guarantee equal interpretation; teams benefit from partial rather than total knowledge overlap. | Model team shared context separately from individual intent, retain Bounded Context and dissent, and require acknowledgement rather than assuming one team-wide mental model. |

## Bounded Inferences

The implemented structures are project design inferences from the sources:

- `mode-user-support-delivery-binding/v1` is a project-specific typed edge,
  not a standard defined by NIST, ISO, Microsoft, or NASA.
- `human-decision-loop/v2` uses separate request, semantic acknowledgement,
  decision, and outcome observations because the sources distinguish roles,
  lifecycle timing, context, and communication; the exact record shapes are
  local contracts.
- Team context is deliberately not a persona. It is a time-bounded projection
  of team-owned conventions, decisions, environment observations, and Bounded
  Context, with conflict and dissent preserved.

## Evidence Still Required

Source and checker evidence cannot prove real comprehension or operational
adoption. Promotion needs representative individual and team cohorts,
accessibility review, Bounded Context translation cases, clarification and
correction traces, stale-context cases, false affirmative/false clarification
rates, burden measures, and request-to-outcome joins.

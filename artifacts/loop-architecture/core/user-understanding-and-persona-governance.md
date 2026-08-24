# User Understanding And Persona Governance

## Purpose

This governance defines how the loop architecture may combine current-task
context, bounded persona evidence, project or team evidence, and one already
selected six-mode profile to assist a user without manufacturing a stable human
profile.

The machine-checkable owner is the
[User Understanding Projection Contract](../package/user-understanding-projection-contract/README.md).
Both records begin `report_only`; neither grants mode, phase, ownership,
capability, effect, acceptance, or settlement authority.

## Separation Of Meanings

Keep these identities and records distinct:

| Record or actor                       | Owns                                                                | Must not become                                          |
| ------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------- |
| represented user                      | actual requests, corrections, consent, and responses                | a generated persona                                      |
| `engineering-user-persona-projection` | evidence-classified task preference and interaction-need claims     | identity, permission, expertise, comprehension, approval |
| `prompt-how-context`                  | eight observable facets of the current bounded work                 | a durable user profile                                   |
| project or team evidence              | current source, role, dependency, capability, and environment facts | a claim about personality or private intent              |
| `mode-user-support-projection`        | purpose-bound support decisions for one mode, task, and consumer    | truth, authority, acceptance, or a runtime instruction   |
| executing agent                       | its assigned outcome, capability, and non-authority                 | the represented user                                     |

The eight How-context facets remain `situation`, `background`, `target`,
`constraints`, `considerations`, `execution_expectation`, `evidence`, and
`avoidance`. Persona evidence does not fill a missing facet unless the evidence
is explicit, current, applicable, and admitted for that facet. A model
hypothesis may identify a gap or question candidate only.

## Evidence And Claim Ceilings

Classify every persona item before use:

- `declared_preference` supports current-task presentation, workflow preference,
  evidence budget, or eligible-option comparison;
- `observed_human_response` supports descriptive within-person evidence only
  under the selected consent and data-treatment boundary;
- `synthetic_simulation` supports counterfactual, bias, and failure coverage but
  never observed human behavior;
- project, team, runtime, and external observations retain their own source
  authority and never become persona evidence merely because they concern a
  user-facing task.

Use `declared_single_user`, `descriptive_single_user`, or `synthetic_only` as
the strongest reusable claim ceiling. Population, team-wide, protected-trait,
or new-user claims require their own representative evidence contract and are
not admitted by this governance.

## Persona Dimensions

Persona dimensions are independent lenses rather than a personality taxonomy:

| Dimension                       | Admissible content                                                 | Example support use                             |
| ------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------- |
| `goal_and_outcome`              | declared current-task outcome or motivation                        | emphasize the relevant completion boundary      |
| `role_and_relationship`         | declared consumer or work role with an owner ref                   | choose vocabulary and handoff detail            |
| `knowledge_and_experience`      | task-relevant self-declared competence or observed protocol result | choose explanation depth, never infer expertise |
| `interaction_and_presentation`  | language, format, verbosity, or interaction preference             | shape a response or report projection           |
| `accessibility_functional_need` | functional input, output, timing, or cognitive-load need           | bind an accommodation and validation route      |
| `autonomy_and_control`          | explicit confirmation, interruption, or progress preference        | narrow an eligible workflow                     |
| `evidence_and_trust`            | requested source, caveat, comparison, or uncertainty presentation  | strengthen evidence packaging                   |
| `collaboration`                 | declared communication, feedback, or coordination preference       | shape the user liaison and synthesis interface  |
| `validity_and_rights`           | consent, purpose, expiry, correction, withdrawal, and deletion     | control admission and lifecycle                 |

Accessibility is represented through functional needs and accommodations, not
medical diagnosis or an inferred protected trait.

## Operating Algorithm

```text
admit sourced observations
  -> normalize all eight How-context facets
  -> bind one caller-selected mode profile
  -> identify material mode-local gaps
  -> apply authority, safety, privacy, and avoidance eligibility gates
  -> derive support items from explicit source refs
  -> compare eligible alternatives with declared task preferences
  -> minimize claims per consumer and agent responsibility
  -> validate rubric, expiry, correction, and disclosure
  -> emit ready, require_context, incompatible, or superseded
```

1. Bind the exact task, objective revision, mode-state revision, consumer,
   purpose, context digest, and expiry.
2. Admit persona evidence only when source, evidence class, claim ceiling,
   consent treatment, correction route, and allowed use are known.
3. Preserve all eight facet states, conflicts, unknowns, and source refs. Add
   `source_scope`, `dependency`, `checkpoint`, `contributor`, or
   `session_state` only when the selected mode requires them.
4. A gap is material when plausible values change the eligible artifact,
   mechanism, recovery, effect, evidence, success boundary, or tradeoff.
5. Resolve protected constraints first. Personalization may order or present
   only candidates that already satisfy every protected condition.
6. Derive a support item only from named evidence refs. Store an opaque claim or
   value ref, not a raw prompt, transcript, private reasoning, identity-wide
   profile, secret, or runtime handle.
7. Project the smallest claim set that covers the selected mode's required
   lenses and the consumer's responsibility. Record every protected omission
   as a failure rather than compensating with another score.
8. Invalidate affected support items on user correction, consent change,
   objective, target, mode, owner, source, privacy, checkpoint, or expiry
   change.

## Six-Mode Policy

| Mode              | User-understanding emphasis                                                           | Personalization boundary                                                                |
| ----------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `communication`   | target, response purpose, presentation, accessibility, avoidance                      | presentation and clarification only; no evidence acquisition or effect                  |
| `investigation`   | situation, source scope, evidence standard, conflict or bias concerns, uncertainty    | source or explanation budget may increase; truth and source quality never decrease      |
| `single_task`     | exact target, constraints, effect fence, completion evidence, intervention preference | choose among eligible workflows and projections; no effect or validation waiver         |
| `loop`            | checkpoint, delta, feedback cadence, correction, convergence and stop                 | task overlays are revision-bound and re-evaluated at every material checkpoint          |
| `orchestration`   | contributor, dependency, user liaison, aggregation, dissent, and settlement           | persona shapes the user interface and synthesis, never contributor authority or fitness |
| `session_control` | exact session, revision, saved mode, control intent, receipt, and recovery            | display and accessibility only; no inferred suspend, resume, clear, or deletion action  |

There is one effective primary mode. A nested lower-mode segment receives a
narrower child projection and cannot settle or widen the parent obligation.

## Multi-Agent Projection

Use one agent when it satisfies the contract. When `orchestration` is already
selected, keep these responsibilities separate where they are material:

- one user liaison consolidates clarification and correction;
- a context curator preserves facet provenance, conflicts, and unknowns;
- a persona curator emits the bounded persona projection;
- a team-context curator supplies current role, dependency, capability, and
  knowledge-owner evidence without inferring assignment or personality;
- an independent persona/context validator checks evidence class, disclosure,
  claim ceiling, and non-authority;
- a mode context projector creates recipient-specific capsules;
- specialists receive only claims necessary for their contribution;
- the synthesis owner preserves dissent, limitations, and the user's delivery
  projection.

Agent count, role name, provider identity, worktree lineage, or persona never
proves expertise, independence, authority, or acceptance.

## Rubric And Metrics

Mandatory gates are purpose and consumer binding, provenance, evidence-class
separation, persona/user/agent separation, consent and privacy, correction and
expiry, mode alignment, authority neutrality, protected-trait non-inference,
and functional accessibility. Any mandatory failure is `incompatible`;
partial, unavailable, or conflicting material evidence is `require_context`.
There is no aggregate score.

Measure material facet coverage, unsupported user inference, persona-to-task
trace, synthetic leakage, false proceed, false ask, correction latency, stale
projection use, minimum disclosure, negative transfer, mode conformance,
persona-authority confusion, and accepted-outcome joins. Every observation
names population, denominator or non-ratio shape, window, state, source, and
limitation. Unknown is not zero.

## Hooks And Lifecycle

- request intake classifies the eight facets and admits explicit persona refs;
- pre-route identifies only mode-material gaps and cannot select from persona;
- context selection emits the consumer-minimized projection and digest;
- the PreHook checks currency, protected claims, and effect-neutrality;
- checkpoints invalidate changed or stale claims and preserve correction
  lineage;
- the PostHook records support-item use, correction, disclosure, and outcome
  observations without silently learning a durable trait;
- RSI may propose a policy, anchor, or metric change only from digest-bound
  evidence, holdout replay, independent privacy/accessibility review, migration,
  rollback, and separate owner acceptance.

## Research Basis

This contract applies human-centered context-of-use, contextual adaptation,
purpose limitation, correction, cautious learning, and function-based
accessibility principles from:

- [NIST Human-Centered Design](https://www.nist.gov/itl/iad/human-centered-technologies/human-factors-human-centered-design)
- [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
- [W3C Privacy Principles](https://www.w3.org/TR/privacy-principles/)
- [W3C Accessibility, Usability, and Inclusion](https://www.w3.org/WAI/fundamentals/accessibility-usability-inclusion/)
- [Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/)
- [Context-Aware Recommender Systems](https://doi.org/10.1609/aimag.v32i3.2364)
- [Personas: Practice and Theory](https://www.microsoft.com/en-us/research/publication/personas-practice-theory/)
- [Shared Mental Models in Human-AI Teams](https://doi.org/10.1080/1463922X.2022.2061080)

# Cafe Study Visual Evidence

## Knowledge Identity

- Knowledge ID: `knowledge:domain:cafe-study-visual-evidence`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `image-only comparison of cafe study environments under an explicit place-source policy`
- Owners: `research evidence and domain decision owners`
- Tags: `cafe, study-environment, visual-evidence, image-classification, rubric, provenance`
- Last reviewed: `2026-09-04`
- Review cadence: `90 days or on source taxonomy, rubric, or accepted field-outcome change`
- Content revision: `2026-09-04 chronology-bound candidate`

## Summary

An image-only cafe comparison can support bounded claims about visible work
surfaces, seating form, spatial layout, daylight or sight lines, and visual
interior order. It cannot establish noise, Wi-Fi, outlet availability,
congestion at a chosen time, stay policy, or actual physical comfort.

The decision process therefore separates source and image eligibility from
preference scoring. Evidence volume, evaluator agreement, elapsed time, and a
later field outcome describe confidence or operation quality; they do not add
preference points to a cafe.

## Scope And Applicability

Use this page when a task explicitly selects an image/place source and asks for
a visual comparison of study-suitable cafes. A task profile must still supply
districts, category exclusions, result count, provider surface, image budget,
time budget, weights, freshness window, and report format.

The current example specializes the approach to Naver Map place metadata and
its interior-image surface for Jungnang-gu and Gangdong-gu. That provider,
geography, count, and the current 32/21/21/16/10 weights are task context, not
universal cafe-study facts.

## Knowledge Claims

| Claim ID                                              | Kind       | Statement                                                                                                                                                                                 | Confidence | Source refs                                                   |
| ----------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------- |
| `claim:cafe-visual:observable-boundary`               | constraint | Images can directly support only visible form, layout, light, view, and interior-order observations; nonvisual operating or comfort properties remain unavailable.                        | high       | `source:local:work-evolution`, `source:local:visual-rubric`   |
| `claim:cafe-visual:gate-before-score`                 | constraint | Source provenance, place scope, prohibited-inference checks, and minimum relevant coverage must resolve before comparative weighting; a score cannot compensate for failure.              | high       | `source:local:decision-rubric`, `source:local:visual-rubric`  |
| `claim:cafe-visual:separate-image-and-venue-judgment` | inference  | Image admission and venue assessment benefit from separate output contracts because they change for different reasons and require different validation.                                   | medium     | `source:local:work-evolution`, `source:local:current-outcome` |
| `claim:cafe-visual:evidence-volume-observational`     | constraint | Image counts indicate evidence coverage but do not make the visible environment itself better and therefore do not contribute to preference score.                                        | high       | `source:local:decision-rubric`, `source:local:visual-rubric`  |
| `claim:cafe-visual:frozen-snapshot`                   | inference  | Once the evidence target is met, freezing an attributable snapshot before offline classification can reduce repeated browser cost and improve recovery without changing evidence meaning. | medium     | `source:local:work-evolution`, `source:local:current-outcome` |

## Sources And Provenance

| Source ID                      | Authority           | Locator                                                                                                                                 | Revision or observation | Supports                                                      | Limitations                                                         |
| ------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------- |
| `source:local:work-evolution`  | work-item           | [Sanitized work evolution](../../agent-loop/work/cafe-study-visual-evidence/examples/cafe-study-work-evolution.example.json)            | 2026-09-04              | all current-task applicability and role-boundary claims       | Sanitized chronology, not a raw transcript or external fact source. |
| `source:local:decision-rubric` | owner-document      | [Engineering decision rubric contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)                  | current branch revision | gate-first and noncompensatory decision order                 | Engineering evaluation mechanics, not cafe ergonomics research.     |
| `source:local:visual-rubric`   | owner-document      | [Cafe study visual rubric profile](../../agent-loop/work/cafe-study-visual-evidence/vocabularies/cafe-study-visual-rubric.profile.json) | candidate v1            | observable dimensions, exclusions, weights, and task bounds   | Weights reflect the request and have no population calibration.     |
| `source:local:current-outcome` | runtime-observation | [Current work outcome](../../agent-loop/work/cafe-study-visual-evidence/examples/current-work-outcome.example.json)                     | 2026-09-04              | current scale, missing agreement, duration, and field outcome | One task; no independently accepted field outcome.                  |

No external review corpus, star rating, recommendation list, or ergonomic study
was used to define the current weights. The basis is the requester's stated
priority order, the project's decision-rubric mechanics, the selected visual
source boundary, and the observed task run.

## Verification Record

- Decision: `revise`
- Verified by: `candidate author plus deterministic artifact checkers; independent domain review pending`
- Method: `sanitized chronology reconstruction, local contract comparison, source-boundary inspection, and negative deterministic fixtures`
- Residual uncertainty: `no external ergonomic calibration, same-image evaluator agreement, measured elapsed duration, independently accepted semantic review, or field-outcome join`

## Decision Vocabulary

| Term                  | Meaning                                                                    | Does not mean                                  |
| --------------------- | -------------------------------------------------------------------------- | ---------------------------------------------- |
| inspected image       | frozen image whose identity was presented for classification               | accepted evidence or high quality              |
| admitted image        | image with direct study-environment evidence and no absolute rejection     | that every visible cue is favorable            |
| eligible venue        | venue that passes mandatory and qualifying criteria                        | recommended or field-verified venue            |
| comparative score     | fixed-weight comparison over observable dimensions after eligibility       | evidence confidence, truth, or acceptance      |
| observational measure | evidence volume, rejection profile, agreement, elapsed time, or field join | preference score contribution                  |
| field check           | unresolved fact to verify during a later visit                             | weakness automatically attributed to the venue |

## Bias, Conflict, And Limitations

- Interior-image sets are selected and framed by a provider and contributors;
  they may overrepresent attractive angles, quiet times, or renovated areas.
- Wide-angle perspective can exaggerate table depth, aisle width, and spatial
  openness.
- A visible chair back does not establish comfort. A visible outlet does not
  establish availability or permission to use it.
- Lack of a visible view is `unavailable` unless images directly show the
  relevant window or sight line; it should not silently become zero.
- Disjoint evaluators increase throughput but do not prove inter-rater
  agreement. A bounded same-image shadow sample is separate evidence.
- Current weights encode one request. Different study styles can produce a
  different valid profile without changing these evidence boundaries.

## Relationships

- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:architecture:personalized-rubric-preference-evidence`
- `knowledge:architecture:governed-recursive-artifact-improvement`
- [Cafe Study Visual Evidence Loop](../../agent-loop/work/cafe-study-visual-evidence/governance.md)
- [Cafe Study Artifact Improvement Loop](../../agent-loop/improvement/cafe-study-artifact-improvement/governance.md)

## Retrieval Cues

`study cafe`, `interior image`, `wide table`, `spatial openness`, `view`,
`image-only evaluation`, `review exclusion`, `evidence admission`, `cafe
rubric`, `Naver Map interior images`.

## Unknowns And Conflicts

No accepted evidence currently calibrates visual ratings against actual visit
outcomes. Same-image evaluator agreement and observed total duration are also
unavailable. Preserve those gaps rather than inferring effectiveness or speed
from result count, agent count, or deterministic checker success.

## Invalidation And Refresh

Refresh when the selected provider changes its place or image taxonomy, the
user changes source or preference scope, the rubric or image-admission
vocabulary changes, a venue is renovated or closed, or a structured field
outcome is joined to the exact source snapshot. Reassess affected venues from
the earliest changed evidence or criterion.

## Non-Authority Boundary

This page does not select a cafe, grant provider access, authorize collection,
accept a ranking, publish a report, approve an artifact revision, or claim
scientific ergonomic validity.

## Change History

- 2026-09-04: Added chronology-bound visual-evidence boundaries, rubric basis,
  uncertainty, bias, and refresh guidance.

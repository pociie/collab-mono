---
name: evaluate-cafe-study-visual-evidence
description: Evaluate study-suitable cafes from a bounded, image-only place-evidence source using separate collection, image admission, venue assessment, deterministic ranking, validation, and settlement. Use when a task asks for cafe recommendations grounded primarily in interior images under an explicit source, result-count, evidence, and time profile; do not use for review-based reputation analysis, live availability, or food-focused brunch selection.
---

# Evaluate Cafe Study Visual Evidence

Produce one traceable report-only comparison. Keep task-specific districts,
providers, result counts, weights, image targets, and time limits in the input
profile rather than in this Skill.

## Required Inputs

- a chronological work-evolution record with superseded constraints retained;
- the latest task profile: districts, venue category exclusions, source policy,
  result count, image budget, time budget, and report format;
- an immutable place/image manifest or an admitted read-only collection
  capability;
- a rubric with mandatory, qualifying, comparative, and observational tiers;
- exact managed definition and profile bindings, or an explicit retrospective
  reconstruction state for an already-completed assessment;
- role bindings for collector, classifier, assessor, integrator, and a validator
  independent of the material candidate.

## Required References

- Read the [cross-domain rubric management Skill](../../../../assessment/rubric-management/skill/manage-rubric-lifecycle/SKILL.md)
  and its governance before resolving the managed record set.
- Read the [cafe visual-evidence governance](../../governance.md) for source,
  role, retrospective-operation, and non-authority boundaries.

## Procedure

1. Resolve the latest non-superseded constraints from the chronology. Stop on
   material ambiguity instead of blending old and new requirements.
2. Resolve the cafe-owned definition and contextual profile through the
   cross-domain rubric-management contract. Digest-bind them before a new
   assessment; never claim a later profile governed an earlier result.
3. Freeze one attributable source snapshot. Record missing places, timestamps,
   stop reason, resource identifiers by class, and settlement obligations. Do
   not score during collection.
4. Classify every frozen image before venue assessment. Admit only images that
   directly show relevant work surfaces, seating form, spatial layout,
   daylight/view, or focus-oriented interior features. Retain rejection,
   duplicate, conflict, obstruction, and unavailable reasons.
5. Send only admitted images to a separately bound assessor. Apply mandatory
   and qualifying criteria first. Preserve counterevidence and use `unknown`
   rather than converting an unobservable property to zero or a positive value.
6. Freeze assessment outputs. Let one integrator calculate fixed weights,
   tie-breaks, rank, evidence links, and report fields. Observational measures
   such as evidence volume, evaluator agreement, elapsed time, or field outcome
   do not contribute to the preference score.
7. Validate the frozen candidate with deterministic checks and an independent
   semantic reviewer. Validation does not grant acceptance or publication.
8. Emit a managed operation record with exact bindings, provenance, criterion
   coverage, observation availability, lifecycle, and lineage. Keep operation
   quality metrics at zero contribution to the cafe preference score.
9. Settle every activated role, browser, temporary resource, and shared writer.
   Return the result, limitations, stale/refresh triggers, and exact unresolved
   facts.

## Failure And Recovery

- Exclude an image or venue when mandatory provenance or scope fails.
- Hold a venue when required visual coverage is unavailable or conflicting.
- Withhold claims about noise, connectivity, outlets, congestion, stay policy,
  comfort, or other nonvisual properties.
- Retry collection only after a changed capability or source fingerprint. A
  time limit may reduce breadth but may not weaken mandatory evidence rules.
- When independent validation is unavailable, label it unavailable; do not
  represent deterministic checking or multi-agent activity as independence.

## Output

Return exact refs for the work evolution, rubric, manifest, image-admission
record, venue assessments, integrated evaluation, validation, report, and
resource settlement. Keep authority effect `none`.

Use the common rubric-management Skill and governance for record structure and
cross-record validation; keep cafe constructs and task weights in this Loop.

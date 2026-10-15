---
name: project-context-enrichment
description: Use when understanding an unfamiliar project or strengthening a generated artifact requires focal inspection questions, prerequisite concepts, adjacent domain context, and provenance-safe explanatory bridges. Do not use for ordinary context trimming, one framework/API lookup, or unbounded research.
---

# Project Context Enrichment

Turn bounded project evidence into the smallest background-knowledge and
explanation package that helps a named consumer understand the project.

## Required Inputs

- project and source revision;
- consumer, audience, target artifact, and intended understanding;
- current project-evidence packet or exact source boundary;
- reader starting knowledge and explanation depth;
- source, document, context, and time budgets;
- write owner, validator, and stop conditions.

Stop when the objective, audience, source revision, project-evidence boundary,
or target-artifact owner is unresolved.

When the target is a reusable `artifacts/**` unit, a dynamic Artifact, or a
cross-session guidance packet, also bind the stable framework owner, exact
execution binding, intended recipient, predecessor revision, and next natural
checkpoint. Read
[context-layer-rubric.md](references/context-layer-rubric.md) before composing
or revising that material.

## Evidence Classes

Keep these classes distinct throughout discovery and writing:

- `observed_project_fact`: directly supported by the bounded project snapshot;
- `external_background`: a general concept supported by an owner, official,
  standards, or primary source;
- `project_inference`: an explicit connection derived from project facts and
  background knowledge;
- `unresolved`: missing, stale, conflicting, unavailable, or out-of-budget.

External background does not prove project behavior. Fluent synthesis does not
turn an inference into an observed fact.

## Procedure

1. Freeze the consumer, project revision, target artifact, audience, learning
   outcome, non-scope, and budget.
2. For reusable or cross-session guidance, classify every material clause as
   `framework_context`, `execution_binding`, or `delivery_notice`. Split mixed
   clauses and apply the context-layer rubric's non-compensatory criteria.
3. Orient from the project itself: identify its purpose, vocabulary, entry
   points, responsibility boundaries, important flows, state, effects,
   failures, validation surfaces, and known limitations.
4. Select only the inspection lenses that materially change the intended
   understanding. Read
   [analysis-lenses.md](references/analysis-lenses.md) when choosing them.
5. Express each selected lens as a competency question tied to a concrete
   project evidence surface and a reason the answer matters.
6. Build a prerequisite dependency map. For every concept, record what it
   unlocks, required depth, prior concepts, existing coverage, source class,
   and applicability boundary.
7. Search local owner knowledge first. If a material gap remains, use the
   progressive-knowledge-research loop for bounded gap research. Use
   source-driven-development when current framework, library, runtime, or
   standard behavior controls a claim. Use context-engineering when the source
   packet itself is too broad or noisy.
8. Create explanation bridges in this order:
   `project fact -> background concept -> explicit inference -> why it matters`.
   Add a limitation or unresolved question whenever the connection is not
   fully supported.
9. Place each bridge where it reduces a real comprehension gap: introduction,
   prerequisite callout, glossary, inline example, worked trace, diagram,
   failure case, or appendix. Do not append background material merely because
   it is interesting.
10. Produce the packet in
    [enrichment-packet.md](references/enrichment-packet.md), then validate
    traceability, audience fit, minimality, freshness, epistemic labels, context
    layer separation, and predecessor preservation.

## Dynamic Artifact Binding

A generated loop, dynamic Agent, document workflow, or report may consume the
enrichment packet by reference and digest after its task semantics, authority,
Knowledge Projection, and output contract are resolved. The packet may narrow
or clarify instructions, but it cannot widen objective, capability, write
scope, authority, acceptance, or lifecycle state.

An existing immutable or accepted binding is a predecessor, not an editing
surface. When new guidance changes how future work should separate framework
context from task context, retain the predecessor and express the change only
as a linked successor proposal at the next natural checkpoint unless the
binding's native owner explicitly authorizes another revision path.

Keep prompt bodies, private reasoning, raw transcripts, credentials, and
mutable runtime handles outside tracked packets.

## Stop Conditions

- A mandatory project claim lacks project evidence or an explicit inference
  label.
- A material prerequisite lacks an admissible source after the bounded local
  and external route.
- Project evidence and external background conflict and the conflict cannot be
  preserved for the consumer.
- A clause mixes stable framework meaning with task-instance values and cannot
  be split without changing the native owner's semantics.
- Applying a correction would rewrite the protected predecessor instead of
  producing a bounded successor proposal at its checkpoint.
- The source or target-artifact revision changes during synthesis.
- The context budget is exhausted or the same rejected gap fingerprint repeats
  without new evidence.
- Applying the packet would require writing outside the current owner's scope.

## Output

Return one `project-context-enrichment-packet/v1` containing the understanding
goal, selected focus areas, prerequisite graph, explanation bridges, placement
plan, context-layer assessment, predecessor/successor disposition, source
ledger, excluded adjacent context, unresolved gaps, validation results,
invalidation triggers, and `authorityEffect: none`.

# Work Pattern Context Resolution

This Component turns one rubric-bounded understanding of a Workset task's
domain and work pattern into provider-neutral execution requirements. It sits
between routing/artifact reuse and Workflow-pattern/topology selection.

The Component deliberately does not own business-domain truth, a catalog of
business patterns, rubric assessment, Workflow-pattern selection, Agent
Architecture selection, Agent Swarm selection, or promotion. The injected
rubric tells an assessor what to observe at the last responsible moment. The
deterministic projection then preserves the exact assessment, unknowns,
conflicts, work-shape requirements, current-pattern coverage, and a bounded
candidate hypothesis without inventing missing meaning.

For plan-bound `loop` and `orchestration` scopes, the Component also emits one
`phase-domain-expertise-decision/v1`. It closes the path from domain concern
and competency question to material contribution, evidence-qualified expert
responsibility, expected artifact, independent validation, and aggregation. A
role title, domain count, or available worker count never satisfies that path
by itself.

The assessment is criterion-level, not digest-level. Every applied criterion
retains its stage, anchor, evidence refs, and bounded unknowns. Supported
criteria require evidence; partial support requires both evidence and a named
residual; an unresolved mandatory criterion holds the affected boundary. A
single assessor cannot claim independent verification. This prevents rubric
presence from being rewarded as domain understanding and lets later Harbor
outcomes distinguish an execution failure from a representation gap.

For knowledge work, the optional `knowledgeWorkContext` becomes mandatory at
the boundary selected by its disposition. It binds the consumer decision and
competency questions to query classes, abstraction levels, capability-distinct
discovery passes, query revision, a coverage ledger, evidence modalities, and
expression requirements. A lexical or pattern match cannot close an
exploratory boundary by itself. JSON may carry the machine contract while
Markdown or HTML carry consumer-facing explanation; semantic units,
provenance, omitted content, and loss policy keep those representations from
silently collapsing one another.

Domain projections describe the concerns an accountable subject must be able
to interpret. Material contributions describe independently owned work.
Responsibility classes describe decision and validation boundaries. These are
orthogonal: several domain projections may be composed into one contribution,
and neither domain count nor available worker count is a topology signal.

When an expression requirement includes `text/html`, its
`structureProfileRefs` must include `profile:semantic-html-report/v1`. That
profile binds document and landmark order, tag purposes, section preorder,
parent depth, heading rank, and semantic-unit placement. An HTML region or
section remains a consumer-facing information unit; neither its count nor its
nesting depth is a material contribution or Agent-topology signal.

The same HTML requirement must provide non-empty `contextSynthesisRefs` that
identify the admitted task, domain, historical, stakeholder, method, or
invalidation context needed by the explanation. Structure and traceability
attributes do not satisfy this obligation: synthesis-critical sections use
visible narrative to explain relationships, assumptions, evidence tension,
implications, and limits. Definition lists, tables, badges, and cards may
support that narrative but cannot replace it.

Active communication is an event-triggered work requirement, not a role label
or reason to add an Agent. Handoff, agreement, and coordination evidence names
the material trigger, intended receiver, bounded payload, acknowledgement or
timeout rule, and unresolved disposition. Triggers include a changed material
assumption, new conflict or knowledge gap, representation loss, a decision
request, a blocking condition, and terminal outcome. Ordinary progress and
heartbeats do not justify broadcast traffic or a wider topology.

`candidate_evaluation_required` means the assessment found a bounded reusable
candidate set but compatibility is still owned by downstream Pattern and
topology Components. It is not evidence that every listed pattern fits.

Use the result as evidence for:

- Workflow-pattern qualification;
- none, Architecture-only, or Architecture-plus-Swarm requirement resolution;
- coordination-policy selection and role-context projection; and
- post-outcome pattern-gap review.

The phase-domain expertise decision is produced by
`algorithms/phase-domain-expertise-resolution/`. It consumes the exact ready
plan-admission decision and preserves question, contribution, capability,
output, validator, aggregator, and blocker evidence without selecting live
members or activating a Swarm.

During execution, apply only the `in_execution_adaptation` criteria at an
observable role, handoff, aggregation, reallocation, or recovery boundary.
The resulting `in-execution-pattern-observation` compares the declared work
shape with observed responsibility, dependency, handoff, Architecture,
optional Swarm, coordination, and dynamic-Artifact evidence. It may recommend
continuing the selected operation, a run-private context amendment, bounded
reallocation inside the selected topology, operation reselection, or a
context hold. It cannot select or mutate the replacement operation itself.

This event-triggered stage is intentionally separate from the deterministic
work-pattern projection. A rubric observation may expose semantic drift or an
unexpressed collaboration need; adding another label-to-topology rule would
erase those unknowns and make the evaluator the execution owner.

After execution, the same Component exposes a separate
`post-outcome-pattern-observation` evidence port. A calibrated AI assessor may
apply only the post-outcome rubric criteria there. The observation classifies
the affected responsibility family, existing-owner overlap, domain-invariant
evidence, counterexamples, recurrence, and the smallest possible native owner.
It does not rerun topology selection or produce an accepted reusable pattern.

One Workset item can create only a run-private pattern hypothesis. A reusable
candidate requires independent cross-context evidence and a counterexample;
otherwise `candidateDisposition` remains `task_local_hypothesis`,
`existing_structure_covered`, `rejected_overlap`, or `require_context`.

A task-local hypothesis remains a dynamic Artifact. Promotion to Knowledge,
an Agent Architecture, Agent Swarm, coordination policy, Workflow pattern, or
another native Artifact requires that owner's independent reuse and lifecycle
decision.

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

The assessment is criterion-level, not digest-level. Every applied criterion
retains its stage, anchor, evidence refs, and bounded unknowns. Supported
criteria require evidence; partial support requires both evidence and a named
residual; an unresolved mandatory criterion holds the affected boundary. A
single assessor cannot claim independent verification. This prevents rubric
presence from being rewarded as domain understanding and lets later Harbor
outcomes distinguish an execution failure from a representation gap.

`candidate_evaluation_required` means the assessment found a bounded reusable
candidate set but compatibility is still owned by downstream Pattern and
topology Components. It is not evidence that every listed pattern fits.

Use the result as evidence for:

- Workflow-pattern qualification;
- none, Architecture-only, or Architecture-plus-Swarm requirement resolution;
- coordination-policy selection and role-context projection; and
- post-outcome pattern-gap review.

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

# Execution Topology Requirement

This Component resolves whether a routed work request needs no separate Agent
topology, one reusable Agent Architecture, or an Agent Architecture plus an
Agent Swarm. It owns the initial topology level only. Workflow-pattern
qualification, concrete Architecture/Swarm selection, live assignment, and
successor transition remain with their existing owners.

The decision is deliberately capability-aware. `single_task` and `loop` do not
acquire an Architecture merely because one is available; observable role
separation or dynamic membership must require it. `orchestration` always
requires an operable Architecture and Swarm. A missing required operation
capability produces `hold` instead of a selection-only claim.

The host supplies normalized work-shape and operation-capability facts through
the request port. It also supplies the exact selected
`work-pattern-context-decision/v1`; contribution, responsibility, validation,
membership, agreement, and recovery facts remain traceable to that decision.
Domain labels or a rubric score alone never select a topology. The Component
also consumes the exact six-mode route
decision and binds the result to either its `effective_primary` or `segment`
scope. An adapter must reject a request whose selected mode or scope does not
match that receipt before invoking the deterministic algorithm. A delegated
execution surface or multiple available workers is not, by itself, evidence
that semantic responsibility separation or dynamic membership is required.
Conversely, one provider task, one queue claim, or one mutable checkout is not
evidence of `one_owner`. The host derives contribution shape, separable
responsibilities, independent-validation need, and membership dynamics from
the task instruction and workspace obligations. It must preserve the evidence
refs used for that derivation alongside the request and resulting decision.

When `topologyEvidence` is supplied, it makes the distinction machine-visible:
`domainProjectionRefs` describe concern lenses carried by a subject,
`materialContributionRefs` describe owned work, and
`roleSeparationEvidenceRefs` justify independent decision or validation
boundaries. `domainProjectionCountIsTopologySignal` is always `false`. One
Agent may therefore compose several compatible domain projections, while a
second Agent or Swarm still requires observable contribution, responsibility,
validation, or membership evidence. Multiple available sessions never satisfy
that evidence requirement.

HTML elements, landmarks, sections, heading depth, context refs, media types,
and narrative units describe one consumer-facing representation. Their count
or richness never establishes a material contribution, independently
accountable role, dynamic membership need, Agent, or parallel session. A
handoff expressed as several semantic sections is still one handoff unless the
work-pattern evidence independently proves separable ownership or validation.

The decision binds normalized topology evidence by digest when that evidence is
present; the evidence record remains with its owning work-pattern context.
This keeps the decision portable without copying domain content.

Tracked decisions contain normalized facts, reason codes, and portable refs
only. Prompt bodies, transcripts, private reasoning, provider handles, and
runtime state remain outside this Component.

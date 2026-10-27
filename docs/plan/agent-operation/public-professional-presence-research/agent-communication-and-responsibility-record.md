# Agent Communication And Responsibility Record

- Plan ID: `public-professional-presence-research`
- Document role: sanitized responsibility map, communication protocol, and
  completed-operation projection
- Observation date: `2026-10-16`
- Authority effect: `none`
- Privacy boundary: no target data, prompt bodies, transcripts, private
  reasoning, query strings, source extracts, credentials, or mutable agent
  handles

## Purpose

This document makes the plan's agent operation inspectable without turning a
tracked planning artifact into a transcript or a person-specific case file. It
answers four questions:

1. which stable role owned each material contribution;
2. what each role received and produced;
3. how outputs moved between roles and phases; and
4. which parts of a completed operation remain verifiable after private working
   data expires.

The roadmap, method, and phase contracts remain the owners of planned behavior.
Per-run sanitized settlement records remain the owners of observed completion.
This document is a readable projection of those sources; it does not activate a
run, accept a claim, or prove that a reported fact is true.

## Coordination Shape

The coordinator used a hub-and-spoke communication shape with digest-bound
file handoffs. Workers returned bounded contribution packets to the
coordinator. A downstream author or validator received the accepted frozen
packet, not another worker's mutable notes or raw conversation.

```text
human acceptance owner
          |
          v
research coordinator
          |
          +--> Phase 10 gate and domain-baseline roles
          |
          +--> Phase 20 independent discovery lanes
          |             |
          |             v
          |       source reviewer
          |
          +--> Phase 30 identity/status author
          |             +--> domain analyst
          |                         |
          |                         v
          |               independent verifier
          |
          +--> Phase 40 projection curator
                        |
                        v
              coordinator delivery and settlement
```

Parallel discovery did not grant the scouts authority to accept identity,
current status, or domain relevance. Independent validation did not grant the
validator authority to edit the candidate. The coordinator owned routing,
handoffs, budgets, and settlement, but did not replace source review,
independent validation, or human acceptance.

## Stable Responsibility Register

| Stable role                         | Active phase     | Receives                                                                            | Owns and produces                                                                            | Sends to                                     | Must not decide                                                        |
| ----------------------------------- | ---------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| human acceptance owner              | 10 and 40        | purpose, audience, safety limits, minimal deliverable                               | purpose/scope decision and final acceptance                                                  | coordinator                                  | agent capability, source truth, or legal judgment delegated to a model |
| research coordinator                | all              | accepted plan, phase revision, role receipts, packet digests                        | route, assignments, budget, transitions, delivery, expiry, and settlement                    | every selected role and the requester        | evidence authorship or self-approval of identity                       |
| demand planner                      | 10               | purpose-bound request projection                                                    | competency questions, gap model, and target-brief requirements                               | coordinator and gate reviewer                | retrieval or publication                                               |
| curriculum/domain analyst           | 10 and 30        | official curriculum/framework refs, then source-reviewed work or topic cues         | period-aware domain map and later an evidence-bound domain candidate                         | coordinator and independent verifier         | person search, identity acceptance, or sector-based inference          |
| privacy and readiness gate reviewer | 10               | target-brief schema, purpose, retention, source and tool boundaries                 | admission, limitation, hold, and safe-anchor decision                                        | coordinator                                  | person-specific searching                                              |
| academic evidence scout             | 20 when selected | frozen academic gap, source policy, budget, and private anchor refs                 | academic evidence packet or explicit bounded negative                                        | coordinator and source reviewer              | employment or identity conclusion                                      |
| employment or IT evidence scout     | 20 when selected | frozen professional gap, security and broader-IT queues, source policy, and budget  | employment/professional evidence packet or explicit bounded negative                         | coordinator and source reviewer              | academic or identity conclusion                                        |
| event/project evidence scout        | 20 when selected | an admitted public event, project, or professional-work locator                     | dated event, roster, result, and team-level project evidence packet                          | coordinator and source reviewer              | private relationship inference or individual role attribution          |
| continuity evidence scout           | 20 when selected | an admitted publication, project, coauthor, maintainer, or event-continuity locator | bounded professional continuity packet with transfer limits                                  | coordinator and source reviewer              | transferring another participant's activity to the target              |
| source reviewer                     | 20               | immutable lane packets and their source refs                                        | publisher, date, provenance, correlation, applicability, privacy, and currentness review     | coordinator and Phase 30 authors             | candidate mutation or final identity acceptance                        |
| identity-resolution synthesizer     | 30               | frozen reviewed packets and the private target-brief refs                           | anchor matrix, timeline, source-family grouping, and frozen identity/status candidate        | independent verifier through the coordinator | new retrieval, self-validation, contact, or publication                |
| independent verifier                | 30               | exact frozen candidate and policy digests                                           | `accepted`, `accepted_with_limitations`, `revise`, or `quarantine` decision with limitations | coordinator and projection curator           | editing the candidate or filling gaps by assertion                     |
| projection curator                  | 40               | only validated claims, citations, dates, limitations, and expiry obligations        | minimal user-facing claim projection and exclusion record                                    | coordinator                                  | adding claims, accepting truth, or expanding the search                |

Roles are stable semantic bindings. A runtime worker name, terminal, model, or
session is only an execution surface and is deliberately excluded from this
versioned document.

## Communication Packet Types

| Packet or receipt                 | Sender                                   | Receiver                                 | Required content                                                                                                                           | Receiver action                                         |
| --------------------------------- | ---------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| assignment envelope               | coordinator                              | selected role                            | phase and revision, objective, non-responsibilities, input refs/digests, output contract, budget, privacy rules, retry and stop conditions | acknowledge before work                                 |
| gate decision                     | Phase 10 gate roles                      | coordinator                              | admitted fields, excluded anchor categories, source/tool readiness, limitations, hold and wake condition                                   | activate Phase 20 or hold                               |
| evidence packet                   | selected scout                           | coordinator and source reviewer          | claim paraphrases, source refs/families, dates, observed anchors, budget receipt, contradictions, disposition, privacy receipt             | freeze, review, or reject                               |
| source-review report              | source reviewer                          | coordinator and Phase 30 authors         | accepted and downgraded refs, correlation groups, freshness, applicability, privacy findings                                               | admit exact packet revision only                        |
| frozen candidate                  | identity/status author or domain analyst | independent verifier through coordinator | exact input digests, claim dispositions, counterevidence, missing anchors, timeline and domain limits                                      | validate without editing                                |
| validation decision               | independent verifier                     | coordinator and projection curator       | exact candidate digest, decision, limitations, dissent, allowed correction fingerprint                                                     | project, revise once, or quarantine                     |
| minimal projection                | projection curator                       | coordinator                              | validated claims only, source links, dates, exclusions, bounded-negative wording                                                           | run final checks and deliver                            |
| completion and settlement receipt | coordinator                              | human acceptance owner                   | phase status, terminal role state, report digest, validation checks, expiry count, external-effect status, residual limits                 | accept, request bounded correction, or leave unresolved |

Every material handoff uses a stable role, an exact input revision or digest,
and a declared output. Silence is never interpreted as a negative finding or a
completed assignment. Mutable chat is not a handoff artifact.

## Phase Communication Sequence

### Phase 10: Intake and admission

1. The coordinator gives the selected Phase 10 roles only the minimum
   purpose, target-brief field policy, source boundaries, output location,
   budget, and stop contract.
2. The demand and domain roles return separate planning contributions.
3. The gate reviewer reconciles purpose, privacy, retention, safe anchors, and
   tool readiness.
4. The coordinator records one admitted, limited, held, or human-question
   disposition. Person-specific discovery cannot start before this handoff
   settles.

### Phase 20: Discovery and source review

1. The coordinator creates lane-specific assignment envelopes from the same
   frozen brief and policy.
2. Independent scouts work on non-overlapping academic, employment/IT,
   event/project, or continuity gaps. Only the lanes required by the active
   request are selected.
3. Scouts deliver immutable evidence packets to the coordinator and source
   reviewer. They do not exchange candidate lists or mutable notes directly.
4. The source reviewer groups correlated sources and marks each item as
   admitted, lead-only, correlated, stale, rejected, or unavailable.
5. The coordinator advances only source-reviewed packet digests.

### Phase 30: Synthesis and independent validation

1. The identity/status author and domain analyst receive frozen reviewed
   inputs. Their outputs stay separate so strength on one axis cannot repair a
   failure on another.
2. The coordinator freezes and digests both candidates.
3. The independent verifier checks the exact frozen revisions, records source
   correlations and limitations, and cannot mutate either candidate.
4. A `revise` decision permits one bounded correction only for a changed
   validation fingerprint. An unchanged rejection or blocker stops equivalent
   retries.

### Phase 40: Projection, delivery, and settlement

1. The projection curator receives only accepted claims, citations,
   limitations, and expiry obligations.
2. The coordinator checks claim-to-source support, dates, domain wording,
   prohibited data, links, and delivery scope.
3. The requester receives the minimal report.
4. The coordinator expires or quarantines private working files, records every
   role as terminal, closes tool/session resources, and retains only the
   allowed sanitized settlement record.

## Sanitized Projection Of Completed Operations

The two completed operations used the following role assignments. This is a
role-level retrospective, not a transcript and not a record of person-specific
findings.

| Operation slice                           | Phase 10 assignments                                     | Phase 20 assignments                                                     | Phase 30 assignments                                                | Phase 40 assignment | Sanitized settlement evidence                                                                                                                                   |
| ----------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| baseline academic and professional search | demand planner, curriculum/domain analyst, gate reviewer | academic evidence scout, employment/IT evidence scout, source reviewer   | identity synthesizer, domain candidate author, independent verifier | projection curator  | all four phases settled with limitations; ten worker assignments terminal and released; no external write or contact; 17 private files expired                  |
| public event/project continuity follow-up | privacy/readiness gate                                   | event/project evidence scout, continuity evidence scout, source reviewer | identity synthesizer, domain analyst, independent verifier          | projection curator  | all four phases settled; eight worker assignments completed; no contact identifiers or private relationship data used; 16 person-specific working files expired |

The research coordinator was the assignment, handoff, aggregation, delivery,
and settlement owner in both operation slices and is not counted as a worker in
the table. The second slice reused the same phase boundaries but changed the
discovery lanes because the admitted gap changed from broad path discovery to
event/project continuity.

## What Can Be Verified

Three evidence layers intentionally provide different levels of detail:

| Evidence layer        | Location                                                                        | What it proves                                                                                       | What it does not prove                                                             |
| --------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| stable plan           | this directory                                                                  | intended role boundaries, packet contracts, phase order, privacy rules, and stop conditions          | that a worker actually ran or completed                                            |
| private run workspace | `.collab/runtime/public-professional-presence-research/<run-id>/**`             | temporary person-specific packets and exact candidates while the run is active                       | durable retention or permission to publish                                         |
| sanitized settlement  | `.collab/memory/public-professional-presence-research/<run-id>/settlement.json` | phase disposition, semantic role completion, report digest/checks, expiry and external-effect status | raw messages, private reasoning, source extracts, or factual correctness by itself |

To inspect a settled operation locally:

```sh
find .collab/memory/public-professional-presence-research \
  -name settlement.json -print

jq '{run_id, route, phase_status, agents, contributors, final_report, privacy, resource_settlement, residual_limits, residual_risk}' \
  .collab/memory/public-professional-presence-research/<run-id>/settlement.json
```

The two settlement schema revisions use either `agents` or `contributors` for
the semantic role inventory and either `privacy` or `resource_settlement` for
expiry evidence. A missing field must remain missing; it must not be inferred
from another field or from a worker count.

After Phase 40 expiry, the following are intentionally not reconstructable
from versioned documentation: exact prompts, raw agent-to-agent messages,
private deliberation, person-specific searches, rejected candidates, copied
page content, and mutable runtime identifiers. This is a privacy and context
boundary, not an audit failure. Auditability is provided through role/output
attribution, content digests, validation decisions, terminal state, and
settlement receipts.

## Reassessment And Maintenance

Update this document when a stable role, packet interface, communication edge,
validation separation, privacy boundary, or settlement schema changes. Do not
update it merely because a new person-specific run or worker instance occurs.
Store run-specific state in its scoped runtime and memory roots, then retain
only the sanitized settlement allowed by the roadmap.

Stop and return to the owning phase when a handoff lacks an acknowledged role,
exact input, output contract, privacy boundary, validator, retry limit, or
terminal settlement. A larger worker count cannot repair a missing owner or an
unverified handoff.

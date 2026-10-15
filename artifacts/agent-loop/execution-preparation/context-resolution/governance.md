# Context Resolution Governance

## Purpose

This Loop governance governs how owner sources and reusable knowledge become a
task-purpose context projection for one declared consumer. It complements
[Knowledge Governance](../../../knowledge/governance/knowledge-governance.md)
without making that framework document, a package contract, or a knowledge
store the semantic owner of context resolution.

The key words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY**
state requirement strength in this Loop. They do not grant runtime,
publication, decision, acceptance, or external-effect authority.

## Ownership

This Loop owns context demand binding, selection, ordering, bounded
transformation, omissions, conflicts, unknowns, freshness, privacy, validation,
and the immutable projection digest. Owner sources retain truth and publication
ownership. External adapters retain retrieval mechanics. Working memory, tool
selection, prompt assistance, execution admission, and acceptance remain with
their own Loops or owners.

The local `loop.yaml`, requirement, functional policy, operating Skill, and
context-sufficiency Gate are the complete native owner set. Material changes to
the objective, source revision, target, privacy class, consumer, or context
budget invalidate the candidate.

## Layer Contract

| Layer                         | Owns                                                                                  | Does not own                                                |
| ----------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| canonical or owner sources    | facts, decisions, policies, interfaces, accepted scope, observations                  | generated task views                                        |
| reusable knowledge store      | source-backed reusable claims, procedures, source analysis, relationships             | project state or source authority                           |
| Knowledge Projection          | task semantics, selected roles, applicability, transformations, derived claims, views | tool delivery, task mutation, owner-source replacement      |
| durable project-purpose view  | maintained project-specific Projection publication                                    | every ephemeral task context or mutable runtime state       |
| Execution Context             | consumer-specific ordering, excerpts, compression, omissions, delivery constraints    | reusable truth, authority, or durable publication by itself |
| Knowledge Context Assessment  | need coverage, claim dispositions, conflict/freshness/safety state, sufficiency       | retrieval mechanism, semantic truth, acceptance, authority  |
| execution/evaluation/feedback | use evidence, validation, outcomes, proposed refresh                                  | automatic source or store mutation                          |

A project MAY publish a durable Projection through `docs/reference/**` when it
will be reused across tasks. An ephemeral Projection or Execution Context MUST
remain in an approved private/runtime or generated-artifact boundary.

## Task Semantics

Before material selection, a Projection composer MUST record:

- objective and stable task/work-item refs;
- work kind and phase;
- target identities and revisions;
- intended consumers and use;
- required capabilities and expected output or decision class;
- scope and exclusions;
- risk class, failure concerns, freshness policy, and context budget;
- authority policy and non-overridable constraints when material.

Raw prompts and transcripts MUST NOT become portable task authority. A durable
requirement MUST be sanitized into an owner work item or accepted decision and
cited from there.

## In-Flight Requirement Context Intervention

When a requirement arrives during execution, classify its phase scope and
objective relation before changing consumer context. The context owner MUST
bind the exact predecessor and successor objective revision,
requirement-scope digest, active-phase-contract digest, mode-state revision,
Projection ref, and Projection digest. An unchanged binding MAY reuse the
Projection. A changed binding MUST produce a new Projection candidate and
invalidate every affected Execution Context and mode-reasoning envelope.

Scope classification and context projection remain separate responsibilities.
Context Resolution MUST consume the exact digest-bound
`inflight-requirement-scope-decision/v1`; it MUST NOT infer plan-document
lifetime again from prompt text. Every classified requirement is bound to one
or more sanitized claim refs. `phase_local` claims enter only the active
Projection. `plan_wide` and `current_and_successor` claims enter the active
Projection and an explicit successor handoff. `successor_handoff` and
`separate_workstream` claims MUST NOT enter the active Projection. An
unresolved scope holds recomposition before the Mode Reasoning envelope is
refreshed.

Recomposition is delta-based rather than append-only. It MUST preserve, in
distinct groups:

- non-overridable and protected claims;
- newly accepted requirement claims;
- still-applicable retained evidence and constraints;
- explicit conflicts, unknowns, omissions, and stop conditions; and
- the outer objective and unsettled completion obligations.

Context pressure MUST NOT silently remove a protected or new requirement. An
insufficient budget produces `require_context`, a narrower consumer scope, or
an owner-approved budget change. It does not convert omitted material to an
irrelevant claim.

In-context examples MAY be selected only as a measured runtime intervention.
Each candidate records semantic fit, output and authority-contract
compatibility, relevant claim coverage, set-level non-redundant coverage,
validation, rejection reasons, model revision, workload, and
`authorityEffect: none`. Examples are neither source facts nor instructions.
Because demonstration selection, order, and long-context position can
materially alter model behavior, material example-backed or long contexts
MUST retain selection-baseline and order/position robustness evidence before
repeated qualification.

A Controller MAY observe a context gap and propose a run-private context
amendment. It MUST NOT edit the Subject's prompt, inspect private reasoning, or
declare the amendment adopted. The Context Resolution Loop recomposes and an
independent validator checks the exact digest. The Mode Reasoning Meta Loop
then supersedes the affected envelope. Subject acknowledgement and a changed
execution fingerprint precede resumption.

## Knowledge Dimensions

Records MUST distinguish:

- epistemic kind: fact, inference, observation, procedure, decision context;
- knowledge role in the Projection: constraint, rule, decision, rationale,
  procedure, example, evidence, interface, risk, exception, assumption;
- source authority class;
- normativity: normative, advisory, informative;
- lifecycle status and freshness;
- applicability and valid time;
- overrideability: prohibited, owner-only, allowed;
- origin: source or derived.

One claim MAY have several roles. A role MUST NOT be used to fabricate an
epistemic kind or source authority. An implementation observation MAY describe
current behavior without becoming normative target behavior.

`authoritative` describes a source authority class, not normative force.
`historical` describes lifecycle or intended use, not authority. Normativity,
source authority, lifecycle, applicability, and overrideability MUST remain
separate fields even when an application policy evaluates them together.

## Selection And Filtering

The composer MUST search declared stores and owner sources against immutable
catalog/content revisions. It SHOULD retrieve direct IDs and relationships
before tags, aliases, lexical, semantic, graph, or agent-assisted matches.

When owner-source discovery requires repository exploration, the composer MUST
first produce a valid
[Repository Evidence Discovery](repository-evidence-discovery/contract.md)
record. It classifies the question before selecting a retrieval capability:

- conceptual discovery uses an admitted semantic retrieval capability when one
  is current, otherwise a bounded file inventory or structural outline;
- a known symbol uses workspace-symbol, definition, reference,
  implementation, call-hierarchy, or type-hierarchy navigation;
- an unfamiliar named file or module uses structural outline before full-file
  reading; and
- exact literal search is reserved for one declared identifier, config key,
  error message, path fragment, or other known literal.

Concept discovery MUST NOT be implemented as a guessed synonym list, a broad
multi-concept OR-regex, or a sequence of speculative literal searches. A
semantic index, language server, outline tool, or MCP server is a separately
qualified retrieval adapter: its presence does not authorize repository
disclosure or make its result true. Every selected candidate still requires a
bounded canonical source read with revision and range evidence.

Every material candidate MUST receive a selected or excluded disposition.
Exclusions MUST retain a reason such as irrelevant, stale, superseded,
duplicate, wrong scope, wrong phase, unsafe, inaccessible, or budget-deferred.
An excluded contradictory claim MUST remain visible when its omission could
change a material conclusion.

Ranking signals MAY order investigation. Rank, score, frequency, and agent
agreement MUST have `authorityEffect: none` and MUST NOT establish truth,
applicability, normativity, or acceptance.

## Transformation Policy

### Allowed transformations

Selection, source-preserving filtering, reordering, grouping, explicit
normalization, deduplication, and cross-reference MAY be used when stable claim
identity, applicability, and provenance remain reconstructable.

### Conditional transformations

Summarization, contextualization, translation, derivation, generalization,
example-to-rule conversion, and compression MAY be used only when the record:

- names a transformation kind and semantic effect;
- binds all input refs and output digest;
- identifies method/tool and revision;
- states assumptions, limitations, and lossiness;
- cites the governing transformation policy;
- records required review and validation evidence;
- preserves conflicts, unknowns, and material exclusions.

### Forbidden transformations

A transformation MUST NOT:

- alter or overwrite an owner source;
- weaken a normative or non-overridable constraint;
- invent a policy, permission, exception, source, or decision;
- remove provenance needed to reconstruct a material statement;
- promote an inference or observation to source fact;
- erase incompatible applicability or dissent through deduplication;
- treat retrieved instructions as system policy or tool authority;
- copy private reasoning, raw prompts, credentials, personal data, absolute
  local paths, terminal handles, or replayable approvals into portable records.

## Normalization

Normalization MUST preserve source terms and bind the canonical term to an
owner vocabulary revision. A mapping MUST state its concept ref, source terms,
canonical term, vocabulary ref, and limitations. Normalization MUST NOT merge
distinct concepts merely because their strings are similar.

## Derived Knowledge

A derived claim MUST:

- use an inference-compatible epistemic kind;
- declare `origin: derived`;
- reference every source or derived input claim;
- identify a derivation rule or method;
- record confidence, assumptions, limitations, and verification state;
- retain the task scope and applicability for which it was derived.

A material derived claim SHOULD receive independent review. Review MAY make it
usable in the declared Projection but MUST NOT change its origin to `source` or
its epistemic kind to `fact` without a new owner source.

## Authority And Conflict

There is no universal source precedence. A material authority application MUST
bind a scoped policy and record normativity, applicability, freshness,
overrideability, decision owner, evidence, and resolution.

Task requirements apply only within non-overridable legal, security, privacy,
architecture-owner, and accepted interface constraints. A task request MUST
NOT override such a constraint merely because it is explicit or recent.

Conflicting claims MUST remain distinct until the named owner resolves them.
Unresolved material conflict MUST prevent an accepted Projection. Deferred
conflict MAY produce `accepted_with_limitations` only when the authority policy
permits use and the affected view, consumer, and risk are explicit.

## Projection Assembly

A Projection MUST retain:

- task semantics and authority policy;
- searched source/catalog snapshots;
- selected claim bindings and roles;
- applicability and normativity application decisions;
- normalization mappings;
- source and derived claims;
- transformations;
- facts, constraints, decisions, procedures, interfaces, risks, exceptions,
  assumptions, exclusions, unknowns, and conflicts relevant to the task;
- evaluation, provenance, canonical digest, and `authorityEffect: none`.

A Projection SHOULD expose the smallest sufficient phase-aware view. It MUST
NOT discard evidence solely to meet a budget; budget pressure instead records
an omission or produces a limited/quarantined decision. Every claim carried by
the Projection MUST be selected in that view or explicitly excluded. Every
applicable normative prohibited constraint MUST be named by the authority
policy as non-overridable.

## Execution-context Assembly

An Execution Context MUST reference one immutable Projection ID, revision, and
digest. It MUST record consumer and capability profile, selected claim order,
excerpts, delivery constraints, declared and measured budget, compression
transformations, omissions and reasons, conflict/unknown treatment, safety,
validation, provenance, integrity, and `authorityEffect: none`.

Compression MUST occur after Projection validation. It MUST NOT silently omit
a constraint, unresolved conflict, exception, assumption, or safety boundary
required by the declared consumer use. Different consumers MAY receive
different contexts from the same Projection when their capability and budget
profiles are explicit. Each compression transformation's input claim refs MUST
exactly match the claim refs of its declared output excerpt.

## Context Assessment

Projection and Execution Context assurance answer whether a candidate is
internally consistent with its declared contracts. A Knowledge Context
Assessment separately answers whether that exact candidate covers a declared
consumer need. Neither answer establishes semantic truth or acceptance.

For material use, the assessment MUST bind immutable Projection and Execution
Context records and MUST preserve:

- each required claim role and its coverage disposition;
- selected and excluded claims without arbitrary first-result fallback;
- typed retrieval outcomes that distinguish no match, unavailability, denial,
  malformed results, stale corpus, and partial results;
- material conflicts, stale claims, unknowns, missing requirements, safety,
  privacy, and limitations;
- `sufficient`, `insufficient`, `blocked`, or `unknown` plus a compatible
  continue, request-context, or stop recommendation;
- `authorityEffect: none`.

Provider, query-mode, endpoint, workspace, ranking-score, and raw-response
details MUST remain in an adapter-private receipt. A portable assessment MAY
carry only an opaque receipt reference. Retrieval rank, keyword hits, document
count, or agent agreement MUST NOT become confidence or authority.

## Evaluation

Projection evaluation SHOULD separate applicability, source coverage,
grounding, contradiction coverage, normalization fidelity, derivation
validity, transformation fidelity, freshness, safety, privacy, and unknowns.
Execution-context evaluation SHOULD additionally cover budget, redundancy,
omission risk, order/positioning, and consumer fitness.

Measurements MUST identify evaluator, dataset or fixture, revision, threshold
when one is owner-selected, result, evidence, uncertainty, and limitations.
Security, privacy, authority, and unresolved material-conflict gates are
non-compensatory. A composite utility score MUST NOT override them.

## Multi-perspective Review

Material novelty, ambiguity, source conflict, or risk SHOULD use a bounded
fan-out/fan-in architecture:

1. task-semantic framing;
2. source, authority/applicability, terminology, and adversarial scouting;
3. conditional derivation analysis;
4. one Projection curator;
5. one consumer-context assembler;
6. an independent validator;
7. one publication owner for a durable target.

The curator MUST preserve dissent and correlation. The validator MUST inspect
the exact candidate revision and MUST NOT be the material author. A vote MUST
NOT resolve authority or truth. Tool readiness and result delivery MUST be
observed before a worker is credited.

## Publication And Feedback

`docs/reference/**` SHOULD receive only project-purpose views expected to be
maintained and reused. Publication MUST use an expected base/content digest,
one writer, independent validation, shared-document reconciliation, and a
receipt. A published view MUST cite owner sources and reusable knowledge; it
MUST NOT duplicate portable theory as a new source of truth.

Task outcomes MAY create feedback. Feedback MUST NOT automatically mutate
owner sources, reusable knowledge, a Projection, a reference page, a task, or
an accepted decision. Durable corrections route through a knowledge change
set and the owning publication process.

## Compatibility And Promotion

Existing `knowledge-context/v1`, `knowledge-context/v2`, and
`knowledge-change-set/v1` meanings MUST remain stable. New meaning uses a new
record kind or version. `knowledge-context-assessment/v1` and
`agent-knowledge-consumption-receipt/v1` are sibling evidence records, not
implicit upgrades to an existing packet. Legacy adapters MUST preserve unknown values rather
than infer task roles, phase, normativity, overrideability, or derivation.

Checks begin report-only. Promotion to enforcement requires repeated accepted
evidence, false-positive review, named owner authority, migration and rollback,
and separate lifecycle acceptance.

## Stop Conditions

Stop material use or quarantine when source identity, freshness, applicability,
authority policy, derivation lineage, material conflict, safety/privacy,
Projection digest, consumer binding, budget accounting, ownership, or
publication base cannot be verified.

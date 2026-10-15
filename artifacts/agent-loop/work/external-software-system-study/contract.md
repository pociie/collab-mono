# External Software System Study Contract

## Purpose

This report-only contract composes existing Loop Architecture Components and
Agent Loops into an executable study preparation. It supports real Agent-to-Agent
communication, bounded source writing, independent validation, in-flight
requirement changes, rich semantic representations, detailed PDF report
production, evidence-governed Skill and tool evolution, and per-resource
settlement without assigning semantic ownership to a provider runtime.

`authorityEffect: none`

## Composition Boundary

The operation contains two semantic compositions and three runtime scopes.

```text
Framework control composition
  -> framework assignments
  -> digest-bound control and observation bridge
Study Subject composition
  -> team assignments
  -> individual assignments
```

- Framework Agents select, observe, coordinate, adapt, and reconcile. They do
  not author or accept study evidence.
- Team Agents own one shared study objective, member coordination, knowledge
  modeling, lossless synthesis, and Team-level validation.
- Individual Agents own one atomic responsibility-domain objective, its exact
  output path, direct dependency messages, local validation, and settlement.
- One runtime assignment has exactly one `framework`, `team`, or `individual`
  scope. Reusing a profile creates a new assignment; it does not merge scopes.

The Study Subject uses the reusable v3 Architecture and v3 Swarm. Framework
control uses its separate v1 Architecture and v1 Swarm and is never counted as
a Subject contribution. A conditional capability-evolution Architecture and
Swarm may be selected only after an observed Skill or Tool gap has an exact
changed fingerprint; its work remains outside study authorship and cannot
mutate an active assignment in place.

The native Working Memory Loop is a required preparation dependency, not a new
study role. Its preparation curator produces one metadata-only binding and its
independent validator checks the boundary before any study assignment enters
cold start. Context/tool/memory admission, the canonical session ledger,
handoff/resume, successor activation, runtime evidence, and convergence retain
their own native owners; this package consumes their refs and digests.

## Cold-Start Boundary

Before its first material read, message, or write, every selected Agent must
receive an `agent-runtime-cold-start-set/v1` entry containing:

- request, objective, requirement, plan, phase, and source revisions;
- six-mode route, work-pattern, topology-requirement, Architecture, Swarm, and
  coordination-policy refs;
- exact profile and, for a Subject, Agency and Persona refs;
- role-scoped Knowledge Projection, Working Memory view, and prompt contract;
- runtime-adapter capability and lifecycle readiness;
- parent, Team, validator, output, budget, retry, stop, and settlement refs;
- placement, expected Git HEAD/tree, read paths, exact write paths, preflight,
  and atomic claim for a writer;
- unread-message and predecessor readiness state; and
- an instruction-execution-admission disposition.

A missing fact returns `require_context`. A stale, conflicting, wrong-origin,
or unacknowledged fact returns `not_admitted`. A valid preparation remains a
candidate; it does not grant effect, acceptance, or publication authority.

## Evidence, Method, And Learning Boundary

Every study run binds one `study-evidence-method-catalog/v1` before advanced
domain assignment. It records exact source identities and evidence roles,
source-family correlation, admitted uses, limitations, analysis methods,
prerequisite learning outcomes, domain questions, execution rounds,
explanation depth, and validation rules.

Reconstructed source, explanatory repositories, videos, companion articles,
official contracts, language/framework references, and runtime observations are
different evidence classes. A video and its same-author companion article are
one provenance family. Multiple analyses derived from one source-map lineage do
not count as independent corroboration. Video metadata and published chapters
may guide navigation; spoken detail requires an admitted timestamped transcript,
and an implementation claim additionally requires an exact version-bound code
anchor.

The demand planner assesses prerequisite outcomes for TypeScript/Node, async
iteration, React/terminal rendering, streaming/tool use, reverse-engineering
evidence, and agent/context/security concepts. A material learner gap creates a
bounded preparatory task or holds the affected domain. It cannot be hidden by
assigning an advanced specialist and adding unexplained terminology later.

Deep analysis is a causal contract, not a volume target. Every accepted domain
packet includes the concern and prerequisite recap; an observable trace with
exact anchors and data shapes; state, capability, authority, persistence, and
lifecycle ownership; invariants, alternatives, and separately evidenced
rationale; negative paths, failure, recovery, performance, and security;
counterevidence, version limits, internal conflicts, and unknowns; and an
explain-back question. Static presence, public contract, runtime behavior,
design intent, and quantitative performance remain separate claim kinds.

## Report Authorship And PDF Boundary

Every report-producing run binds one validated
`study-report-production-profile/v1` before outline work. The profile fixes the
readers, prerequisites, reader questions, completion outcomes, canonical
manuscript format, mandatory sections, chapter contract, claim/evidence and
source-visibility policies, editorial revision budget, render profile,
validation ladder, continuity checkpoints, privacy, and early-completion
prohibitions.

The report roles remain separate:

- the semantic-source writer owns the brief, accepted outline, one mutable
  accessible HTML manuscript, and bounded editorial repair;
- the PDF production operator owns only deterministic materialization and its
  render receipt;
- the report validator owns independent manuscript fidelity and actual-PDF
  semantic, visual, accessibility, font, link, metadata, and privacy findings;
- the frozen-candidate validator, acceptance owner, publication owner, and
  settlement owner remain separate downstream responsibilities.

The accessible HTML is canonical semantic source. The PDF is a derived
distribution candidate and never replaces the claim ledger, source evidence,
or manuscript. The renderer must bind exact manuscript, profile, stylesheet,
asset, font, repository, runtime, browser, locale, timezone, and output hashes;
block unbound network fetches; use one page-margin source; and preserve
searchable text, tags, outline, links, code, tables, diagrams, and Unicode.

HTML `innerText` is a source projection, not PDF text extraction. Completion
requires qualified extraction and inspection of the actual PDF plus independent
review of actual rendered pages. Tagged output is not a PDF/UA claim. PDF/A is
optional and holds at cold start until its converter, ICC profile, fonts, and
veraPDF profile are qualified. PDF/A and PDF/UA remain separate properties.

The detailed authoring, expression, page, validation, continuity, and
publication protocol is in
[`references/deep-technical-study-report-and-pdf-operation.md`](references/deep-technical-study-report-and-pdf-operation.md).

## Study-Time Skill And Tool Evolution Boundary

Study-time RSI begins only from a material observed capability gap. The
affected node checkpoints its valid output and fingerprint while unrelated
ready nodes continue. The conditional capability-evolution Team then uses the
native reusable-artifact lifecycle in this order:

```text
exact gap + inventory digest
  -> reuse_as_is | compose_existing | improve_existing
  -> residual capability-gap record
  -> optional external qualification or local wrapping
  -> optional Skill or deterministic Tool candidate
  -> frozen candidate + independent validation
  -> separate native-owner lifecycle decision
  -> successor checkpoint admission or retained gap
```

Skill candidates represent repeatable bounded instruction procedures. Tool
candidates represent repeated mechanical operations with deterministic inputs,
outputs, failures, idempotency, security, recovery, and tests. Least-capability
Tool binding uses the native tool-capability-resolution owner without invoking
the Tool. An external candidate is qualified from current owner evidence
without installation, connection, authentication, or execution.

An active Agent cannot rewrite its own instruction bundle, Tool set,
validator, or lifecycle policy. Availability, registry presence, format
validity, qualification, a passing checker, or one successful use grants no
adoption or promotion. An accepted capability enters only through a
predecessor-preserving successor at a safe checkpoint, with fresh cold-start
admission and downstream invalidation. Every candidate, binding, validation,
runtime handle, file, message, and retained resource receives a terminal
settlement disposition.

## Runtime Memory And Persistence Boundary

The study package owns study semantic payloads only. It does not define a
second memory model, session ledger, handoff protocol, successor state machine,
or runtime-bundle manifest. The runtime boundary is composed from these native
owners:

| Concern                          | Native owner                                                                   | Consumed evidence                                                             |
| -------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| objective-scoped memory metadata | `execution-preparation/working-memory/`                                        | validated `working-memory-binding/v1` ref and digest                          |
| context/tool/memory admission    | `spec/ai-execution-envelope/`                                                  | per-consumer `context-tool-memory-binding/v1` ref and digest                  |
| session facts and recovery       | `work/session-handoff-resume/`                                                 | canonical session/event/checkpoint refs; JSON and Markdown remain projections |
| cross-subject meaning transfer   | `meta/requirement-context-handoff/`                                            | immutable capsule/output ref plus receiver semantic acknowledgement           |
| immutable generated evidence     | `spec/runtime-artifact-bundle/`                                                | `runtime-artifact-bundle/v1` ref and settlement state                         |
| successor and convergence        | `work/successor-activation/` and `observation/post-completion-reconciliation/` | successor, convergence, and per-resource settlement receipts                  |

One worktree has one canonical active `.collab/memory` root. Each study run
binds one `working-memory-binding/v1` containing the objective revision, source
namespace, session cursor, five distinct memory-class refs, checkpoints,
retention, expiry, invalidation, and a canonical digest. Before dispatch, every
selected assignment receives its own report-only
`context-tool-memory-binding/v1`; the tracked example is the preparation
controller's candidate, not a substitute for the per-assignment binding.

| Memory class | Study use                                                                                        | Must remain separate from                   |
| ------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| working      | current frontier, assignments, claims, budgets, unread messages, and active requirement bindings | accepted knowledge and durable evidence     |
| episodic     | append-only event, exchange, observation, receipt, and decision chronology                       | current authority or completion state       |
| semantic     | accepted source, claim, domain-model, conflict, and unknown refs                                 | mutable runtime state and raw source bodies |
| procedural   | selected Loop, Skill, Architecture, Swarm, policy, and validation refs                           | prompt bodies and provider commands         |
| recovery     | checkpoint, held edge, unsettled resource, wake condition, and replay-safe boundary refs         | archives as active fallbacks                |

Mutable assignments, cursors, claims, provider locators, callbacks, retry state,
prompt material, transcripts, and private reasoning stay under the active
runtime root and are not tracked. Sanitized immutable results go under
`.collab/artifacts/<work-id>/<run-id>/`. Reusable contracts remain under
`artifacts/**`. `.collab/archive/**` is evidence-only preservation and never an
active root. `.collab/memory/shared/**` may contain only sanitized portable
projections after the workspace-memory publication checks; it cannot be copied
into a peer active namespace or treated as runtime, recovery, approval, or
acceptance authority.

Inventory is metadata-first. Cross-worktree discovery preserves source
namespaces, collisions, and every divergent digest variant; it never merges
peer memory. Agents exchange immutable capsules or output handoffs and semantic
acknowledgements, never another Agent's partial working memory. A requirement,
objective, cursor, namespace, sensitivity,
retention, checkpoint, or source-digest change invalidates the binding. A
successor gets a fresh binding or validated successor cursor while its
predecessor remains immutable. Unaffected lanes may continue only with their
still-valid view and must revalidate before entering successor fan-in.

Memory presence, recency, a checkpoint, provider status, Git state, or an
artifact path proves neither completion nor current truth. Completion and
settlement still require their separate native receipts. The canonical
`.collab/memory/session.db` facts cannot be mutated by editing JSON or Markdown
projections, and lease expiry never transfers ownership automatically.

## Communication Boundary

Communication uses the selected Agent Coordination Policy and immutable
artifact refs. Supported exchange kinds are assignment, question, reply,
handoff, result, validation, observation, requirement revision, escalation,
hold, resume, acknowledgement, and settlement.

Every message binds one sender assignment, exactly one recipient assignment,
objective and requirement revisions, semantic context, payload digest,
dependency/fan-in refs, lifecycle state, privacy, and `authorityEffect: none`.
Channel policy owns multi-recipient fan-out. A transport acknowledgement proves
only delivery observation. Semantic alignment, owner acceptance, application,
verification, and accepted-outcome join remain separate receipts.

Critical results must be materialized as immutable artifacts. They cannot live
only in a transient message. `worker_done` or an equivalent provider event is a
lifecycle observation, not a semantic message kind or acceptance decision.

Domain Agents communicate directly when one packet depends on another. Typed
questions, exact anchors, counterexamples, conflicts, and dependency results are
sent between the owning assignments; the coordinator does not simulate both
sides. Independent validators receive frozen candidates and may reject or hold
them but do not repair the author's packet.

## Rich Semantic Payloads

One `agent-semantic-payload/v1` may carry several representations of the same
semantic core:

- canonical structured JSON;
- Markdown or plain-text explanation;
- schema-bound table;
- graph or diagram source plus rendered view;
- exact-revision code anchors;
- digest-bound diff or patch;
- sanitized image or capture with alt text; and
- validation receipts linked as evidence, not meaning.

The semantic core has one representation-independent digest. Every
representation has its own byte/content digest and declares whether it is
canonical, equivalent, partial, evidence, a change set, an accessibility
fallback, or validation. Lossy and partial views list omissions and limitations.
Rendered diagrams and images cannot be canonical; their source representation
and text/table fallback remain linked.

Format selection is recipient-specific. It binds an exact capability profile,
accepted and preferred kinds, size limit, private accessibility-profile ref,
selected representations, and fallback. No common format or missing mandatory
fallback returns `require_context` or `unsupported`; it never silently truncates
constraints, conflicts, unknowns, dissent, or stop conditions.

## Read And Write Boundary

All selected Agents may read their admitted projection. A writer starts only
after exact ownership, preflight, atomic claim, and effect authority are
verified. Output roots are disjoint:

```text
framework/<assignment-id>/**
teams/<team-id>/coordination/<assignment-id>/**
teams/<team-id>/synthesis/<assignment-id>/**
teams/<team-id>/report/<assignment-id>/**
individuals/<assignment-id>/**
validation/<assignment-id>/**
capability-evolution/<assignment-id>/**
settlement/**
```

The Team synthesizer is the only study-content fan-in writer. The Framework
controller is the only control fan-in writer. Validators write separate reports
and do not repair candidates. The report writer is the only mutable manuscript
writer; the PDF operator writes only production outputs. Capability-evolution
writers may write only their exact candidate roots and cannot change active
study artifacts. Shared indexes, Git refs, integration state, and publication
remain serialized with their named owners.

## In-Flight Requirement Change

An added requirement is related to the current objective before work changes.
Unless the requester explicitly replaces and supersedes the objective, classify
it as `continuation`, `constraint_refinement`, or `correction` and create a
successor revision. Preserve the predecessor.

Use Active Work Change Impact, Work Change Propagation, Requirement Context
Handoff, Workflow frontier resolution, and fresh admission in that order:

1. checkpoint affected owners and preserve their outputs;
2. derive `continue`, `rebind_context`, `replan`, `require_admission`,
   `revalidate`, `supersede`, or `hold` per work item;
3. hold affected nodes and transitive dependent fan-in only;
4. retain unrelated nodes in the independent ready frontier;
5. deliver the successor to affected assignments and obtain semantic alignment;
6. require separate owner acceptance, application, verification, and
   accepted-outcome joins; and
7. resume only from a changed execution fingerprint.

A normal question, reply, clarification, or HITL response does not replace the
outer objective. HITL pauses only the decision-dependent edge unless evidence
shows a shared global precondition. An unchanged blocker does not create an
equivalent message, retry, Task, or Agent.

## Runtime Adapter Boundary

The default runtime policy denies provider-specific operations to ordinary
Framework, Team, and Individual Agents. One selected
`study-runtime-adapter-operator` assignment may apply exact admitted operations
and return normalized receipts.

An Orca-bound instance is the explicit exception requested for this composition.
It must be a separate assignment with exact activation, capability receipt,
target scope, allowed operation classes, expiry, attempt budget, read-back,
recovery, and settlement. It cannot author study content, modify semantic
messages, validate outputs, infer completion, or add an Orca Skill under
`artifacts/loop-architecture/**`. When not selected, it remains an inventoried
`not_selected` candidate and contributes no member, capacity, or execution
evidence.

The prepared default example selects the already-supported `codex_subagent`
surface as an adapter. Runtime transport does not change the internal contracts.

## Coverage And Completion

The coverage matrix must account exactly once for every Component at the bound
Loop Architecture revision and must also bind the default Composition,
progressive research, prompt/context preparation, communication, shared-write
coordination, observability, successor handling, validation, and settlement.
Each row is `active`, `coverage_or_control_only`, or `not_applicable` with a
reason, owner, role, trigger, input/output, validation, fallback, and settlement.

Completion requires:

- all selected Agents cold-started at the current revision;
- one validated Working Memory binding and one admitted memory view for every
  selected assignment;
- one per-assignment context/tool/memory binding at dispatch, plus canonical
  session, checkpoint, handoff, runtime-bundle, and convergence refs where the
  corresponding lifecycle boundary is reached;
- one revision-current evidence/method catalog and prerequisite disposition for
  every activated advanced domain;
- required messages delivered and separately aligned or dispositioned;
- every writer claim and artifact settled;
- domain packets independently reviewed;
- every published causal edge version-bound and every material conflict or
  unknown preserved;
- one frozen synthesis independently verified;
- one revision-current report production profile and accepted outline;
- every mandatory chapter and reader question terminal, with blocking claims
  resolved, excluded, or held rather than hidden;
- one frozen canonical manuscript and one digest-joined PDF candidate;
- deterministic render evidence plus qualified actual-PDF text, structure,
  link, font, metadata, privacy, visual, and accessibility inspection;
- independent report validation with limitations preserved;
- every activated Skill or Tool evolution candidate independently validated,
  adopted only through a successor checkpoint, or settled as rejected, held,
  deferred, or not selected;
- complete Component coverage and independent framework conformance; and
- distinct completion, acceptance, publication, phase-transition, and resource
  settlement decisions.

No file presence, process exit, runtime duration, checker pass, or Agent
agreement supplies semantic truth, report completion, lifecycle promotion, or
acceptance.

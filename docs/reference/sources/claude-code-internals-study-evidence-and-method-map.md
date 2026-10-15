# Claude Code Internals Study Evidence And Method Map

## Knowledge Identity

- Knowledge ID: `knowledge:source:claude-code-internals-study-evidence-method-map`
- Knowledge type: `source-analysis`
- Status: `draft`
- Scope: evidence families, analysis methods, prerequisite knowledge, deep-study
  domains, and explanation quality for the Claude Code internals study
- Owner: `claude-code-internals study evidence owner; publication owner unassigned`
- Last reviewed: `2026-09-22`
- Review cadence: `on source, method, prerequisite, requirement, or learner-profile change`
- Content revision: `collab-mono@1bf67e8ca1b9806dce130796bc772c1d9a01a4e2; requirement:claude-code-internals-study:5`
- Refresh trigger: source SHA, video or article body, official contract, learner
  profile, or requirement revision change
- Requirement revision: `requirement:claude-code-internals-study:5`
- Machine-readable catalog:
  `artifacts/agent-loop/work/external-software-system-study/examples/claude-code-internals-study.evidence-method-catalog.example.json`

## Summary

The study is not a guided reading of one repository. It is a version-bound
reverse-engineering study that separates reconstructed implementation evidence,
secondary explanations, public contracts, runtime observations, and design
inference. Every detailed explanation must show how a claim was obtained, what
version it applies to, which boundary it crosses, what contradicts it, and what
remains unknown.

Two teaching videos and their companion articles are admitted as topic maps and
method examples. They are not substitutes for exact source anchors. The video
and article from one author form one provenance family, and several projects
derived from the same npm source-map lineage do not become independent evidence
merely because several authors repeat the result.

## Scope And Applicability

Included:

- exact-SHA static analysis of the reconstructed source and explainer;
- review of the two requested videos, their chapter maps, and companion
  articles;
- public language, framework, streaming, and tool-use references needed to
  learn the mechanisms;
- extraction and critique of the analysis methods used by the teaching
  materials;
- prerequisite assessment, domain questions, cross-domain modeling,
  counterevidence, and layered explanation.

Excluded unless separately admitted:

- treating reconstructed code as an official or complete Claude Code release;
- copying large source bodies, system prompts, binary strings, transcripts, or
  intercepted payloads into tracked artifacts;
- using a secondary explanation as proof of implementation or author intent;
- claiming current-product behavior from the `2.1.88` snapshot;
- unsafe binary execution, authenticated interception, publication, or legal
  conclusions.

## Composition Purpose

This map lets the demand planner select competency questions, lets the Team
coordinator compose capability-distinct domain lanes, and lets validators apply
the same evidence ceiling. It does not preselect a fixed number of workers. A
study run projects only the domains required by its accepted questions and
learner gaps.

The map is also the revision-5 successor input. Earlier runtime assignments and
messages remain historical. A newly loaded Agent receives this catalog during
cold start; an already running Agent receives a typed requirement-revision
message and is rebound only when its domain or dependent fan-in is affected.

## Projection Binding

- Local operating-model revision:
  `collab-mono@1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`
- Reconstructed-source revision:
  `2ca5ddabfed5f220812ea11f029eda03b21bc4c1`
- Explainer revision:
  `f4d6505ed9162a0ee6be089190f74c419ecacb19`
- Observation date for mutable web sources: `2026-09-22`
- Authority effect: `none`
- Projection rule: a claim must carry its own product version, source family,
  exact locator, derivation, and invalidation trigger. A branch URL or page
  date alone is not a stable implementation anchor.

## Source Inventory

| Source                                                                                                                                                                                                                                   | Evidence role                                    | Admitted use                                                                  | Principal limit                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [`stupidhumans/claude-code-source-code@2ca5ddab`](https://github.com/stupidhumans/claude-code-source-code/tree/2ca5ddabfed5f220812ea11f029eda03b21bc4c1)                                                                                 | unofficial reconstructed implementation snapshot | exact-file static observations, call chains, inventory, counterexamples       | incomplete, source-map provenance not independently reproduced, no root open-source license, not current product truth |
| [`Windy3f3f3f3f/how-claude-code-works@f4d6505e`](https://github.com/Windy3f3f3f3f/how-claude-code-works/tree/f4d6505ed9162a0ee6be089190f74c419ecacb19)                                                                                   | secondary reverse-engineering explanation        | domain discovery, diagrams, candidate claims, method critique                 | mixed versions and evidence classes; sparse commit-bound claim locators; correlated with reconstructed-source lineage  |
| [Async-generator video](https://www.youtube.com/watch?v=3ZnBDXQQN_E)                                                                                                                                                                     | teaching and method example                      | published chapter map, learning sequence, candidate claims                    | full timestamped transcript not admitted; spoken detail cannot be quoted or attributed beyond captured evidence        |
| [Async-generator companion article](https://productengineer.info/community/articles/ko/claude-code-async-generator)                                                                                                                      | same-author secondary explanation                | pseudocode, query-loop teaching model, candidate rationale                    | not a transcript; implementation and performance claims require separate anchors                                       |
| [React/Enter-flow video](https://www.youtube.com/watch?v=W83jWFwEnTU)                                                                                                                                                                    | teaching and method example                      | published chapter map, React/Ink learning sequence, vertical-trace hypothesis | automatic captions are navigation evidence, not identifier or implementation authority                                 |
| [React/Enter-flow companion article](https://productengineer.info/community/articles/ko/claude-code-react-app)                                                                                                                           | same-author secondary explanation                | component map, prompt-submit trace, renderer hypothesis                       | not independent from the video; version and source anchors must be reconstructed                                       |
| [Anthropic tool-use contract](https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works)                                                                                                                          | current public owner contract                    | client/server tool boundary and message protocol comparison                   | does not reveal the private Claude Code call graph                                                                     |
| [Anthropic streaming contract](https://platform.claude.com/docs/en/build-with-claude/streaming)                                                                                                                                          | current public owner contract                    | SSE event vocabulary and public streaming semantics                           | may postdate the snapshot and does not prove UI wiring                                                                 |
| [MDN async generators](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function*) and [`for await...of`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of) | language contracts                               | producer/consumer, `await`, `yield`, cleanup, and early-exit semantics        | language semantics do not prove project design intent or end-to-end network backpressure                               |
| [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) and [Node event loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)                                                       | language/runtime prerequisites                   | module, type, event-loop, and asynchronous-runtime reading foundations        | public guides do not prove the snapshot's Bun/Node scheduling or wiring                                                |
| [ECMA-426 source maps](https://tc39.es/ecma426/) and [Bun bundler](https://bun.sh/docs/bundler)                                                                                                                                          | reconstruction/build prerequisites               | source-map format, bundling, tree-shaking, and reconstruction questions       | standards and current tool docs do not establish the actual package chain of custody                                   |
| [React render and commit](https://react.dev/learn/render-and-commit) and [Ink](https://github.com/vadimdemedes/ink)                                                                                                                      | framework contracts                              | state/render mental model and terminal renderer comparison                    | public framework behavior does not prove the snapshot's custom renderer lineage or scheduling                          |
| [Yoga layout](https://www.yogalayout.dev/docs/about-yoga)                                                                                                                                                                                | framework prerequisite                           | separate flex-layout responsibility from reconciliation and terminal output   | the layout contract does not prove the snapshot's renderer integration                                                 |
| [Google technical writing](https://developers.google.com/tech-writing/one/documents) and [W3C CSS Paged Media](https://www.w3.org/TR/css-page-3/)                                                                                        | report design and paged-rendering prerequisites  | reader/purpose structure, navigation, page size, margins, and break design    | writing/specification guidance does not prove report facts or renderer conformance                                     |
| [Playwright `page.pdf`](https://playwright.dev/docs/api/class-page#page-pdf)                                                                                                                                                             | renderer API contract                            | bind tagged/outlined HTML-to-PDF options and renderer-version receipts        | successful rendering does not prove accessibility, PDF/UA, PDF/A, or factual correctness                               |
| [W3C PDF techniques](https://www.w3.org/WAI/WCAG22/Techniques/pdf/) and [PDF Association accessibility overview](https://pdfa.org/resource/pdf-accessibility-overview/)                                                                  | accessibility prerequisites                      | design source/PDF checks and state the PDF/UA evidence ceiling                | technique use or an overview is not a conformance or assistive-technology receipt                                      |
| [veraPDF validation](https://docs.verapdf.org/validation/)                                                                                                                                                                               | archival-validation prerequisite                 | select a PDF/A profile and preserve machine-readable validation evidence      | a validator pass does not prove content correctness, accessibility, or reader usability                                |

The requested `Windy3f3f3f3f` URL is valid. No owner-name correction is needed.

### Video observation ceiling

The first video is 39:27 and exposes chapters for overall architecture,
`queryLoop` pseudocode, generators, the async-generator rationale, source
walkthrough, and one output-delta path. The second is 45:09 and exposes chapters
for architecture, Ink rendering, the React rationale, source layout, and the
Enter-to-output path. Metadata and chapters are admitted. A companion article
is a separate mutable page from the same author, not a transcript or an
independent corroboration.

## What The Teaching Materials Actually Do

Both requested explanations use a useful progression:

1. draw a small layer map;
2. select a visible user event;
3. trace callbacks, state, and asynchronous boundaries;
4. reduce the central mechanism to pseudocode;
5. teach the underlying language or framework primitive;
6. return to selected source locations;
7. generalize the mechanism into a product-engineering lesson.

This is a strong teaching method, but the final generalization frequently has
a higher evidence burden than the source walkthrough. The study therefore
retains the progression while adding version locks, atomic claims,
counterexamples, negative paths, and independent validation.

## Analysis Method Catalog

### Provenance and version lock

Resolve repository identity, SHA, product version, source-map or package
lineage, observation time, feature flags, platform, rights boundary, and
freshness. Keep four version lanes separate: reconstructed snapshot, explainer
chapter evidence, dated runtime observation, and current public contract.

### Atomic claim and source-family triangulation

Split slogans into statements small enough to verify. “Claude Code is a React
app,” for example, becomes at least: the interactive UI imports React, non-UI
paths are plain TypeScript, and a particular callback is a boundary. Label each
claim as `implementation_observation`, `public_contract`,
`runtime_observation`, `secondary_explanation`, `inference`, or `unknown`.
Group correlated sources before counting independent support.

Recommended ledger fields are:

```text
claimId, atomicStatement, claimKind, subjectVersion, featureFlags, platform,
sourceRefs, independenceGroup, exactLocator, digest, collectedAt, derivation,
validationMethod, counterEvidenceRefs, status, claimCeiling, validator,
invalidationTriggers
```

### User-event vertical trace

Start with one observable event such as Enter, a tool-use block, abort, or
resume. Trace definition and call sites, data shapes, asynchronous edges,
state ownership, effect boundaries, recovery, and terminal output. A file name
near another file is not a call edge. A diagram must map every edge back to an
exact anchor or retain it as a hypothesis.

### Async control-flow reconstruction

Model producer and consumer separately. Mark `await`, `yield`, `for await`,
queue/drain, cancellation, stop, recovery, and reinjection edges. Distinguish
raw transport events, SDK normalization, domain messages, UI projection, and
rendering. Compare callback, promise, event-emitter, stream, and manual iterator
alternatives before asserting why an async generator was selected.

### Domain, invariant, and failure-mode analysis

For each domain, identify owned state, inputs, outputs, invariants, capability
and authority checks, failure paths, recovery, resource settlement, and
cross-domain contracts. Test alternate entry paths such as interactive, SDK,
headless, resume, background, and subagent paths. Do not turn a directory name
or an educational layer diagram into an official domain boundary.

### Progressive explanation and explain-back

Every accepted subject is explained through six depths:

1. mental model and why the concern matters;
2. one observable end-to-end trace;
3. exact code mechanism and data shapes;
4. invariants, rationale evidence, and alternatives;
5. failure, recovery, performance, and security consequences;
6. version limits, conflicts, counterexamples, and unknowns.

The learner then reconstructs the mechanism or predicts an alternate/failure
case. Vocabulary recall alone is not understanding evidence.

### Evidence-led report and PDF validation

Bind the intended reader, decisions, learning outcomes, scope, and claim ceiling
before outlining. Organize the report around questions and end-to-end causal
traces, then connect each material statement to a claim-ledger entry, source
family, exact locator, version, counterevidence, and limitation. Freeze the
manuscript before rendering. Validate source HTML semantics and the actual PDF
as different artifacts: text extraction/searchability, links, metadata, fonts,
page breaks, overflow, code/table legibility, representative page rendering,
and reader tasks require PDF-side evidence. PDF/UA, PDF/A, WCAG, archival, or
assistive-technology claims remain unavailable until their selected validators
and human checks produce exact receipts.

## Prerequisite Learning Map

| Prerequisite                         | Required outcomes                                                                                              | Readiness check                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| TypeScript and Node runtime          | follow modules/types, event loop, streams, process and terminal lifecycle                                      | trace one import-to-runtime-owner path and classify sync/async edges                  |
| JavaScript async iteration           | distinguish iterator/async iterator, `await`, `yield`, `for await`, early exit, and cancellation               | annotate one query-loop turn and compare callbacks/promises/generators                |
| React and terminal rendering         | distinguish state, render, commit, reconciler, host renderer, layout, screen buffer, ANSI/terminal effect      | explain React vs Ink/custom renderer vs terminal responsibilities                     |
| Claude streaming and tool use        | reconstruct content blocks, deltas, stop reasons, tool-use/result join, and client/server execution            | rebuild one tool round trip without skipping normalization                            |
| reverse-engineering evidence         | distinguish observation, correlation, inference, intent, absence, and version drift                            | grade an atomic claim and find counterevidence                                        |
| agent systems, context, and security | model context assembly, compaction, tools, permissions, subagents, recovery, and settlement                    | walk a failure/threat scenario across ownership boundaries                            |
| technical report and PDF literacy    | design for reader tasks; distinguish semantic source, renderer, actual PDF, accessibility, and archival checks | map one reader task to sections and separate render success from conformance evidence |

The demand planner assesses these outcomes before assigning advanced domain
work. A gap may create a preparatory learning task; it must not be hidden by
adding more explanation after the domain analysis has already failed.

## Deep-Study Domain Map

| Domain                          | Central questions                                                                                                                                                         | Required evidence products                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| provenance and build            | What was reconstructed, from which artifact, with which missing feature-gated modules and stubs? What can be quoted or redistributed?                                     | source manifest, missing-module map, reconstruction and rights boundary                                                    |
| bootstrap and composition       | Which entrypoint constructs interactive, print, resume, or headless execution? Where are services configured and torn down?                                               | bootstrap call graph, composition map, lifecycle model                                                                     |
| terminal UI                     | How does Enter reach `onSubmit`/`onQuery`, and how do normalized updates reach the custom Ink/React rendering path?                                                       | Enter-to-render sequence, state-owner table, renderer and terminal failure matrix                                          |
| agent loop and streaming        | What constitutes a user answer, model turn, and loop iteration? Which continue/stop/abort/recovery paths exist?                                                           | state machine, event-transition table, cancellation/recovery map, alternative analysis                                     |
| tool dispatch                   | How are tools filtered, validated, queued, run concurrently, normalized, and reinjected by tool-use ID?                                                                   | registry map, queue/drain sequence, effect/result contract                                                                 |
| permission and security         | Which layers decide allow/deny/ask/sandbox, and how are UI guards separated from effect authorization?                                                                    | precedence table, threat model, denial/recovery trace                                                                      |
| context, memory, and recovery   | What enters context, what is compacted, what persists, and how are stale resume inputs rejected?                                                                          | context assembly, token/compaction model, persistence/recovery boundary                                                    |
| tasks and multi-agent operation | How do tasks, subagents, teams, background work, messages, cancellation, ownership, and settlement differ?                                                                | taxonomy, handoff/ownership model, completion/settlement matrix                                                            |
| cross-domain synthesis          | Can one prompt-to-settled-result explanation preserve data, control, authority, lifecycle, and persistence boundaries?                                                    | causal system model, validated claim ledger, layered guide, unresolved backlog                                             |
| technical report and PDF        | Can the validated study become a detailed navigable report whose actual PDF preserves meaning, traceability, readability, and only evidence-supported conformance claims? | report profile, manuscript, accessible HTML, PDF, render receipt, actual-PDF checks, reader validation, final verification |

## Known Claims Requiring Deliberate Rechecking

The fixed `2.1.88` snapshot supports public/private async generators, a
`while (true)` query loop, multiple continuation paths, streaming tool queues,
separate REPL and SDK consumers, result draining, and explicit abort cleanup.
It does not support collapsing the mechanism into “`stop_reason === tool_use`
alone decides continuation,” “raw SSE goes directly to React,” or “abort is
only natural generator termination.”

The React/Enter explanation correctly motivates a UI trace, but these candidate
claims remain version-bound or inferential:

- “the whole product is a React app” must be split into UI and non-UI claims;
- current snapshot code contains a substantial `src/ink/**` renderer, so
  “it merely uses upstream Ink” needs lineage analysis;
- an explicit 16 ms constant and throttled renderer do not by themselves prove
  that React automatic batching causes 60 fps behavior;
- the `2.1.88` tree has `Messages`, `VirtualMessageList`, and `ScrollBox` but no
  `Static.tsx`, so a `Static` scrollback explanation is a mixed-version model
  until its source revision is found;
- “nine guards” versus seven enumerated guards is an internal inconsistency;
  the total-count claim stays held while each branch is checked separately.

Async-generator suitability is a plausible design rationale, not proof that it
was the only possible implementation or the actual author's sole reason.
Local iterator pull behavior does not prove that backpressure pauses SDK
buffers, network transport, or server-side model generation. Performance and
latency claims require a pinned executable, trace protocol, and raw results.

## Execution Rounds And Direct Agent Exchange

The run has dependencies but is not a single sequential role simulation.

1. **Foundation and source assurance** runs source identity, learner
   prerequisite, domain demand, and method planning as independent lanes.
2. **Domain trace and model** runs capability-matched domain Agents in parallel.
   They send direct questions, code anchors, counterexamples, and dependency
   results to named peers through typed messages.
3. **Adversarial cross-validation** gives frozen packets to independent
   validators, who test alternative entry paths, internal inconsistency,
   source-family correlation, version drift, failure cases, and counterexamples.
4. **Pedagogical synthesis and explain-back** fans in only settled compatible
   packets and tests the layered explanation against learner reconstruction.

Framework Agents coordinate revision, frontier, runtime adapter, observation,
and settlement. Team Agents own demand, membership, knowledge-model curation,
and synthesis. Individual Agents own bounded domain claims or independent
validation. Provider transport, including the separately inventoried Orca
exception, does not own meaning and stays inactive unless explicitly selected.

## Knowledge Claims

- `claim:study-method:source-count-is-not-independence`: agreement among
  derivatives of one source-map lineage is correlated support, not independent
  corroboration.
- `claim:study-method:video-is-a-method-map`: the requested videos are useful
  for pedagogy and candidate traces; implementation adoption requires exact
  source anchors and version applicability.
- `claim:study-method:runtime-is-separate`: static implementation, public
  contract, runtime behavior, design intent, and quantitative performance use
  different validation methods.
- `claim:study-method:deep-analysis-is-causal`: a detailed inventory is not a
  deep explanation until control, data, state, authority, persistence, failure,
  recovery, and alternatives are connected.
- `claim:study-method:learning-readiness-is-input`: prerequisite gaps change
  domain assignment and study sequencing and are not merely an appendix.

## Sources And Provenance

The source and explainer repository SHAs were observed through Git on
`2026-09-22`. Video identity, duration, publication timestamps, descriptions,
and chapter anchors were observed from YouTube metadata. Companion articles
were read as mutable same-author secondary sources. Official, MDN, React, and
Ink pages supply public contracts only. Exact file permalinks belong in each
run's claim ledger rather than being inferred from this overview.

No external repository code was executed. No authenticated account, binary
interception, private prompt, raw transcript, or provider UI was used.

## Reusable Knowledge Inputs

- [Claude Code internals source baseline](claude-code-internals-study-source-baseline.md)
- [Claude Code internals study operation](../operations/claude-code-internals-study-operation.md)
- `artifacts/agent-loop/work/external-software-system-study/`
- `artifacts/agent-loop/work/progressive-knowledge-research/`
- `artifacts/knowledge/ai/prompt-design-and-quality-engineering.md`

## Selection And Transformation

Source descriptions are reduced to metadata, locators, small claim statements,
and limitations. Teaching diagrams become hypotheses until their edges are
anchored. Compound slogans become atomic claims. Same-lineage sources are
grouped. Exact source bodies and transcript text are excluded. Mutable web
pages retain observation dates and refresh triggers.

## Verification Record

- exact Git SHAs resolved for both repositories;
- source inventory, package version claim, missing-module warning, and license
  absence checked at the reconstructed snapshot;
- explainer chapter structure, mixed evidence vintages, and sparse fixed-SHA
  anchors checked at its pinned revision;
- requested video metadata and chapters inspected separately;
- the two video lanes exchanged and reconciled version, provenance,
  renderer/stream boundary, internal inconsistency, and claim-class rules;
- machine-readable schema and readiness validation remain required before the
  prepared candidate is considered internally consistent.

Verification does not accept factual claims, rights, publication, or runtime
activation.

## Evaluation And Feedback

Evaluate the study with claim traceability, causal completeness, version
discipline, counterexample quality, source-family independence, learner
explain-back, and unresolved-risk visibility. Feedback that changes scope,
evidence, depth, learner assumptions, or validation creates a successor
requirement and reopens only affected domains and fan-in.

## Execution-context Boundary

Runtime cursors, prompts, messages, raw captures, private reasoning, tool
handles, and credentials remain outside this page. The active session uses the
native Working Memory and context/tool/memory bindings. This reference page is
a reusable candidate, not an active memory root, task ledger, completion
receipt, or acceptance record.

## Relationships

- `extends` `knowledge:source:claude-code-internals-study-baseline`
- `constrains` `knowledge:operation:claude-code-internals-study`
- `implements` `requirement:claude-code-internals-study:5`
- `represented-by`
  `study-evidence-method-catalog/claude-code-internals-study:1`

## Retrieval Cues

Use this page for: `Claude Code study prerequisites`, `queryLoop study`,
`React Ink Enter flow`, `async generator evidence`, `reverse engineering claim
ledger`, `video source validation`, `deep analysis method`, `source family
independence`, and `Claude Code domain experts`.

## Unknowns And Conflicts

- the exact npm tarball/source-map chain for the reconstructed `2.1.88` tree is
  not independently reproduced;
- the exact source revisions used by either video are unknown;
- full trustworthy timestamped transcripts are not admitted;
- external Ink lineage versus the snapshot's custom renderer needs commit-level
  comparison;
- mixed `Static` and virtualized/fullscreen UI models need a version transition;
- runtime backpressure, frame cadence, latency, concurrency, and cancellation
  need reproducible traces;
- copyright and redistribution permissions for reconstructed material remain
  unresolved.

## Invalidation And Refresh

Invalidate affected claims when a repository SHA, official product version,
video/article body, framework contract, learner profile, feature flag,
platform, runtime trace, rights assessment, or requirement changes. Preserve
the predecessor and its evidence. Do not silently upgrade snapshot claims into
current-product claims or replace a held conflict with majority agreement.

## Non-Authority Boundary

This page cannot activate a study, admit a runtime Agent, authorize source or
transcript copying, grant repository rights, approve an external effect, accept
a factual claim, publish a result, advance a phase, or settle a resource.
`authorityEffect: none`.

## Change History

- 2026-09-22: Created requirement-revision-3 source, method, prerequisite,
  domain, analysis-round, deep-explanation, and validation map from the two
  requested repositories, videos, companion articles, and public references.

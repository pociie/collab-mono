# Deep Technical Study Report And PDF Operation

## Purpose

This reference defines how an external-software study becomes a detailed,
readable, source-grounded report and a derived PDF candidate. It applies to the
Claude Code internals study and to future assignments that bind an equivalent
report profile. It does not grant factual acceptance, PDF conformance,
publication, installation, tool invocation, or lifecycle promotion authority.

The canonical semantic source remains a frozen, accessible HTML manuscript.
The PDF is a distribution projection of that source. A PDF file, successful
process exit, checker pass, short runtime, or worker completion is never enough
to complete the report phase.

## Evidence Basis And Limits

The writing and document criteria below synthesize these primary or
owner-maintained references, observed on 2026-09-22:

- [Google Technical Writing: Documents](https://developers.google.com/tech-writing/one/documents)
  for audience, scope/non-scope, reader outcomes, early summary, comparison,
  and need-oriented organization;
- [Google Technical Writing: Organizing large documents](https://developers.google.com/tech-writing/two/large-docs)
  for an outline before drafting, one concept or task per outline unit,
  prerequisites, and contributor review of the outline;
- [Google Technical Writing: Self-editing](https://developers.google.com/tech-writing/two/editing)
  for audience-based revision, clear language, independent peer editing, and
  review in a changed presentation context;
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and
  [W3C PDF techniques](https://www.w3.org/WAI/WCAG22/Techniques/)
  for text alternatives, contrast, headings, meaningful links, document title,
  language, bookmarks, reading order, tables, page numbers, and tagged PDF
  techniques;
- [W3C CSS Paged Media Level 3](https://www.w3.org/TR/css-page-3/) for the page
  model, size, margins, breaks, headers, and footers. It is a Working Draft, so
  browser behavior must be measured rather than inferred;
- [Playwright `page.pdf`](https://playwright.dev/docs/api/class-page#page-pdf)
  for print-media PDF rendering, `preferCSSPageSize`, `tagged`, and `outline`
  controls;
- [PDF Association accessibility resources](https://pdfa.org/accessibility),
  [Matterhorn Protocol](https://pdfa.org/resource/the-matterhorn-protocol), and
  [veraPDF validation](https://docs.verapdf.org/validation/) for the boundary
  between machine-checkable PDF structure and meaning that still needs human
  review;
- [W3C complex-image guidance](https://www.w3.org/WAI/tutorials/images/complex/)
  and [W3C table guidance](https://www.w3.org/WAI/tutorials/tables/) for short
  alternatives, long descriptions, captions, and header relationships.

WCAG is a Web standard. Applying it to a generated PDF is an engineering and
accessibility baseline, not an automatic PDF/UA declaration. `tagged: true`
and a green automated checker do not prove meaningful reading order, useful
alternative text, assistive-technology usability, PDF/UA, or PDF/A. Select an
exact conformance profile only when a qualified generator and validator can
test the bytes that will be delivered.

## Reader And Intent Contract

Before research fan-out or prose drafting, bind one report brief with:

1. primary and secondary readers;
2. prior knowledge and required prerequisite bridge;
3. why each reader will open the report;
4. the questions the reader must answer afterward;
5. scope, expected-but-excluded non-scope, and version boundary;
6. the study claim classes and confidence language;
7. desired depth and page budget;
8. the final output profile, accessibility target, and publication target;
9. success evidence, validation, retry limits, stop conditions, and recovery;
10. acceptance and publication owners, if those effects are requested.

The report should support two reading paths without creating two truths:

- a fast path from purpose to executive model, system map, major conclusions,
  limitations, and next questions;
- a deep path from prerequisites through exact mechanisms, code anchors,
  state ownership, invariants, alternatives, failures, recovery, security,
  conflicts, and reproducibility evidence.

The executive model is not a compressed table of contents. It answers the most
important questions using no stronger language than the supporting chapters.
Material caveats appear next to the affected claim and may also be collected in
the limitations chapter; they are never hidden only in an appendix.

## Outline Gate

Full drafting starts only after an immutable outline candidate passes review.
The outline maps every competency question to one of: a chapter, appendix,
explicit non-scope, or a held gap. Each chapter contract records:

- chapter id, reader segment, intent, prerequisites, disclosure depth, and
  abstraction scope;
- answer-first summary and required, allowed, disputed, and prohibited claim
  ids;
- applicable versions, source families, code anchors, runtime receipts, and
  correlation limits;
- diagram, table, code, glossary, and long-description needs;
- alternatives, counterevidence, failure, recovery, security, uncertainty,
  limitations, and deliberately excluded material;
- word/page budget, dependency and fan-in edges, owner, validator, stop and
  invalidation conditions;
- explain-back question and a reproducible follow-up exercise.

The gate fails when a mandatory reader question has no owner, a chapter depends
on an unvalidated claim, the outline hides a source/version conflict, the page
budget has no depth policy, or validation criteria would be written only after
seeing the prose.

## Recommended Information Architecture

1. Report identity: title, report revision, analyzed repositories and exact
   revisions, observation dates, and author/validator responsibilities.
2. Report purpose and reader contract: audience, outcomes, prerequisites,
   scope, non-scope, and evidence-status vocabulary.
3. Executive model: conclusions, why they matter, confidence boundary, and the
   largest remaining unknowns.
4. Evidence and version boundary: source hierarchy, independence groups,
   quotation/rights constraints, claim labels, and freshness.
5. Prerequisite primer: only the TypeScript, async iteration, streaming,
   React/Ink, tool-use, security, context, or reverse-engineering concepts
   needed by later chapters.
6. Analysis method: vertical tracing, claim atomization, triangulation,
   counterevidence, invariant analysis, and explain-back.
7. System map: components, responsibility boundaries, major state owners, and
   control/data/effect relationships.
8. Question-driven domain deep dives.
9. One end-to-end prompt-to-settled-result trace with alternate and failed
   paths.
10. Failures, cancellation, recovery, security, and operational limits.
11. Cross-domain conflicts, mixed-version findings, excluded claims, and
    unknowns.
12. Study exercises and explain-back checks.
13. Glossary and acronym list.
14. Sources, code anchors, claim ledger, method notes, and reproducibility
    appendix.

Each deep chapter follows this reading sequence:

```text
reader question and one-paragraph answer
  -> why the concern matters
  -> prerequisite bridge
  -> one observable trace
  -> exact mechanism and state ownership
  -> invariants, alternatives, and tradeoffs
  -> failure, recovery, and security
  -> evidence/version limits and counterexamples
  -> takeaway, explain-back, and follow-up
```

## Claim-To-Evidence Writing

Use a claim ledger rather than end-of-section citation piles. A report claim
records its id, atomic statement, class, exact applicability, source anchor,
source-family lineage, validation, status, uncertainty, alternative
explanations, reviewer, observation date, and the evidence that would change
the verdict.

Preferred Korean claim signals are:

- `관찰됨`: directly present in the fixed artifact;
- `공개 계약`: stated by an official public contract, not private
  implementation;
- `실행으로 확인됨`: joined to environment, input, output, and receipt;
- `해설 자료의 주장`: attributed secondary explanation;
- `시사함`: an inference from stated evidence;
- `교육용 단순화`: useful for learning but not an exact implementation claim;
- `충돌함`, `혼합 버전`, or `미검증`: counterevidence, version mismatch, or
  absent evidence;
- `미확인`: deliberately preserved unknown.

The reconstructed source, explanatory repository, videos, and companion
articles may share upstream provenance. Agreement inside one correlated family
does not become independent confirmation. Videos contribute only admitted
metadata, chapters, or timestamped transcript claims. A companion article is
not a transcript. Code excerpts from sources with unresolved redistribution
rights remain short and use revision-pinned permalinks wherever possible.

## Code, Tables, And Diagrams

Code stays searchable text. Identify repository, commit, path, symbol or range,
and whether the block is an exact excerpt, elided excerpt, or pedagogical
pseudocode. Explain what the block demonstrates before the block and trace its
inputs, state transition, output, and failure behavior afterward. Essential
code is never a screenshot.

Tables are used for genuine two-dimensional comparison. They have a caption,
column headers, row headers where applicable, repeated header behavior, and a
prose summary for dense comparisons. Do not use a table for page layout or
force a large semantic row to remain unbreakable when doing so creates blank or
clipped pages.

A diagram answers one declared question. It has a short alternative, a
searchable long description, a caption, a source/claim map, and a legend for
lines, arrows, shapes, and colors. Color is not the only carrier of meaning.
Conceptual placement must not look like a runtime observation. Prefer vector
or selectable structure; use raster only when its production and text
equivalent are justified.

## Agent Operation

The minimum report contribution topology is capability-based:

| Scope      | Role                              | Owns                                                        | Must not own                                  |
| ---------- | --------------------------------- | ----------------------------------------------------------- | --------------------------------------------- |
| Framework  | workflow/requirement controller   | revisions, frontier, affected holds, checkpoints            | report content, validation, acceptance        |
| Framework  | settlement/recovery steward       | resume anchors, terminal resources, convergence             | research, writing, rendering                  |
| Team       | semantic-source writer/integrator | brief, outline, one mutable manuscript, bounded revision    | claim validation, PDF validation, publication |
| Team       | PDF production operator           | exact bytes and render receipt                              | semantic edits, acceptance, publication       |
| Individual | domain researchers                | capability-matched evidence packets                         | fan-in or self-validation                     |
| Individual | claim/source validator            | identity, applicability, correlation, counterevidence       | repair or acceptance                          |
| Individual | editorial reviewer                | reader intent, hierarchy, terminology, coherence            | source-truth changes                          |
| Individual | diagram/code curator              | complex figures, anchors, long descriptions                 | claim acceptance                              |
| Individual | rendered-PDF validator            | actual-PDF visual, structure, accessibility, privacy checks | rendering or repair                           |
| Individual | frozen-candidate validator        | exact aggregate verdict                                     | mutation, acceptance, publication             |

Outline architecture and technical writing may be one semantic-source owner for
a bounded report. Complex figure work becomes a separate conditional role.
The final frozen validator must be independent of the writer, renderer,
publisher, and prior framing work. Reusing the earlier claim validator reduces
the result to a conformance recheck; it is not independent final evidence.

Direct question/reply exchanges are required where they reduce semantic loss:
writer↔researcher, researcher↔claim validator, writer↔diagram curator, and
production operator↔writer for build defects. Transport acknowledgement,
semantic alignment, owner acceptance, application, verification, and accepted
outcome join remain separate states.

## PDF Candidate Production

The baseline is a searchable tagged PDF plus the accessible HTML source. PDF/A
is selected only for an explicit preservation requirement. PDF/A and PDF/UA
are orthogonal; one cannot prove the other.

Production preflight binds:

- frozen manuscript, profile, CSS, asset, font, and source digests;
- exact Node, package manager, Playwright, Chromium, OS, locale, timezone, and
  invocation capability;
- licensed body and monospace fonts, glyph coverage, exact face observation,
  embedding/subsetting inspection, and fallback behavior;
- one `@page` margin source with `preferCSSPageSize`; no generic fixed-height
  page container with `overflow:hidden`;
- blocked network access and locally resolved assets;
- output, support, receipt, recovery, and settlement paths.

The renderer in this package uses Playwright's print media, tagged output, and
document outline options. It deliberately labels `body.innerText` as an HTML
source-text projection, never as extracted PDF text. Completion additionally
requires a qualified actual-PDF extractor/inspector and independent visual and
accessibility review.

## Validation Ladder

1. Profile schema and protected reader/chapter/completion criteria.
2. HTML semantics: language, title, heading order, landmarks, lists, captions,
   headers, meaningful links, text alternatives, and long descriptions.
3. Layout source: print CSS, break rules, overflow, font loading, image size,
   contrast, non-color meaning, and no remote fetch.
4. PDF structure: header, pages, text streams, Unicode maps, structure tree,
   outline, link annotations/destinations, fonts, metadata, attachments,
   actions, and hashes.
5. Actual-PDF parity: extracted headings, claims, citations, code anchors,
   table cells, Korean/Unicode, and source-to-PDF omissions.
6. Actual-PDF visual proof: all pages rasterized and hashed; automated blank,
   clipping, overlap, overflow, orphan heading, and page-balance checks;
   independent review of the cover, dense prose, code, table, diagram, source,
   and final pages.
7. Accessibility review: tags and reading order, navigation, text equivalents,
   contrast, keyboard/screen-reader use, and explicit limitations.
8. Frozen aggregate review: manuscript, PDF, assets, toolchain, claims,
   validations, and receipt digests joined without mutation.
9. Separate acceptance and, when requested, separate atomic publication.
10. Per-assignment, message, claim, file, adapter, and runtime-resource
    settlement.

Automated checks and manual review are complementary. An unavailable qualified
PDF extractor, font inspector, PDF/UA validator, or page rasterizer is a typed
capability gap. It is not converted into a pass. A PDF/A-2u profile holds at
cold start until a pinned converter, ICC profile, embedded fonts, and veraPDF
validation are available; the converted final bytes are then revalidated.

## Continuity And Anti-Early-Completion

Checkpoints are digest-bound at: report brief, accepted outline, validated
claim set, each terminal chapter, frozen manuscript, PDF build, rendered
validation, final verdict, acceptance, publication, and settlement.

On interruption, resume from the latest validated checkpoint after rechecking
the objective, requirement, sources, claims, outline, toolchain, assignments,
and downstream invalidations. Preserve the failed output and fingerprint.
Retry a build or editorial correction only within its declared budget and only
when input, capability, environment, or criteria changed. An unchanged rejected
fingerprint causes hold and replan rather than another equivalent Task.

Completion requires all mandatory reader questions and chapters to be terminal,
all blocking claims resolved or explicitly excluded, one frozen manuscript,
one joined PDF digest, deterministic render evidence, actual-PDF semantic and
visual/accessibility review, independent final validation, and settled
resources. Runtime duration and token use are never quality or completion
evidence.

## RSI For Skills And Tools During The Study

RSI means evidence-governed capability evolution, not an Agent rewriting its
active instructions or installing tools opportunistically.

When a study node reports a material capability gap:

1. checkpoint the affected node and keep independent ready lanes running;
2. record the exact objective/requirement revision, node, capability, observed
   failure, environment, candidate/attempt, and fingerprint;
3. bind the current reusable-artifact inventory and compare
   `reuse_as_is`, `compose_existing`, and `improve_existing`;
4. create a capability-gap record only if a residual gap remains;
5. for a Tool, resolve the least sufficient binding without invoking it;
6. qualify any external candidate from current owner sources without installing
   or connecting it;
7. prefer local wrapping before internal construction;
8. build a Skill only for a repeatable bounded instruction procedure, and a
   deterministic Tool only for repeated mechanical work with testable I/O,
   failure, and idempotency;
9. freeze the candidate and let an author-independent validator run positive,
   negative, ambiguous, coexistence, representative, failure, adversarial,
   privacy, security, rollback, and dependency cases;
10. let the native lifecycle owner decide adoption or promotion separately;
11. activate an accepted capability only in a successor cold start at a safe
    checkpoint, rebind the exact context/tool/memory projection, and invalidate
    all affected downstream output;
12. settle or release every candidate, tool binding, Agent assignment, file,
    message, and runtime resource.

The current run cannot silently replace its own governing Skill, validator, or
tool surface. Tool availability is not permission. Qualification is not
invocation. Validation is not lifecycle acceptance. Adoption is not
publication. A new candidate starts report-only and retains an explicit
rollback and retirement owner.

Typical study RSI signals include a repeated missing code-anchor extractor,
unsupported source-map analysis, insufficient PDF text/font inspection,
repeated manual diagram checks, or a study Skill that consistently omits the
same validation. Speculative preference, one fast completion, agent count, or
proposal count is not an RSI signal.

## Publication And Non-Authority

Generated report artifacts belong in the native runtime artifact bundle. If an
accepted report is published to a tracked shared target, use the shared document
publication owner: private draft, validated handoff, exact accepted digest,
target claim, expected base digest, same-filesystem temporary sibling, digest
check, atomic replacement, post-read-back, and separate commit/release.

Report generation does not itself accept the study, publish the file, grant
source-write authority, prove current Claude Code behavior, or settle the run.

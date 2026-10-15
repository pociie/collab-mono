# Semantic HTML Expression Profile

## Purpose

`semantic-html-report/v1` is the high-level authoring and validation profile for
an inert HTML expression view in a Runtime Artifact Bundle. It lets an artifact
producer choose a consumer-appropriate report outline while making tag purpose,
declaration order, nesting depth, heading rank, and semantic-unit placement
machine-observable.

The profile does not prescribe one project-specific table of contents. It does
not turn HTML into the machine contract, add runtime behavior, or grant
authority, acceptance, publication, or truth effect. The linked JSON manifest
continues to own structure, provenance, fidelity, and lifecycle state.

The complete element-by-element meanings, reasons, and admission dispositions
are defined in the
[HTML Element Expression Catalog](./html-element-expression-catalog.md).

## When To Use HTML

Use HTML when the consumer needs navigable regions, a visual hierarchy, tables
or figures, or cross-linked evidence that Markdown cannot express faithfully.
Use Markdown for a linear narrative and JSON for machine validation. Do not
select HTML merely to reproduce the JSON object tree visually.

CommonMark provides portable prose, headings, lists, quotations, code, links,
and images. It also passes some raw HTML through, but that extension does not
by itself define a document landmark model, labelled disclosure, association
semantics, captions, or a repository validation contract. When those
capabilities are material, create a declared `text/html` view instead of
hiding an undeclared mini-document inside Markdown.

HTML structure is not a substitute for explanation. A report must not turn
the task into a dashboard of keywords, property cards, or copied JSON fields.
Use structure to make the following relationships easier to follow, then state
them in visible prose where they matter:

- why the task exists and which consumer decision it supports;
- how task facts relate to domain background, prior decisions, and neighboring
  constraints;
- what evidence supports or conflicts with an interpretation;
- which assumptions bridge evidence to a conclusion and what would invalidate
  them; and
- what the conclusion changes, leaves unresolved, or deliberately excludes.

Every section declares a `contentMode`. `narrative` contains explanatory
paragraphs, `structured_evidence` contains a semantic collection or exhibit,
and `mixed` contains both. `purpose_scope`, `summary`, `context`, `analysis`,
`decision`, and `limitations_unknowns` require `narrative` or `mixed`; a list,
table, definition list, badge, or card cannot satisfy those purposes alone.
Structured evidence remains appropriate where the relationship is inherently
repeated, comparative, sequential, or self-contained.

## Document Envelope And Declaration Order

A conforming document uses this outer order:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Consumer-visible artifact title</title>
    <!-- optional inert metadata, then optional inline styles -->
  </head>
  <body>
    <!-- optional header -->
    <!-- optional labelled nav -->
    <main>...</main>
    <!-- optional labelled aside -->
    <!-- optional footer -->
  </body>
</html>
```

`bodyRegionOrder` declares the exact top-level order using `header`,
`navigation`, `main`, `complementary`, and `contentinfo`. There is exactly one
top-level `main`. `header` and `navigation`, when present, precede it;
`complementary` and `contentinfo`, when present, follow it. Body content does
not sit outside these declared regions.

The `head` begins with UTF-8 charset metadata. The title follows metadata and
precedes any inline style. Scripts, executable handlers, forms, embedded
documents, remote subresources, refresh redirects, and executable URLs remain
prohibited by the bundle materializer.

`elementPolicy` is `semantic-html-report-elements/v1` and
`narrativePolicy` is `contextual_narrative_required`. These fixed policy ids
prevent a producer from silently weakening the element or prose obligations in
one handoff.

## Tag Responsibilities

| Element               | Use in an artifact view                                           | Do not use for                                              |
| --------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------- |
| `header`              | document identity or concise report metadata                      | the primary findings body                                   |
| `nav`                 | a labelled set of major in-document links                         | every group of links                                        |
| `main`                | the single primary artifact explanation                           | repeated cards or side material                             |
| `section`             | a thematic unit that belongs in the report outline                | styling-only grouping                                       |
| `article`             | a self-contained subartifact that remains meaningful separately   | an arbitrary section wrapper                                |
| `aside`               | labelled complementary context that remains meaningful separately | a hidden dumping ground for unresolved content              |
| `footer`              | document-level provenance, retention, or contact metadata         | conclusions that belong in `main`                           |
| `p`                   | one prose claim or explanation passage                            | key/value layout                                            |
| `dl`                  | terms, statuses, constraints, or key/value definitions            | ordered procedures                                          |
| `ol` / `ul`           | ordered steps or unordered collections                            | tabular comparison                                          |
| `table`               | repeated-field comparison; include `caption` and scoped headers   | visual page layout                                          |
| `figure`              | one visual or code/evidence exhibit with `figcaption`             | decorative grouping                                         |
| `details` / `summary` | optional supporting detail with a concise visible label           | hiding a required conclusion, limitation, or evidence basis |
| `time`                | a human-readable time paired with machine-readable `datetime`     | an unlabeled lifecycle state                                |
| `blockquote` / `cite` | an admitted quotation with visible attribution                    | unquoted analysis or an invisible source URL                |
| `dfn` / `abbr`        | the defining occurrence of a term or an expanded abbreviation     | a substitute for surrounding explanation                    |

## Section Purpose And Content

Each declared `section` or `article` has an `id`,
`data-section-purpose`, `aria-labelledby`, one leading heading, and at least one
`data-semantic-unit-ref` and `data-context-ref`. Its purpose is selected from:

| Purpose                | Expected content                                               |
| ---------------------- | -------------------------------------------------------------- |
| `purpose_scope`        | consumer, decision, scope, non-scope, and success boundary     |
| `summary`              | bounded conclusions and current disposition                    |
| `context`              | background required to interpret later sections                |
| `method`               | observable method, inputs, and transformation limits           |
| `evidence`             | source-backed observations, citations, tables, or exhibits     |
| `analysis`             | relationships, comparisons, implications, and alternatives     |
| `decision`             | decision, rationale, tradeoffs, owner, and effect boundary     |
| `limitations_unknowns` | omissions, conflicts, uncertainty, and invalidation conditions |
| `validation`           | checks, findings, and unresolved validation state              |
| `provenance`           | source, derivation, representation, and digest relationships   |
| `next_actions`         | bounded follow-ups with owners and stop conditions             |

The author selects only purposes required by the consumer. Section count and
HTML depth are presentation facts, not evidence for Agent count, material
contribution count, or parallel execution.

## HTML-Native Expression Patterns

Use HTML-native elements only when their semantics improve the selected
consumer's interpretation:

- Put repeated-field comparison in `table`, supply a direct `caption`, group
  rows with `thead` and `tbody` when useful, and identify headers with `th`.
- Wrap a self-contained diagram, code sample, or evidence exhibit in `figure`
  and explain its identity or relevance in a direct `figcaption`.
- Put optional elaboration in `details`, beginning with `summary`. Required
  rationale, limitations, and decision state remain visible outside a closed
  disclosure.
- Use `dl` only for genuine name-value, term-definition, or metadata
  associations, with both `dt` and `dd`. Follow it with prose when the
  relationships or implications need synthesis.
- Use `time datetime="..."` when chronology, observation time, or validity
  interval matters. Human-readable text alone is not a stable time binding.
- Use `blockquote` only for admitted quoted material and include a visible
  `cite`. Keep the producer's interpretation outside the quotation.
- Use `dfn` for a defining occurrence and `abbr title="..."` where expansion is
  needed. Neither element establishes domain truth or controlled vocabulary
  status.

These elements are optional. Their presence never proves evidence quality,
semantic completeness, acceptance, or a need for another Agent.

## Depth And Heading Rules

- `main` begins with the document's single `h1`.
- A top-level declared section begins with `h2`.
- A nested section begins exactly one rank below its declared parent.
- Opening a subsection cannot skip a rank; closing nested sections may return
  to any shallower rank.
- `maxHeadingDepth` is an explicit ceiling from 2 through 6. If the content
  needs greater depth, regroup the explanation rather than simulating headings
  with styling.
- Every declared section heading has an `id`, and the owning section references
  it through `aria-labelledby`.

The `sections` array is preorder: it must match DOM document order. Each entry
declares `sectionId`, `purpose`, `tag`, `parentSectionId`, `headingLevel`,
`contentMode`, and the semantic units and context refs rendered within that
exact section. Parent refs and heading levels therefore describe both tag
nesting and explanation depth without inferring structure from CSS or visual
indentation.

## Semantic Unit Binding

Every material claim, evidence item, limitation, or decision rendered in HTML
uses one `data-semantic-unit-ref`. The union of section-level refs equals the
representation's `semanticUnitRefs`; a view cannot hide a unit outside the
declared outline. Omitted source units remain in
`omittedSemanticUnitRefs` under the representation fidelity policy.

Every section also binds the task, domain, historical, stakeholder, method, or
invalidation context needed to interpret it through `data-context-ref`. The
union equals the representation's `contextRefs`. A context ref identifies an
admitted context unit; it does not replace the visible explanation of how that
unit changes the section's meaning.

Semantic attributes support traceability; they do not replace visible labels,
citations, or explanations. They also do not request hidden reasoning.

## Source Basis And Limitations

- [WHATWG HTML sections](https://html.spec.whatwg.org/dev/sections.html) defines
  `section` as a thematic grouping typically with a heading and distinguishes
  it from styling-only `div` use.
- [W3C WAI headings](https://www.w3.org/WAI/tutorials/page-structure/headings/)
  explains heading ranks as content hierarchy and advises against skipped
  ranks when opening subsections.
- [W3C WAI landmark regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/)
  maps native elements to landmarks and requires meaningful labels where roles
  repeat or a region needs an accessible name.
- [CommonMark](https://spec.commonmark.org/) defines the portable Markdown
  block and inline model and its raw-HTML handling; it does not supply this
  profile's semantic document contract.
- [WHATWG grouping content](https://html.spec.whatwg.org/dev/grouping-content.html)
  distinguishes quotations, association lists, and self-contained figures.
- [WHATWG tables](https://html.spec.whatwg.org/dev/tables.html) defines caption
  and header semantics for tabular relationships.
- [WHATWG interactive elements](https://html.spec.whatwg.org/multipage/interactive-elements.html)
  defines the `details` disclosure and its leading `summary`.

These sources define Web semantics and accessibility practices. They do not
define this repository's artifact authority, lifecycle, or acceptance policy.

# Editorial Report And Public Language Guide

Use this guide when composing the expert review report and any separate
application-ready projection. The review report supports comparison, fact
checking, and interview preparation. The application-ready projection contains
only text that belongs in an application.

For this artifact, the review report is delivered only as PDF. HTML may be used
to compose or render the PDF inside the runtime, but it is not a reader-facing
alternative and must not be labeled or returned as the primary report.

## Design the report around reader decisions

Give each section one job and order sections by the applicant's decisions:

1. understand what the company and role evidence changes in the answers;
2. compare complete answer sets;
3. understand meaningful strengths, risks, and score evidence;
4. prepare defensible follow-up answers;
5. supply the smallest missing facts that would materially improve a claim.

Do not show implementation archaeology, schema names, version comparisons,
publication-validation sections, validator receipts, agent roles, or the
report-production method as reader content. Keep publication receipts in runtime
evidence. Replace raw criterion identifiers with stable reader-facing labels and
a short explanation of what was observed in this candidate.

The cover has one purpose: identify the company and role, name the report, and
state the decision it helps the applicant make. Keep it within the profile's
text and metadata limits and place no figure or company-role summary on it. Do not use the cover as a
capability label. The number of alternatives, source-provenance class,
searchability, renderer, validation method, or portfolio-only production scope
belongs in the reader guide or evidence-limit section only when it changes a
reader decision. A report title describes the application, not the production
workflow.

Research breadth and visible-source breadth are separate. The standard profile
keeps detailed research in runtime evidence and exposes only official posting
sources by default. Use a broader public source list only when the request
explicitly selects that scope and every visible source is allowlisted. Do not
fill a final page with project and secondary-research links merely because they
were used during analysis.
When a source must be visible, use a short descriptive label such as the
document or posting title as link text. Do not print raw URLs in paragraphs or
narrow table cells; the composition checker treats visible raw URLs as a
pagination and comprehension failure.

The public question-analysis section is a translation of the runtime question
map, not a copy. Show what the employer is trying to learn, which applicant
information can answer it, and how this question differs from the others. Keep
opening-mode names, move IDs, closing-function names, evidence admission terms,
and similar rhetorical taxonomy in runtime records.

## Use an editorial hierarchy

GOV.UK's design guidance recommends constrained line widths, a consistent
spacing scale, and tables only for genuinely tabular comparisons. Apply those
principles to printable reports:

- use headings, rules, whitespace, and aligned rows to show hierarchy;
- use a table or summary rows when the same fields repeat across criteria;
- reserve a bordered callout for an exceptional warning or decision, not every
  paragraph;
- keep body copy left-aligned and comfortably sized;
- use tabular numerals for score columns;
- avoid shrinking text merely to preserve a predetermined page count.

Use the profile stylesheet as the single visual source of truth and the only
linked stylesheet. Link it with
the profile marker required by `composition_validation`; do not copy it into an
inline `<style>` block or add element-level `style` attributes. Typography,
spacing, rules, color, figure widths, score rows, candidate headers, and
continuation headers come from named stylesheet classes and CSS custom-property
tokens. Company and role content can vary while the editorial rhythm remains
stable across reports.

The standard five-set profile binds
`assets/editorial-report-professional.css` and requires at least three PNG
explanatory assets. Use visuals for role relationships, experience meaning,
score profiles, or candidate selection—relationships that benefit from a single
glance. Do not turn paragraphs into decorative pictures. Answer text, review
comments, and interview guidance stay searchable.

Use the profile's section order unless the runtime content makes a section
inapplicable: cover and reader guide; company and role analysis; domain
interest; experience meaning; candidate evaluation; expert review; material
requests; candidate selection; complete candidate sets; final check. Keep a
candidate's score, thesis, answers, expert comments, and interview prompts
adjacent. With four long questions, two pages for one candidate are preferable
to shrinking body text or separating all scores from all answers.

### Candidate section contract

A candidate begins on one `candidate-start` page. Give it exactly one primary
identity hierarchy: a short set label, one descriptive title, one distinct
strategy sentence, and the total editing score. Do not wrap that header in a
second numbered section header or repeat the title as a subtitle, impression,
or selection note. A continuation page uses only a compact continuation heading;
it does not repeat the primary title, strategy, total, or score table.

Place the complete criterion profile on the candidate's start page. Every
configured dimension appears once as a vertical row with its public label,
weighted score, and a concrete comment explaining what is strong or what must be
confirmed. The visible strategy, weighted score, comment, prompt, and answer
body must match the frozen result rather than being rewritten during HTML
assembly. A total without those rows is not sufficient for comparison. Keep the
candidate's answers, expert feedback, and interview prompts on contiguous pages
so readers do not have to join information from distant sections.

Use a descriptive candidate title that states the actual emphasis a reader will
find in that set. Labels such as “후보 1”, “답안 B”, or “세트 C” identify order
but do not explain strategy, so they cannot serve as the primary title. Keep
them only as short eyebrows. Every candidate also needs substantive expert
review tied to its own claims and interview preparation. Repeating the same
review paragraph across sets or filling candidate pages with generic callouts is
not an editorial substitute for that review.

### Page composition contract

Assign every page one `data-page-role` from the profile and one primary reader
job. Consolidate short analysis sections before adding a page; do not leave a
page mostly empty merely because the next internal stage began. Start a candidate
on a new page, keep each answer, score profile, figure, and expert-review unit
together with `break-inside: avoid`, and use a continuation page when the unit
cannot fit. Reflow, merge, or split coherent units before reducing body type.
The composition checker measures occupied height by page role, while final
judgment still inspects rendered pages for awkward breaks and reading order.

Use the profile-declared semantics rather than inventing runtime selectors. A
candidate start page follows this shape; actual labels and values come from the
frozen result and quality vocabulary:

```html
<link rel="stylesheet" data-report-profile-style href=".../editorial-report-professional.css" />
<section class="page" data-page-role="candidate-start" data-candidate-id="candidate-a">
  <div class="page-body">
    <header class="candidate-primary-header">
      <h2 data-candidate-title>...</h2>
      <p data-candidate-strategy>...</p>
      <p data-candidate-total-score data-score-value="95.4">95.4 / 100</p>
    </header>
    <table class="data-table axis-table score-profile">
      <tr data-dimension-id="criterion-id">
        <th data-dimension-label>독자용 평가명</th>
        <td data-dimension-score data-score-value="19">19 / 20</td>
        <td data-dimension-comment>근거와 보완점을 설명하는 문장</td>
      </tr>
    </table>
  </div>
  <footer class="page-footer">...</footer>
</section>
```

Use `candidate-continuation` for later pages and keep the same
`data-candidate-id`, but omit the primary title, strategy, total, and score
profile. The checker compares values in these attributes with the frozen result;
the attributes are runtime render semantics and are not printed as reader text.

## Separate internal and public language semantically

Literal deny lists catch known filenames or paths but cannot detect a sentence
that restates internal policy in different words. Run an independent public-
language review on every answer and reader-facing report section. The reviewer
checks whether the sentence helps an applicant or hiring reader understand the
person, evidence, company, role, or preparation. If its main purpose is to
describe validation, routing, scoring mechanics, source admission, workflow
state, or content-generation constraints, move it to runtime evidence.

This is a meaning test, not a ban on ordinary words such as “검증” or “기준”.
Those words are appropriate when they describe work the applicant actually did.
They are leakage when they describe how the report generator admitted or scored
the sentence.

## Present contextual expert review

Compose expert comments from the runtime panel and swarm policy. Reader-facing
comments name the perspective, the observed claim or choice, why it matters in
the current company, domain, or question, the next action, and an interview
probe. Do not print reviewer IDs, source-binding mechanics, vote or consensus
records, or a claim that outside human experts endorsed the answer. A score row
and an expert comment have different jobs: the row supports comparison; the
comment helps the applicant preserve, revise, or substantiate a specific claim.

## Review page economy and usability

Inspect the rendered artifact, not only its HTML or CSS. Check that:

- no page is mostly empty because of forced breaks or oversized containers;
- answer text and its expert review remain visually associated;
- repeated criteria can be scanned vertically without opening or decoding
  cards;
- labels explain the score in reader language;
- no essential distinction depends on color alone;
- long links, tables, and Korean text do not clip or overflow;
- the PDF text layer contains the complete answers.

Use `scripts/render_editorial_raster_assets.mjs` for simple editorial row and
column visuals. It produces PNG output from live text and restrained rules, so
runtime builders do not need to author an SVG or copy a one-off raster template.
Inspect every generated image at report scale; a PNG that becomes unreadable
when fitted to the page has not improved the report.

Register every raster as a `figure[data-report-visual]` with its artifact ID,
reader purpose, relationship (`orient`, `explain`, or `compare`), meaningful alt
text, caption, and a reference to a nearby searchable text equivalent. The image
must sit inside the section whose reasoning it supports and meet the profile's
display-size range. Do not place a chart on a standalone page, turn prose into an
image, or repeat an adjacent table solely to satisfy an image count. If removing
the image leaves understanding unchanged, redesign it to express a real
relationship or revisit whether the selected profile is appropriate.

```html
<figure
  class="report-visual report-visual--wide"
  data-report-visual
  data-artifact-id="artifact-visual-id"
  data-visual-purpose="후보 선택 기준 비교"
  data-visual-relationship="compare"
  data-text-equivalent-ref="candidate-comparison-summary"
>
  <img src="assets/candidate-comparison.png" alt="다섯 후보의 핵심 차이 요약" />
  <figcaption>어떤 첫인상을 남기고 싶은지에 따라 후보를 비교합니다.</figcaption>
</figure>
<p id="candidate-comparison-summary">검색 가능한 비교 요약...</p>
```

W3C's table and use-of-color guidance supports explicit headers and non-color
cues. These checks improve usability but do not claim full tagged-PDF or WCAG
conformance.

## Sources and derived use

- [GOV.UK Design System, Layout](https://design-system.service.gov.uk/styles/layout/): constrain readable text width and choose layout from content hierarchy.
- [GOV.UK Design System, Spacing](https://design-system.service.gov.uk/styles/spacing/): use a consistent spacing scale for vertical rhythm.
- [GOV.UK Design System, Tables](https://design-system.service.gov.uk/components/table/): use tables for tabular relationships rather than general page layout.
- [GOV.UK Design System, Type scale](https://design-system.service.gov.uk/styles/type-scale/): maintain a deliberate type hierarchy instead of ad hoc sizes.
- [W3C WAI, Tables Tutorial](https://www.w3.org/WAI/tutorials/tables/): make row and column relationships explicit with headers.
- [W3C WCAG 2.2, Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color): do not rely on color as the only information cue.
- [W3C WCAG 2.2, Headings and Labels](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels): headings and labels should describe their topic or purpose and help readers understand organization.
- [W3C CSS Fragmentation Module Level 3](https://www.w3.org/TR/css-break-3/): `break-before`, `break-after`, `break-inside`, widows, and orphans control coherent page fragmentation.
- [W3C WCAG 2.2, Non-text Content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content): informative images need an equivalent text alternative, while decorative images should not create reading noise.
- [GOV.UK Design System, Headings](https://design-system.service.gov.uk/styles/headings/): use a consistent heading hierarchy that reflects content structure.
- [U.S. Web Design System, Design tokens](https://designsystem.digital.gov/design-tokens/): constrain typography, spacing, color, and measure to reusable tokens rather than ad hoc values.
- [U.S. Web Design System, Typography](https://designsystem.digital.gov/components/typography/): readable body size, left alignment, controlled line length, and sufficient line height support long-form reading.
- [GOV.UK, Publishing accessible documents](https://www.gov.uk/guidance/publishing-accessible-documents): use a logical heading hierarchy, meaningful subheadings, table headers, alt text, and correct reading order in PDF-oriented documents.
- [Nielsen Norman Group, Formatting Long-Form Content](https://www.nngroup.com/articles/formatting-long-form-content/): useful overviews, descriptive headings, and meaningful chunks support scanning of long documents.

The sources are design inputs, not acceptance authority. Runtime requirements,
actual rendered evidence, and independent editorial review determine whether a
specific report is usable.

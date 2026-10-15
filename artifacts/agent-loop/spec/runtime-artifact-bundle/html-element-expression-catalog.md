# HTML Element Expression Catalog

## Scope

This catalog maps the conforming element index in the HTML Living Standard to
the `semantic-html-report/v1` artifact profile. It answers three separate
questions for every element family:

1. What meaning does the element contribute?
2. Why would that meaning help a reader or an Agent handoff?
3. Is the element admitted by the inert report profile, and under what limits?

The catalog covers HTML elements, the two foreign-content roots listed by the
HTML index, and autonomous custom elements. It deliberately excludes obsolete
and non-conforming elements such as `font`, `center`, and `frameset`: those
elements communicate legacy presentation rather than current document meaning.
The Living Standard changes over time, so the element-index source and
observation date belong in the research evidence for a material use.

Disposition terms are normative for this profile:

- **required** — part of the document envelope or mandatory report outline;
- **admitted** — useful when its stated semantic condition is true;
- **conditional** — admitted only with the named accessibility, provenance,
  content, or safety condition;
- **not admitted** — unsafe, non-visible, application-oriented, or outside the
  current profile; use another owned artifact/profile rather than simulating it.

Element choice never creates evidence, authority, acceptance, urgency, or an
Agent role. A semantic tag makes already-admitted meaning inspectable.

## Document And Metadata

| Element    | Standard meaning                       | Artifact or handoff use                                                                    | Disposition                                                           |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `html`     | Root of an HTML document               | Binds the document language used to interpret labels and prose                             | required; `lang` must match the declared profile                      |
| `head`     | Document metadata container            | Holds only the inert identity and presentation metadata needed to render the view          | required                                                              |
| `title`    | Document title                         | Gives the consumer-visible artifact identity in browser history and accessibility surfaces | required; one title matching `documentTitle`                          |
| `meta`     | Text metadata                          | Declares UTF-8 first; other inert name/content metadata may follow                         | required for charset; refresh is prohibited                           |
| `style`    | Embedded styling rules                 | Improves legibility without changing semantic order                                        | conditional; inline only, after title, no remote imports or resources |
| `base`     | Base URL and default navigation target | Would silently reinterpret every relative reference                                        | not admitted                                                          |
| `link`     | External metadata or resource relation | Usually loads or asserts a relation outside the self-contained bundle                      | not admitted; express provenance as visible links and manifest refs   |
| `script`   | Executable script or data block        | Introduces executable behavior and hidden state                                            | not admitted                                                          |
| `noscript` | Fallback for disabled scripting        | Has no role because executable scripts are not admitted                                    | not admitted                                                          |
| `template` | Non-rendered template fragment         | Hides content from the visible handoff and expects later activation                        | not admitted                                                          |
| `body`     | Rendered document body                 | Contains the declared landmark sequence and no undeclared top-level content                | required                                                              |

## Landmarks, Sections, And Headings

| Element   | Standard meaning                                        | Artifact or handoff use                                                                           | Disposition                                                                  |
| --------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `main`    | Dominant document content                               | Contains the one primary explanation and its declared section plan                                | required; exactly one top-level instance                                     |
| `header`  | Introductory or navigational aids for a page or section | Names the artifact or groups a section heading with bounded metadata                              | admitted; does not contain the primary finding body by itself                |
| `nav`     | Major navigation section                                | Provides labelled links to major report regions in long documents                                 | conditional; label it and omit it for short linear reports                   |
| `footer`  | Footer for a page or section                            | Holds provenance, retention, contact, or document-level closing metadata                          | admitted; conclusions remain in `main`                                       |
| `section` | Thematic document or application section                | Groups one part of the reasoning that belongs in the document outline                             | admitted; requires purpose, heading, semantic units, and contexts            |
| `article` | Self-contained reusable or distributable composition    | Wraps a self-contained evidence packet or subhandoff that remains meaningful separately           | admitted; do not use as an arbitrary wrapper                                 |
| `aside`   | Tangentially related content                            | Supplies labelled supporting background that can be removed without breaking the primary argument | conditional; never a dumping ground for unresolved required content          |
| `address` | Contact information for the page or nearest article     | Identifies the responsible contact or steward for that document unit                              | conditional; not for arbitrary postal addresses or ownership claims          |
| `h1`–`h6` | Ranked headings                                         | Expose the explanation hierarchy independently of visual styling                                  | required where selected by the profile; one `h1`, no skipped opening rank    |
| `hgroup`  | Heading plus related secondary content                  | Can associate a title with a subtitle or alternative title                                        | not admitted in v1 section outlines; use a heading followed by visible prose |
| `search`  | Container for search or filtering controls              | Describes an application search surface rather than report meaning                                | not admitted in the inert profile                                            |

## Narrative And Grouping Content

| Element      | Standard meaning                                        | Artifact or handoff use                                                                   | Disposition                                                                     |
| ------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `p`          | Paragraph                                               | States relationships, rationale, assumptions, consequences, conflicts, or limits in prose | admitted; required by narrative and mixed content modes                         |
| `blockquote` | Block quotation from another source                     | Separates admitted source words from the producer's interpretation                        | conditional; include visible `cite` content and keep analysis outside the quote |
| `ol`         | Ordered list                                            | Represents a sequence, priority order, or procedure whose order changes meaning           | admitted; not a replacement for causal explanation                              |
| `ul`         | Unordered list                                          | Represents a collection whose order is not material                                       | admitted; not a keyword cloud or substitute for synthesis                       |
| `li`         | Item in a list                                          | Gives each list member a distinct boundary                                                | admitted only inside `ol`, `ul`, or an admitted list container                  |
| `dl`         | Association list of names and values                    | Represents terms, metadata, statuses, or other genuine associations                       | admitted; needs `dt` and `dd`, and prose when relationships need explanation    |
| `dt`         | Name or term in an association group                    | Names the concept or property explained by following values                               | admitted only within `dl`                                                       |
| `dd`         | Value or description in an association group            | Gives the associated value or explanation                                                 | admitted only within `dl`                                                       |
| `figure`     | Self-contained referenced content, optionally captioned | Groups a diagram, code/evidence exhibit, or media item cited by surrounding prose         | conditional; direct `figcaption` required by this profile                       |
| `figcaption` | Figure caption                                          | States the exhibit's identity and relevance                                               | admitted only as the direct first or last figure child                          |
| `pre`        | Preformatted text                                       | Preserves meaningful whitespace in code, logs, traces, or aligned examples                | conditional; explain provenance and significance outside the raw block          |
| `hr`         | Thematic break                                          | Marks a topic transition that is meaningful but does not warrant a new section            | conditional; do not use as decoration                                           |
| `div`        | Generic flow container                                  | Supports layout only when no semantic element fits                                        | conditional; cannot satisfy a section, evidence, or narrative obligation        |
| `menu`       | Menu or command list                                    | Implies commands or interaction rather than an inert explanation                          | not admitted; use `ul` for a non-interactive collection                         |

## Inline Meaning And Technical Prose

| Element  | Standard meaning                                          | Artifact or handoff use                                                                    | Disposition                                                                                         |
| -------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `a`      | Hyperlink                                                 | Connects visible source citations, internal sections, or portable related artifacts        | conditional; label purpose, avoid executable URLs, and do not use link presence as provenance proof |
| `em`     | Stress emphasis                                           | Changes the intended stress and therefore meaning of a phrase                              | admitted; not merely italic styling                                                                 |
| `strong` | Strong importance, seriousness, or urgency                | Marks a materially important warning or constraint already justified in prose              | admitted; does not create priority or authority                                                     |
| `small`  | Side comment or fine print                                | Holds bounded caveats, licensing notes, or secondary qualifications                        | conditional; never hide a material limitation in reduced typography                                 |
| `s`      | Content no longer accurate or relevant                    | Preserves a visible superseded statement when history matters                              | conditional; pair with current meaning and change provenance                                        |
| `cite`   | Title of a creative work                                  | Names the work being referenced, including inside a visible quotation attribution          | admitted; it is not a generic person-name or source-authority marker                                |
| `q`      | Inline quotation                                          | Distinguishes a short admitted quote inside a sentence                                     | conditional; nearby visible attribution is required for material evidence                           |
| `dfn`    | Defining occurrence of a term                             | Identifies where a task-local or domain term is actually defined                           | conditional; definition remains visible and does not assert canonical ownership                     |
| `abbr`   | Abbreviation or acronym                                   | Connects shortened language to its expansion                                               | conditional; non-empty `title` is required by this profile                                          |
| `ruby`   | Ruby annotation container                                 | Presents pronunciation or annotation for East Asian text without flattening it into prose  | conditional; use only for a real linguistic need                                                    |
| `rt`     | Ruby annotation text                                      | Supplies the pronunciation or annotation                                                   | conditional; only inside `ruby`                                                                     |
| `rp`     | Parentheses fallback for ruby                             | Keeps ruby annotation understandable where ruby rendering is unavailable                   | conditional; only inside `ruby`                                                                     |
| `data`   | Human text with a machine-readable equivalent             | Binds a visible identifier, quantity, or code to an exact `value`                          | conditional; the visible phrase must remain meaningful                                              |
| `time`   | Date/time text with a machine-readable value              | Makes observation, validity, sequence, or deadline time explicit                           | conditional; `datetime` required                                                                    |
| `code`   | Computer code fragment                                    | Distinguishes symbols, commands, APIs, paths, or snippets from prose                       | admitted; do not use for arbitrary emphasis                                                         |
| `var`    | Variable or placeholder                                   | Marks a formal variable, parameter, or replaceable token                                   | admitted when the surrounding notation defines it                                                   |
| `samp`   | Sample computer output                                    | Separates observed or illustrative output from commands and analysis                       | conditional; identify whether it is observed or hypothetical                                        |
| `kbd`    | User input                                                | Identifies literal keyboard or other user input in a procedure                             | admitted when interaction steps are in scope                                                        |
| `sub`    | Subscript                                                 | Preserves domain notation such as chemical or mathematical subscripts                      | conditional; not for visual lowering                                                                |
| `sup`    | Superscript                                               | Preserves exponents, ordinals, or reference notation                                       | conditional; not for visual raising                                                                 |
| `i`      | Alternate voice, taxonomy term, idiom, or transliteration | Marks a shift in voice or conventional technical term without implying emphasis            | conditional; use `em`, `dfn`, or `cite` when those meanings apply                                   |
| `b`      | Attention without added importance                        | Marks a keyword in a summary or lead-in already explained by surrounding prose             | conditional; cannot replace a heading or turn the report into keyword cards                         |
| `u`      | Non-textual annotation                                    | Marks a conventional annotation such as a spelling issue                                   | conditional; state the annotation meaning and avoid decorative underlining                          |
| `mark`   | Relevance highlight in the current context                | Shows why an exact passage matters to the current question                                 | conditional; relevance is context-local, not evidence strength                                      |
| `bdi`    | Bidirectional-text isolation                              | Prevents unknown-direction names or identifiers from changing surrounding text order       | conditional for mixed-direction content                                                             |
| `bdo`    | Explicit bidirectional override                           | Forces direction when the source meaning requires it                                       | conditional; use only with known directionality evidence                                            |
| `span`   | Generic phrasing container                                | Carries language, traceability, or styling attributes when no semantic inline element fits | conditional; attributes do not replace visible explanation                                          |
| `br`     | Meaningful line break                                     | Preserves lines in an address, verse, or similarly line-sensitive content                  | conditional; not for paragraph spacing                                                              |
| `wbr`    | Permitted line-break opportunity                          | Keeps long identifiers readable without changing their value                               | conditional                                                                                         |
| `ins`    | Addition to the document                                  | Shows a visible, provenance-bound addition in a comparison or revision view                | conditional; use `cite`/`datetime` attributes when source and time are known                        |
| `del`    | Removal from the document                                 | Shows a visible, provenance-bound removal without erasing history                          | conditional; not a substitute for the current conclusion                                            |

## Tables

| Element    | Standard meaning                      | Artifact or handoff use                                                       | Disposition                                                                    |
| ---------- | ------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `table`    | Two-dimensional tabular relationships | Compares repeated fields across alternatives, evidence, or states             | conditional; direct `caption` and header cells required, never for page layout |
| `caption`  | Table title or explanation            | Tells the reader what comparison the table represents                         | required for every admitted table                                              |
| `colgroup` | Semantic group of table columns       | Applies shared column structure when the grouping itself helps interpretation | conditional; not required for simple tables                                    |
| `col`      | One or more table columns             | Carries column-span or presentation metadata inside `colgroup`                | conditional; cannot carry cell content                                         |
| `thead`    | Group of table header rows            | Separates the comparison dimensions from data rows                            | conditional but recommended for non-trivial tables                             |
| `tbody`    | Group of table body rows              | Groups one coherent set of compared records                                   | conditional; multiple bodies need an explained grouping                        |
| `tfoot`    | Group of table footer rows            | Holds totals or closing comparisons that semantically apply to the table      | conditional; do not use as a visual sticky footer only                         |
| `tr`       | Table row                             | Groups header or data cells for one record or dimension                       | admitted only inside the table row-group model                                 |
| `th`       | Table header cell                     | Names the scope of a row or column relationship                               | required for admitted tables; use `scope` where it disambiguates association   |
| `td`       | Table data cell                       | Supplies a value at a declared row/column intersection                        | admitted; complex spanning must remain understandable from headers             |

## Disclosures And Status Indicators

| Element    | Standard meaning                        | Artifact or handoff use                                                                                          | Disposition                                                                     |
| ---------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `details`  | Disclosure widget for optional detail   | Keeps supplementary derivation, examples, or raw observations available without dominating the primary narrative | conditional; first child `summary`; never conceal required rationale or limits  |
| `summary`  | Visible label for `details`             | Names what will be revealed and why it is relevant                                                               | required as the first child of every admitted `details`                         |
| `meter`    | Scalar measurement within a known range | Shows an observed bounded quantity such as coverage, not an aggregate quality score                              | conditional; declare range/value and explain interpretation in visible prose    |
| `progress` | Completion progress for a task          | Shows observed work completion when a measurable total exists                                                    | conditional; declare value/max and visible status; never infer phase acceptance |
| `dialog`   | Dialog box or window                    | Represents transient application interaction, not durable report structure                                       | not admitted                                                                    |

## Images, Media, And Foreign Content

| Element       | Standard meaning                                 | Artifact or handoff use                                                            | Disposition                                                                                                 |
| ------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `img`         | Image with a textual alternative                 | Embeds a local evidence image, diagram, or rendered result                         | conditional; portable local source and non-empty `alt`; use `figure` when it is referenced as an exhibit    |
| `picture`     | Responsive image source selection                | Offers alternate local renditions while retaining one `img` fallback and meaning   | conditional; each source must be portable and the final `img` carries the alternative text                  |
| `source`      | Candidate media or image source                  | Supplies local format or viewport alternatives to `picture`, `audio`, or `video`   | conditional; only inside one of those parents and never as standalone evidence                              |
| `audio`       | Audio player                                     | Carries a local audio observation when sound itself is material                    | conditional; controls, visible description, and a transcript reference are required                         |
| `video`       | Video player                                     | Carries a local visual-temporal observation when motion or sequence is material    | conditional; controls, visible description, and caption/description track are required                      |
| `track`       | Timed text track                                 | Adds captions, subtitles, or descriptions to admitted media                        | conditional; valid kind, language/label where applicable, and portable local source                         |
| `map`         | Image-map definition                             | Creates coordinate-dependent navigation that is difficult to preserve and validate | not admitted; use visible links or an annotated figure                                                      |
| `area`        | Link region in an image map                      | Hides link meaning behind coordinates                                              | not admitted                                                                                                |
| `canvas`      | Scriptable bitmap surface                        | Has no durable semantic content without executable drawing state                   | not admitted; use a materialized image or SVG under a separate profile                                      |
| `iframe`      | Embedded child browsing context                  | Imports mutable external or nested document state                                  | not admitted                                                                                                |
| `embed`       | Embedded plugin content                          | Depends on an external runtime/plugin                                              | not admitted                                                                                                |
| `object`      | External resource, nested page, image, or plugin | Has ambiguous behavior and external runtime dependencies                           | not admitted                                                                                                |
| `MathML math` | Root of embedded mathematical markup             | Can preserve mathematical structure beyond HTML text                               | not admitted by v1; requires a separately validated foreign-content profile and textual equivalent          |
| `SVG svg`     | Root of embedded vector graphics                 | Can preserve structured diagrams and vectors                                       | not admitted by v1; requires a separately validated SVG safety/accessibility profile and textual equivalent |

## Forms And Application Controls

The following elements express data entry, submission, or application state.
They are catalogued so an Agent does not misuse them as rich-looking report
cards. The inert report profile does not submit input or create workflow
effects, so all are **not admitted**:

| Element           | Standard meaning                      | Why it is not an artifact-handoff expression                                   |
| ----------------- | ------------------------------------- | ------------------------------------------------------------------------------ |
| `form`            | User-submittable form                 | Implies an effect endpoint and mutable user input                              |
| `button`          | Button control                        | Implies an action the static artifact cannot own                               |
| `input`           | Single-purpose form control           | Captures mutable state outside the source contract                             |
| `textarea`        | Multiline text control                | Captures untracked user-authored state                                         |
| `select`          | List-box control                      | Presents a choice without an admitted decision/effect contract                 |
| `option`          | Choice inside a list control          | Has no independent report meaning                                              |
| `optgroup`        | Group of choices                      | Organizes mutable choices rather than evidence                                 |
| `datalist`        | Suggested values for an input         | Depends on an input interaction                                                |
| `label`           | Caption for a form control            | Its meaning depends on an admitted control                                     |
| `fieldset`        | Group of form controls                | Groups an interaction, not narrative content                                   |
| `legend`          | Caption for a fieldset                | Depends on an admitted fieldset                                                |
| `output`          | Calculated form result                | Implies calculation state; materialize the result as evidence or prose instead |
| `selectedcontent` | Rendered content of a selected option | Mirrors transient selection state and has limited implementation maturity      |

## Extension Mechanisms

| Element                    | Standard meaning                 | Artifact or handoff use                                                         | Disposition                                                                |
| -------------------------- | -------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `slot`                     | Shadow-tree insertion point      | Depends on component runtime and hidden composition                             | not admitted                                                               |
| autonomous custom elements | Author-defined element semantics | Require a registered implementation and consumer agreement outside this profile | not admitted; propose a separate owned profile rather than inventing a tag |

## Narrative Handoff Composition

An Agent-to-Agent handoff may use this semantic progression when those
sections are material; it is a reasoning aid, not a fixed template:

1. `purpose_scope` explains the requested outcome, consumer decision,
   non-goals, and effect boundary.
2. `context` relates the active task to admitted domain background, prior
   decisions, neighboring constraints, stakeholders, and vocabulary.
3. `method` explains observable acquisition or transformation steps and their
   limits.
4. `evidence` uses prose plus the smallest suitable structures—quotations,
   figures, tables, lists, media, or technical examples.
5. `analysis` states relationships, alternatives, counterevidence, assumptions,
   and implications instead of listing properties.
6. `decision` states the bounded conclusion and tradeoffs without implying
   activation or acceptance.
7. `limitations_unknowns` keeps omissions, conflicts, invalidation conditions,
   and missing owners visible.
8. `validation`, `provenance`, and `next_actions` make checks, derivation, and
   the next bounded checkpoint inspectable.

Each section remains understandable in document order. `details` may hold
optional depth, but the receiver must not need to expand it to discover the
handoff's objective, conclusion, constraints, material evidence basis,
uncertainty, or requested next decision.

## Source Basis

- [WHATWG element index](https://html.spec.whatwg.org/multipage/indices.html#elements-3)
  provides the conforming element inventory and concise element meanings.
- [WHATWG content categories](https://html.spec.whatwg.org/dev/dom.html#kinds-of-content)
  explains how metadata, flow, sectioning, heading, phrasing, embedded,
  interactive, and palpable content participate in the content model.
- [WHATWG obsolete features](https://html.spec.whatwg.org/multipage/obsolete.html#non-conforming-features)
  identifies legacy elements that conforming documents must not use.
- [W3C WAI page structure](https://www.w3.org/WAI/tutorials/page-structure/)
  explains how regions, headings, and content structure make relationships
  perceivable and navigable.

These sources define Web-platform meaning. Repository authority, artifact
lifecycle, role ownership, and handoff effects remain governed by their native
contracts.

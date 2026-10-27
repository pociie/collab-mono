# PDF Publication Validation Protocol

## Freeze Before Rendering

Freeze the dataset, audience, canonical HTML contract, page size, stylesheet,
local assets, fonts, toolchain, reference roles, thresholds, required checks
and permitted waivers. A design link or generated mood board is inspiration
only until its rules are expressed as observable measurements.

Use one semantic HTML manuscript as the mutable source. The renderer derives
PDF bytes and a receipt; it cannot edit listing facts, ordering, labels,
limitations or source links.

## Reference Conformance

For each required reference rule record:

- `principle`, `visual_target`, or `accessibility_standard` role;
- target element and requirement;
- measurement and actual result;
- pass, fail, unavailable or waived state;
- evidence reference; and
- for a waiver, owner, reason, user impact and expiry.

Do not claim pixel parity without an explicit visual target. Principle-based
references are assessed through declared structure and token measurements.

## Actual PDF Ladder

Validate the final PDF candidate, not only the HTML or CSS:

1. bind and hash the exact bytes;
2. extract text from the PDF;
3. render and inspect every page;
4. check clipping, overflow and page count;
5. check link annotations, title, language and metadata;
6. inspect tags, table structure and reading order where tooling permits;
7. measure all used text-color/background pairs;
8. measure minimum body and table font sizes;
9. inspect numeric comparison-column alignment;
10. verify per-listing freshness is visible;
11. compare every included listing and limitation with the frozen dataset; and
12. record qualified PDF/UA or PDF/A results separately from tag presence.

Unavailable accessibility tooling is an explicit limitation. It cannot be
converted into a pass by the existence of tags.

Invoke the run checker with the real HTML/PDF paths, byte-bound extracted PDF
text, typed PDF-validation tool receipt and the separately accepted
request/profile digests. The receipt binds the source-PDF digest,
extracted-text digest, tool/version, invocation-evidence digest, page count and
ordered rendered-page digests. Do not use
`--synthetic-fixture` outside the tracked examples. A path-like reference alone
is not materialization evidence.

The receipt is represented evidence, not self-authenticating proof. The
read-only independent validator corroborates the tool invocation and rendered
outputs. A receipt that does not bind the candidate PDF and extracted text, or
a `pass` review that retains any open finding, prevents completion.

Digest the reference results, actual-PDF audit and its limitations together.
Bind both that audit digest and the PDF byte digest into the native review
architecture and independent result; otherwise later audit edits invalidate
the review.

## Settlement

A required failure without a valid, unexpired waiver prevents `complete`. A PDF repaired
after validation is a new candidate with a new digest and requires a fresh
audit. The validator reports findings and never repairs or accepts the file.

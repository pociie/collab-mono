# Phase 40: Unicode And Model-Based Regression

- Phase ID: `phase-40-unicode-and-model-based-regression`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `10`
- Owner: `privacy-compatibility-and-test-owners`
- Predecessor phase: `phase-30-phase-topology-and-policy-separation`
- Successor phase: `phase-50-non-runtime-adoption-decision`
- Canonical state ref: `.collab/memory/loop-operation-modeling-framework-qualification/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `1`

## Purpose

Define the Unicode connection and composed-token policy as a testable domain
boundary and qualify property/model-based tests without modifying or accepting
the held six-mode revision 9 candidate implicitly.

## Entry Gate

- Phase 30 candidate and transition are accepted and settled;
- the exact held checker candidate and rejection fingerprint are frozen;
- privacy and compatibility reviewers agree on positive/negative oracle roles;
- test-only dependency and corpus boundaries are selected.
- revision 1 through revision 9 candidate/review resources are terminal and
  settled;
- the revision 10 replan is owner-authorized from the deterministic replay and
  oracle-separation rejection, with a removed domain privacy assertion,
  runtime-dependent domain oracle, weakened fixed matrix, changed seed to hide
  the replay, held-checker mutation, and runtime integration explicitly
  prohibited.

## Inputs And Evidence

- existing locator/URI/query/runtime-handle checker and regression tests;
- revision 4-9 privacy/compatibility findings;
- accepted Phase 10 responsibility and Phase 30 policy boundaries;
- ECMAScript Unicode property and selected property-testing tool evidence.
- accepted DDD/test architecture contract and current Vitest inventory;

## Owned Scope

- Unicode connector, opaque-handle, locator, and composed-token domain test
  models in the qualification tool;
- provider-neutral reference-span and local-tail boundary parsing for the
  bounded locator model, without importing or modifying the held checker;
- deterministic generators, shrinkable properties, seed/replay receipts, and
  regression fixtures;
- a report comparing the qualification model with the held checker;
- only an explicitly approved later checker correction after a separate
  replan/ownership decision.

## Non-Scope

- silently changing revision 9, accepting its candidate, storing generated
  sensitive examples, Unicode normalization of unrelated content, general i18n,
  runtime redaction, or production sanitizer behavior;
- framework runtime activation.

## Allowed Task Kinds

- one `test_model_writer` and dependent read-only privacy/compatibility lanes;
- bounded correction for a unique generator/oracle fingerprint;
- transition-only work after exact-candidate validation and settlement.

## Execution Contract

Keep sensitive-positive and safe-negative generators separate. Bind every
failure to tool version, seed, property ID, minimal sanitized counterexample,
and oracle revision. A generated example is evidence, not an accepted rule.
Model the selected Unicode connection profile and classification result as
immutable domain values and keep classification in a framework-independent
policy. Start with named fixed examples, then generate inputs through a
test-adapter arbitrary. Compare direct `fast-check` with `@fast-check/vitest`
and select the smallest maintainable integration; do not let either package
define the oracle.

Revision 2 replaces whole-token URL/query masking with typed spans. Each span
must preserve its start, end, and reference kind so the domain policy can
distinguish structural slashes, repository-relative content, explicit local
assignments, and composed local tails. Balanced delimiters stay compatible;
unmatched delimiters and Unicode punctuation before an absolute locator are
privacy boundaries. Lists may describe delimiter pairing, but they may not be
used as a substitute for the Unicode punctuation category or span semantics.

Revision 3 treats `cwd`, `dir`, `directory`, `file`, `filepath`, `home`,
`local`, `path`, `root`, `source`, and `uri` as explicit local-assignment keys
for both `=` and `:` forms when followed by absolute locator syntax. The parser
must distinguish that assignment grammar from a non-local parameter whose
value happens to begin with `file:/`, such as `next=file:/docs/start`.

Revision 4 requires exact identifier boundaries around those keys. Unicode
letters, marks, numbers, connector punctuation, and the hyphen are identifier
continuations here, so `profile_file`, `remote-file`, and `my_path` cannot be
reinterpreted as the shorter owned keys. The safe `next=file:/docs/start`
parameter is represented as its own bounded reference span and must remain safe
through the composed policy, while later explicit assignments or hard local
tails remain visible.

Revision 5 uses one domain predicate for Unicode identifier continuation in
both exact-key and composed-tail decisions. Every connector-punctuation code
point continues an identifier and therefore is not a hard local-tail boundary.
The bounded safe-file span admits the initial `file:/` scheme but excludes a
later colon or bare percent boundary. A protected span may suppress only a
locator match fully contained by that span; partial overlap cannot hide a later
drive, file, UNC, POSIX, explicit-assignment, or hard-tail locator.

Revision 6 makes that predicate the structural owner rather than a documented
claim: assignment and direct-locator scanners must call the same boundary
policy and may not repeat its Unicode class. Locator suppression is decided by
the most specific safe span (`file_parameter` or `pattern`), never merely by an
enclosing HTTP/profile URI. A safe file parameter nested in a URI remains
compatible, while a later colon-delimited POSIX, Unicode POSIX, file URI,
drive, root-backslash, UNC-backslash, or UNC-slash tail remains visible.

Revision 7 closes the remaining generic POSIX slash escape from that owner.
Previous-code-point and repository-prefix decisions must use the injected
identifier policy, including `Mark`, every `Connector_Punctuation`, astral
letters, and the existing hyphen rule. The correction is limited to the final
slash/repository-relative branch and branch-isolated tests; it does not replace
the bounded model with a general path parser.

Revision 8 makes `unicode-connection/v1` stable across the repository's
supported Node 22.22 Unicode 16 baseline and the observed Node 22.23 Unicode 17
minor. The domain profile owns the compact Unicode 17 additions for L/M/N/Pc;
token and locator policies compose that profile instead of maintaining two
runtime-dependent property expressions. No root runtime, engine, manifest,
lockfile, CI, or generated-output version is changed.

Revision 9 applies the same version-stability rule to hard-tail punctuation.
The domain owns the Unicode 17 punctuation projection over the supported
Unicode 16 baseline, and every composed-tail decision delegates to that
policy. The deterministic corpus must contain exactly 832 hard-tail punctuation
code points on both supported Node minors. Together with explicit colon and
percent probes, those 834 boundaries must exercise the fixed 26,688-case
four-wrapper/eight-locator matrix. A test adapter may enumerate the runtime
table and add the fixed source-backed delta, but it may not define the domain
oracle or hide a count mismatch.

Revision 10 separates the generated privacy oracle from held-checker comparison
evidence. The `composed-local-tail-v2` property must assert the domain policy
only; exact held-checker divergence remains in the fixed 26,688-case matrix and
version-aware sanitized fixtures. The Node 22.22 replay path `2479:0` is a
required regression and must pass without changing seed `40003`, run count, or
the domain privacy outcome.

## Observation

Record Unicode property profile, generator coverage classes, seeds, shrink
results, privacy false negatives, compatibility false positives, state-path
coverage, limitations, candidate identity, validation, and settlement.

## Completion Contract

- Unicode letters, marks, decimal digits, connector punctuation, astral code
  points, balanced delimiters, URI-safe punctuation, and hard-tail punctuation
  have explicit oracle coverage;
- connected Unicode suffixes are distinguished from terminal handle
  punctuation;
- actual Unicode local locators and opaque handles remain prohibited;
- URI, profile, query, pattern-literal, and repository-relative spans have
  explicit compatible cases and cannot hide a later local locator;
- the independent 127-case safe matrix has no false positives, including bare
  `next=file:/docs/start`, larger identifier keys, and their Unicode boundary
  variants;
- the 7,040-case safe-file/later-assignment matrix, all Unicode connector-
  punctuation prefixes, and the minimized colon, drive, and percent tails have
  no false negative or false positive;
- the independent 96-case nested-span containment matrix has no false
  negatives, including HTTP and profile wrappers, colon delimiters, and every
  selected locator form;
- the source contains one domain-owned identifier-continuation declaration and
  every exact-assignment, direct-locator, and composed-tail boundary delegates
  to it;
- the generic POSIX slash and repository-prefix branch delegates to the same
  policy with code-point-aware lookup, and the independent 7,845-case
  compatibility probe has no false positives;
- Node 22.22.0 and Node 22.23.1 produce the same `unicode-connection/v1`
  decision for the fixed Unicode 17 corpus; the 4,699-code-point L/M/N delta,
  including 42 marks, has explicit range/count and primary-source evidence;
- Node 22.22.0 and Node 22.23.1 produce the same Unicode 17 punctuation
  decision; the one-code-point punctuation delta, exact 856 punctuation count,
  exact 832 hard-tail corpus plus colon/percent probes, and 26,688-case fixed
  privacy matrix have primary-source and regression evidence;
- all declared delimiter pairs cover balanced and unmatched directions, and a
  full Unicode punctuation-tail cross-product is checked against the held
  privacy boundary;
- generated failures are reproducible and sanitized;
- the documented locator replay `FAST_CHECK_LOCATOR_TAIL_PATH=2479:0` passes on
  Node 22.22.0 and preserves `U+10ED0` as a domain-prohibited, held-comparison-
  divergent case;
- fixed examples document the ubiquitous-language cases before generated
  coverage, and minimized failures become explicit regression fixtures;
- fixture builders, generated values, and returned classification snapshots
  are mutation-isolated;
- dependency choice records runner compatibility, seed/path/replay behavior,
  shrink clarity, maintenance cost, and rollback;
- the held checker is not changed without a separate approved correction;
- independent privacy and compatibility reviews accept the exact candidate.

## Stop Conditions

Stop on ambiguous oracle ownership, unsanitized counterexample, non-replayable
failure, normalization assumption, privacy/compatibility conflation, held-plan
mutation, framework leakage, or exhausted retries.

## HITL Conditions

Require HITL to accept residual privacy risk, modify the held checker, select a
Unicode normalization policy, waive an oracle conflict, or proceed without
independent privacy and compatibility review.

## Worker Settlement

Settle generators, seeds, minimized fixtures, review lanes, dependency effects,
and any proposed external correction before transition. Unknown sensitive
content blocks publication.

## Validation

Run deterministic property replay, fixed regressions, privacy/compatibility
matrices, topology model tests, package typecheck/test, sensitive-content
inspection, `git diff --check`, and `npm run fitness`. Independent reviewers
bind the exact candidate and generator revision.

## Retry And Replan

Revision 10 permits one exact candidate after the owner-authorized replan. A
repeated fingerprint, any rejection, or changed privacy oracle requires a new
phase revision and HITL; no equivalent correction task is created.

## Revision 2 Replan Evidence

Revision 1 candidate 1 was rejected because it recognized only enumerated local
roots. Correction 1 removed that enumeration but masked complete URI and query
tokens, so unmatched delimiters and most Unicode punctuation-delimited local
tails became invisible. The privacy reviewer reproduced three minimal misses,
all 13 unmatched-opening cases, and 17,472 of 20,184 Unicode punctuation-tail
combinations at exact correction fingerprint
`sha256:e45fe7aa421dd85e449e9962b472b3dcaaa7c549fbc8841c4aa936a0341d569c`.
Compatibility accepted its declared matrix, but privacy rejection controls the
combined decision. Revision 2 therefore selects the span-aware alternative and
retains the narrower/removal alternative only as rollback.

Revision 2 closed the delimiter and punctuation-tail boundary and passed its
privacy lane, but its independent compatibility/maintenance lane found 35
false negatives in a 66-case adversarial assignment matrix. The missing
`source` key and colon-form assignment grammar affected HTTP, profile, and query
spans; the held checker shared the gap. Revision 3 therefore makes the domain
assignment boundary stronger than the held comparison where privacy requires
it, while preserving the accepted safe-reference matrix.

Revision 3 closed all known privacy misses and passed a 616-case required
matrix, 132,000 boundary/context mutations, 20,184 punctuation combinations,
and the independent privacy review. Its compatibility review nevertheless
found 13 false positives in a 127-case safe matrix. The assignment boundary
treated underscore and hyphen as separators, so larger identifiers such as
`profile_file`, `remote-file`, and `my_path` exposed false owned-key suffixes;
the explicit-policy exception for bare `next=file:/docs/start` also did not
survive the composed bare-locator scan. Revision 4 selects exact identifier
boundaries plus a narrow typed safe-file-parameter span. Whole-token masking or
weakening the accepted privacy matrix is not an admissible alternative.

Revision 4 corrected ASCII underscore/hyphen suffix matching and carried bare
`next=file:/docs/start` through the composed policy, but two independent
reviews rejected the exact candidate. The compatibility lane found nine false
positives because non-ASCII connector punctuation was still treated as a hard
tail. The privacy lane found 1,100 false negatives in a 7,040-case later-
assignment matrix because the safe-file span included later colons and because
partially overlapping drive/file matches were suppressed; seven percent-tail
locators were also hidden. Revision 5 unifies the identifier predicate, narrows
the safe span, requires full containment for suppression, and promotes those
minimal cases into fixed and generated regressions.

Revision 5 passed all previously declared behavioral matrices, including the
7,040 later-assignment cases and Unicode connector coverage, but both exact-
candidate reviewers rejected it. Compatibility inspection found that the
assignment and direct-locator regular expressions repeated the Unicode
continuation class instead of delegating to the claimed single owner. Privacy
inspection then found 14 false negatives in a 96-case nested-span matrix: an
outer HTTP/profile URI span fully contained and suppressed a later local
locator after `next=file:/docs/start`. Revision 6 therefore centralizes the
boundary predicate structurally and gives specific safe spans precedence over
outer reference containers; weakening safe-file compatibility or local-tail
privacy is not an admissible alternative.

Revision 6 centralized the assignment, direct-locator, and composed-tail
boundary policy and closed every known nested-span privacy miss: independent
review passed 26,688 nested-tail combinations and all 7,040 later assignments.
Both reviewers nevertheless reproduced the same remaining compatibility gap.
The final generic POSIX slash branch still used a local `Letter|Number` test and
the repository-prefix grammar still repeated a narrower character set. An
independent 7,845-case probe found 29 false positives for combining marks and
non-ASCII connector punctuation, and a branch-isolated spy observed no calls
to the injected policy. Revision 7 selects the reviewers' narrow alternative:
delegate only those two decisions to the existing code-point-aware policy and
retain all accepted privacy matrices unchanged.

Revision 7 delegated the final generic slash/repository-prefix branch and
passed the privacy lane's 26,688 nested tails, 7,040 assignments, 7,845
compatibility cases, and 5,230 post-compatibility privacy cases. Compatibility
review rejected the candidate on the repository's lower supported minor:
Node 22.22.0 exposes Unicode 16 while Node 22.23.1 exposes Unicode 17. The
runtime-enumerated test generated only 7,719 cases on 22.22 and a fixed Unicode
17 replay found 126 false positives for 42 newly assigned marks. Revision 8
selects a compact domain-owned Unicode 17 delta for all relevant category
additions—4,699 code points in 27 contiguous ranges—shared by both policies.
Raising the runtime or lowering the oracle is not an admissible alternative.

Revision 8 stabilized every relevant Unicode 17 connection addition and passed
the compatibility/maintenance lane on both supported Node minors: 4,699 fixed
delta decisions and exactly 7,845 locator cases. Its privacy lane nevertheless
found 12 false negatives in the fixed 26,688-case hard-tail matrix on Node
22.22.0. Unicode 17 adds `U+10ED0` as `Po`, but the composed-tail branch and
test corpus both used the runtime `\p{P}` table; HTTP and profile wrappers could
therefore hide six local-locator forms behind that boundary. Revision 9 selects
a domain-owned Unicode 17 punctuation projection and exact fixed corpus. A
Node upgrade, lowered matrix, locator-only exception, or runtime integration is
not an admissible alternative.

Revision 9 closed the 12 privacy misses and passed both runtimes' fixed
26,688-case matrix, the prior privacy matrices, and the independent privacy
lane. Its compatibility/maintenance lane nevertheless replayed the documented
fast-check property at path `2479:0` and exposed a test-contract error: the
generated privacy property required held-checker parity even though the held
checker deliberately remains runtime-version-dependent comparison evidence.
The default 240-run seed did not select the counterexample, but an extended run
did. Revision 10 removes that comparison assertion only from the generated
property and retains it in the exact fixed matrix and version-aware fixtures;
changing the domain oracle, seed, held checker, or runtime is not admissible.

## Blocked External Policy

Record missing Unicode/tool/source evidence with owner, observed version,
limitation, and wake condition. Reassess once after source/version change.

## Transition And Successor

Complete only from a digest-bound transition that preserves the held checker
boundary and selects Phase 50 revision 1.

## Rollback

Revert Phase 40 test models, fixtures, and test-only dependency changes. Keep
prior accepted phases and the held six-mode evidence intact.

## Evidence

Evidence includes Unicode profile, generator definitions, seed/replay records,
minimal sanitized regressions, comparison report, candidate commit/tree,
independent reviews, transition, and settlement.

## Outputs

- reusable Unicode/composed-token test model and property suite;
- held-checker comparison and optional separately gated correction proposal;
- Phase 40 candidate and transition or typed blocker/replan.

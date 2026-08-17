# Phase 40 Unicode And Property-Testing Qualification

- Status: `candidate`
- Scope: `offline_test_only`
- Domain profile: `unicode-connection/v1`
- Punctuation profile: `unicode-punctuation/v1`
- Locator profile: `bounded-local-locator/v2`
- fast-check version: `4.9.0`
- Held checker commit: `789a4f3c136fd43a5d2a97c74dca3258dcb87f02`
- Runtime integration: `prohibited`

## Decision

Use direct `fast-check` inside the existing Vitest suite. Do not add
`@fast-check/vitest`.

Direct integration supplies the required arbitrary composition, shrinking,
fixed seed, replay path, and failure reporting without adding another runner
connector or moving test lifecycle ownership away from Vitest. The optional
connector would reduce a small amount of test syntax, but it adds a dependency
and a second integration API without improving the domain oracle, privacy
boundary, or held-checker comparison. Rollback removes the test adapter and
`fast-check` dev dependency; fixed domain examples continue to run in Vitest.

## Responsibility Separation

| Concern                       | Owner                                      | Tool role                                                        | Excluded inference                                |
| ----------------------------- | ------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------- |
| Unicode connection categories | `UnicodeConnectionProfile` domain value    | generated characters exercise the profile                        | generator output cannot define a category         |
| Unicode hard-tail punctuation | `UnicodePunctuationProfile` domain value   | fixed corpus exercises punctuation boundaries                    | runtime Unicode data cannot weaken privacy        |
| opaque-handle privacy         | `ComposedRuntimeTokenPolicy` domain policy | properties explore prefix/core/tail combinations                 | a passing property does not authorize publication |
| bounded locator privacy       | `BoundedLocalLocatorPolicy` domain policy  | typed spans and fixed cases cover local forms and composed tails | this bounded model is not a general sanitizer     |
| reference-span parsing        | `ReferenceSpanScanner` domain service      | identifies URI, query, and regex ranges without hiding content   | a span is not an approval or privacy decision     |
| explicit local assignment     | `ExplicitLocalAssignmentPolicy` policy     | recognizes owned keys, separators, and absolute locator forms    | held-checker agreement cannot weaken privacy      |
| fixed regressions             | sanitized JSON fixture and domain tests    | Vitest reports deterministic outcomes                            | fixture text is not runtime evidence              |
| generation and shrinking      | fast-check test adapter                    | generate, shrink, and replay                                     | fast-check does not own expected semantics        |
| held-checker behavior         | read-only comparison adapter               | report agreement or divergence                                   | held behavior is not the domain oracle            |
| phase acceptance              | phase owner and independent reviewers      | all test output is evidence only                                 | no framework may transition the phase             |

The implementation uses immutable value objects for profiles and decisions,
policy composition instead of inheritance, a fresh immutable scenario builder
for fixed tests, and adapter-contained framework imports. No fast-check type
crosses the domain boundary.

## Selected Unicode Connection Profile

One code point connects a suffix when it is in Unicode general category
`Letter`, `Mark`, `Number`, or `Connector_Punctuation`. This explicitly covers
ASCII and non-ASCII letters, combining marks, decimal and non-decimal numbers,
connector punctuation, and astral letters. Hyphen, whitespace, hard-tail
punctuation, emoji, and URI separators do not become connection characters.

No normalization is performed. Canonically equivalent strings are evaluated as
their actual code-point sequences until a separate owner decision selects a
normalization policy.

`unicode-connection/v1` pins Unicode 17.0.0 semantics while the repository
continues to support Node 22.22.0, whose regular-expression property data is
Unicode 16.0.0. The profile therefore combines the runtime `L/M/N/Pc`
predicate with a domain-owned, deeply immutable Unicode 17 delta: 4,699 code
points in 27 non-overlapping contiguous ranges (4,644 letters, 42 marks, and 13
numbers). The range projection was derived from Unicode 17
`DerivedGeneralCategory.txt`; it is policy input rather than generated test
output. Both publication-token and locator-boundary policies compose this same
profile, so a Node minor's bundled Unicode database cannot silently change the
domain decision.

`unicode-punctuation/v1` applies the same stability rule to general-category
`Punctuation`. Unicode 17 adds one punctuation code point over Unicode 16,
`U+10ED0` (`Po`). The domain profile supplements the runtime predicate with
that source-backed, deeply immutable delta, producing exactly 856 punctuation
code points and 832 hard-tail punctuation code points on both supported Node
minors. URI-safe punctuation and connector punctuation remain excluded by the
bounded hard-tail policy.

## Deterministic Property Receipts

| Property ID                   |    Seed |  Runs | Generated dimensions                                          | Expected outcome                  |
| ----------------------------- | ------: | ----: | ------------------------------------------------------------- | --------------------------------- |
| `unicode-connected-suffix-v1` | `40001` | `240` | 9 prefixes, compact or UUID core, selected Unicode categories | connected vocabulary, allowed     |
| `opaque-runtime-tail-v1`      | `40002` | `240` | 9 prefixes, compact or UUID core, terminal/hard tails         | opaque runtime handle, prohibited |
| `composed-local-tail-v2`      | `40003` | `240` | URI/query prefixes, Unicode punctuation, 8 local-tail forms   | local locator, prohibited         |

Run the focused suite with:

```sh
npm --prefix apps/tools/loop-operation-modeling run test:publication-token
```

When fast-check reports a minimized replay `path`, reproduce it without
changing the seed:

```sh
FAST_CHECK_CONNECTED_SUFFIX_PATH='<reported-path>' \
  npm --prefix apps/tools/loop-operation-modeling run test:publication-token

FAST_CHECK_OPAQUE_TAIL_PATH='<reported-path>' \
  npm --prefix apps/tools/loop-operation-modeling run test:publication-token

FAST_CHECK_LOCATOR_TAIL_PATH='<reported-path>' \
  npm --prefix apps/tools/loop-operation-modeling run test:publication-token
```

After the oracle owner confirms a failure, replace any generated candidate with
a synthetic source-namespaced example, remove sensitive or machine-specific
content, add it to `unicode-composed-token-regressions.json`, and rerun both the
fixed and generated suites. Seeds and replay paths are diagnostic evidence, not
phase or runtime authority.

## Held-Checker Comparison

The held checker remains byte-for-byte outside this candidate. The comparison
adapter calls its exported report function only from a test and contrasts that
result with the domain-owned oracle.

| Sanitized case after a synthetic handle core | Domain oracle         | Held checker | Meaning                                      |
| -------------------------------------------- | --------------------- | ------------ | -------------------------------------------- |
| `-more`                                      | connected             | compatible   | existing ASCII behavior agrees               |
| `-한`                                        | connected             | prohibited   | compatibility false positive in held checker |
| combining mark after hyphen                  | connected             | prohibited   | compatibility false positive in held checker |
| Unicode number after hyphen                  | connected             | prohibited   | compatibility false positive in held checker |
| connector punctuation after hyphen           | connected             | prohibited   | compatibility false positive in held checker |
| astral letter after hyphen                   | connected             | prohibited   | compatibility false positive in held checker |
| terminal hyphen                              | opaque and prohibited | prohibited   | privacy behavior agrees                      |
| hard-tail punctuation                        | opaque and prohibited | prohibited   | privacy behavior agrees                      |

The divergence is a qualification finding, not permission to edit or accept the
held revision 9 candidate. A checker correction requires its own selected scope,
candidate fingerprint, privacy and compatibility review, and owner transition.

## Locator Coverage And Limits

Revision 1 candidate 1 relied on a local-root list. Correction 1 removed that
list but masked complete URI and query tokens, causing three minimal
privacy misses, all 13 unmatched-opening misses, and 17,472 of 20,184
Unicode-punctuation-tail misses. Both candidates were rejected.

Revision 2 introduces immutable `pattern`, `query`, and `uri` spans. The policy
examines content within URI and query spans for explicit assignments and hard
local-tail boundaries while protecting structural slashes and complete regex
literals. It prohibits arbitrary-root POSIX, Unicode POSIX, Windows, UNC,
file-URI, explicit assignment, and composed local-tail cases. The exhaustive
adapter comparison covers every selected Unicode punctuation character across
three reference prefixes and eight locator forms. All 13 declared delimiter
pairs cover unmatched opening, unmatched closing, and balanced directions.

Revision 3 adds a domain-owned assignment grammar for `cwd`, `dir`,
`directory`, `file`, `filepath`, `home`, `local`, `path`, `root`, `source`, and
`uri`, accepting both `=` and `:` before POSIX, Unicode, drive, backslash, UNC,
or file-URI forms. A canonical 66-case HTTP/profile/query matrix is entirely
prohibited by the domain policy and deliberately records 24 cases where the
held checker remains weaker. The three independently minimized assignment
misses are sanitized fixed fixtures. `next=file:/docs/start` remains compatible
because `file:` is the value of an unrelated safe parameter, not an assignment
key at that boundary.

Revision 4 closes the compatibility boundary discovered by the independent
127-case safe matrix. Owned assignment keys now require an exact boundary where
Unicode letters, marks, numbers, connector punctuation, and hyphen continue the
larger identifier. This keeps `profile_file`, `remote-file`, `my_path`, and
Unicode-prefixed variants compatible inside URI, profile, and query spans. A
separate `file_parameter` span recognizes only the bounded
`next=file:/docs/start` form; it ends before query, delimiter, or Unicode hard-
tail punctuation so a later `path=/...`, unmatched delimiter tail, or composed
local locator remains visible. The accepted 616-case privacy matrix is not
weakened.

Revision 5 corrects the safe-span and Unicode-connector inconsistencies found
by the next independent reviews. One identifier-continuation predicate now
owns letters, marks, numbers, every `Connector_Punctuation` code point, and the
ASCII hyphen for both exact-key and hard-tail decisions. The `file_parameter`
span admits the initial `file:/` scheme but stops before later colon or bare
percent boundaries. Locator suppression requires full containment rather than
any overlap, so `next=file:/docs/start:path:/...`, a partially overlapping
`C:/...`, a later file/UNC/POSIX locator, and `%/...` remain prohibited. Fixed
fixtures and a 7,040-case later-assignment matrix retain those distinctions.

Revision 6 closes two independent-review gaps in revision 5. The Unicode
identifier-continuation rule is now an injected domain policy used by span,
assignment, direct-locator, and composed-tail scanners; scanner regular
expressions no longer repeat the Unicode category class. Locator suppression
gives a specific `file_parameter` or `pattern` span priority and does not treat
an enclosing HTTP/profile URI as sufficient protection. Two minimized nested-
span fixtures and a 96-case matrix across bare, HTTP, profile, and query
wrappers, three boundaries, and eight locator forms retain later-tail privacy
without weakening `next=file:/docs/start` or ordinary URI compatibility.

Revision 7 closes the final boundary-owner escape identified by both revision
6 reviewers. Generic POSIX slash and repository-prefix decisions now use the
same injected policy with code-point-aware lookup, so marks, non-ASCII
connector punctuation, astral letters, and hyphen retain repository-relative
compatibility. Direct safe cases and a branch-isolated spy test prove this path
actually calls the policy; the accepted 96 nested-span and 7,040 later-
assignment privacy matrices remain unchanged.

Revision 8 closes the supported-runtime drift found by the revision 7
compatibility reviewer. Node 22.22.0 exposed Unicode 16 data and produced only
7,719 compatibility decisions, while Node 22.23.1 exposed Unicode 17 and
produced 7,845; the missing 42 marks caused 126 false positives across the
three locator contexts. The domain profile now owns the complete 4,699-code-
point Unicode 17 `L/M/N/Pc` delta over the Unicode 16 baseline. A fixed 42-mark
corpus makes the compatibility matrix exactly 7,845 on both runtimes, and an
exhaustive range test verifies every pinned delta decision. This correction
does not change `.nvmrc`, engine constraints, manifests, lockfiles, CI, the
held checker, or any runtime integration surface.

Revision 9 closes the remaining runtime-dependent privacy branch discovered by
the revision 8 privacy reviewer. The composed-tail policy previously called
runtime `\p{P}` directly, so Node 22.22.0 did not recognize Unicode 17
`U+10ED0` and missed 12 HTTP/profile local-tail cases. A separate immutable
`UnicodePunctuationProfile` now owns general punctuation, while
`UnicodeHardTailPunctuationPolicy` owns the bounded exclusions and is injected
into every direct/span composed-tail decision. The adapter builds a fixed
832-code-point hard-tail corpus by supplementing the runtime enumeration and
then tests 834 boundaries (the corpus plus explicit colon and percent) across
four wrappers and eight locator forms: exactly 26,688 domain decisions on both
supported Node minors. Two sanitized fixtures retain the minimized HTTP and
profile failures; held-checker differences remain comparison evidence only.

Revision 10 closes an oracle-separation defect in the generated property. The
fixed Unicode 17 corpus made `U+10ED0` reachable, but the fast-check callback
still required the runtime-dependent held checker to agree with the domain
privacy oracle. The default 240 runs did not select that value; an extended run
minimized it to seed `40003`, path `2479:0`. The generated property now asserts
only `BoundedLocalLocatorPolicy`, while the exact 26,688 matrix and version-
aware fixtures retain held-checker comparison. A dedicated replay test executes
`2479:0` on every suite run. This changes no production policy and does not
reinterpret held behavior as domain authority.

The compatible matrix retains repository-relative references, numeric ratios,
dot-relative references, balanced ASCII/full-width/CJK delimiters, regex
literals, and ordinary `http`, `https`, `profile`, and query references using
URI-safe punctuation. This distinction is owned by the domain policy; the held
checker is a read-only comparison oracle for this qualification.

This policy is deliberately not a general sanitizer. It neither normalizes
Unicode nor claims complete URL, path, or internationalization semantics. Any
expansion needs new fixed examples, privacy/compatibility arbitration, property
coverage, and independent review.

## Maintenance And Refresh

Refresh this decision on a fast-check major version, Vitest runner strategy
change, Unicode category-profile change, normalization decision, held-checker
revision, or any newly minimized counterexample. Keep `fast-check` in
`devDependencies`, keep package exports closed, and fail review if generated
examples include real handles, locators, credentials, private paths, or runtime
state.

Primary Unicode source observed 2026-08-18:
[Unicode 17 Derived General Category](https://www.unicode.org/Public/17.0.0/ucd/extracted/DerivedGeneralCategory.txt).
The minimized punctuation delta is also bound to
[Unicode 17 UnicodeData](https://www.unicode.org/Public/17.0.0/ucd/UnicodeData.txt).

# Loop Operation Modeling Tool

Package: `@collab/tool-loop-operation-modeling`

## Boundary

Private, report-only engineering tool under
`apps/tools/loop-operation-modeling`. It qualifies replaceable document,
topology, and property-test adapters without becoming a product runtime.

The bounded non-runtime dispositions, ownership, rollback, and refresh rules
are recorded in the
[Non-Runtime Framework Adoption Decision](references/non-runtime-adoption-decision.md).

## Responsibilities

- own immutable provider-neutral operation-document graph values;
- expose application ports and use cases for bounded synthetic graph analysis;
- keep Langium, XState, filesystem, CLI, and test generators in adapters;
- emit diagnostics and transition candidates with no authority effect.

## Does Not Own

Operational phase state, authority, approval, acceptance, settlement, Git,
runtime effects, existing Markdown/JSON canonical documents, LSP, watchers, or
production routing.

## Provided Collaborations

- document graph inspection and affected-document candidates;
- pure phase-topology evaluation guarded by framework-independent authority,
  approval, settlement, and evidence-freshness decisions;
- deterministic Unicode/property-test qualification evidence.

## Consumed Collaborations

- explicit synthetic document inputs;
- immutable domain policy decisions;
- owner-defined test oracles and exact seed/replay parameters.

## Public Surfaces

No public runtime package export. The package has a closed root `exports` map
and exposes only its private CLI and package-local build/test commands.

The CLI accepts explicit files only. It never discovers a workspace, starts a
watcher, or creates a language server. Its agent-facing surface is:

```sh
npm --prefix apps/tools/loop-operation-modeling run build
npx --no-install collab-loop-model capabilities --json
npx --no-install collab-loop-model graph inspect \
  --portable \
  --target-revision git-object:<exact-commit> \
  apps/tools/loop-operation-modeling/test-fixtures/valid-plan.loopop \
  apps/tools/loop-operation-modeling/test-fixtures/valid-phase.loopop \
  --changed planDoc
npx --no-install collab-loop-model phase evaluate \
  --request path/to/phase-evaluation-request.json
```

The pre-subcommand graph form remains a raw local compatibility surface:

```sh
node apps/tools/loop-operation-modeling/dist/adapters/inbound/cli.js \
  apps/tools/loop-operation-modeling/test-fixtures/valid-plan.loopop \
  apps/tools/loop-operation-modeling/test-fixtures/valid-phase.loopop \
  --changed planDoc
```

The JSON result is advisory. A zero exit status means no graph diagnostic was
classified as an error; it is not phase acceptance, approval, authority, or
settlement.

## Structure Notes

The package follows `domain/`, `application/`, `adapters/`, and `composition/`.
Framework-generated files are adapter-owned and reproducible.

## Qualified Dependency Slice

- `langium@4.3.1`: core parser, document builder, linker, and index services;
- `langium-cli@4.3.0`: deterministic grammar generation;
- `vitest@4.1.8`: retained repository test runner.
- `xstate@5.32.5`: pure statechart topology adapter only.
- `fast-check@4.9.0`: direct test-only generation, shrinking, and deterministic
  replay adapter; it does not own the Unicode or privacy oracle.

Explicit inputs are limited to 64 documents, 256 KiB UTF-8 per document, 4 MiB
UTF-8 aggregate, and no more changed-document identifiers than admitted
documents. A phase request is limited to 64 KiB UTF-8. The CLI checks file
metadata before reading and rechecks materialized UTF-8 bytes at the domain or
request boundary.

No Langium LSP module, filesystem workspace manager, watcher, actor runtime, or
product-runtime entry is composed.

The Phase 40 token model keeps Unicode connection, opaque-handle, and bounded
local-locator semantics in immutable domain policies. The locator policy uses
typed immutable URI, query, and regex spans rather than whole-token masking, so
structural slashes remain compatible while punctuation-delimited local tails
remain visible. A separate explicit-assignment policy recognizes `=` and `:`
forms, including the `source` key. Exact Unicode identifier boundaries prevent
larger keys such as `profile_file`, `remote-file`, and `my_path` from being
reinterpreted as owned assignments. A narrow typed span carries the declared
safe `next=file:/docs` parameter through the complete locator policy without
hiding later explicit assignments or hard local tails. Exact-key and composed-
tail decisions receive one injected `UnicodeIdentifierContinuationPolicy`,
including all connector punctuation, rather than repeating its Unicode class
in scanner regular expressions. The safe span ends before later colon or bare
percent boundaries. A specific safe span may protect its own locator syntax,
but an enclosing URI alone cannot hide a later local tail; the 96-case nested-
span matrix covers four wrappers, three boundaries, and eight locator forms.
Generic POSIX slash and repository-prefix decisions also use that injected
policy with code-point-aware lookup, retaining marks, connector punctuation,
and astral letters in repository-relative references.
`UnicodeConnectionProfile` pins Unicode 17 `L/M/N/Pc` decisions over the
supported Node 22.22 Unicode 16 baseline with a deeply immutable 4,699-code-
point, 27-range delta. This keeps the same domain decision on Node 22.22.0 and
22.23.1 without changing the repository runtime contract; the profile performs
no normalization and remains a bounded identifier-continuation policy rather
than a general Unicode or path framework.
`UnicodePunctuationProfile` separately pins the one Unicode 17 punctuation
addition over the supported Unicode 16 baseline. The injected
`UnicodeHardTailPunctuationPolicy` combines that profile with the bounded URI-
safe and connector exclusions; composed-tail scanners no longer query runtime
`\p{P}` directly. The fixed 832-code-point hard-tail corpus plus colon/percent
probes drives an exact 26,688-case four-wrapper/eight-locator privacy matrix on
both supported Node minors.
Generated composed-tail properties assert the domain policy only. Held-checker
agreement and known Unicode-version divergence remain in the exhaustive fixed
matrix and sanitized version-aware fixtures. Seed `40003`, replay path
`2479:0` is a permanent regression proving a generated `U+10ED0` case cannot
transfer oracle ownership back to the comparison adapter.
The direct `fast-check` adapter uses fixed seeds and optional replay paths;
`@fast-check/vitest` is not installed because the existing runner already
provides the required lifecycle and direct integration has the smaller
replaceable surface. The held six-mode checker is comparison evidence only and
is not modified or imported by the domain model.

The XState adapter uses `initialTransition` and `transition` only. It contains
no actor, action, invoke, timer, persistence, retry, or effect path. Legal edges
come from the frozen provider-neutral phase topology. XState receives only a
deeply frozen candidate/topology/policy projection; authority, approval,
settlement, freshness, failures, and evidence remain behind the application
port. The use case validates the provider result against retained pre-call
primitives. It accepts only own data properties, snapshots every untrusted field
once, and returns a topology rebuilt solely from trusted primitives. Separate
frozen admission and topology snapshots therefore prevent an adapter accessor,
proxy, or mutable result from creating, mutating, or strengthening authority or
acceptance.

## Validation

```sh
npm --prefix apps/tools/loop-operation-modeling run typecheck
npm --prefix apps/tools/loop-operation-modeling run test
npm --prefix apps/tools/loop-operation-modeling run build
npm --prefix apps/tools/loop-operation-modeling run check:generated
```

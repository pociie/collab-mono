# CLI Capability Contract

## Current Surface

Prepare the private package in a writer-owned or disposable validation
checkout. A read-only agent consumes an already prepared executable and must
not run the build implicitly.

```sh
npm --prefix apps/tools/loop-operation-modeling run build
npx --no-install collab-loop-model capabilities --json
```

Inspect explicit documents:

```sh
npx --no-install collab-loop-model graph inspect \
  --portable \
  --target-revision git-object:<exact-commit> \
  path/to/plan.loopop path/to/phase.loopop \
  --changed phase-document-id
```

Evaluate one pure phase candidate:

```sh
npx --no-install collab-loop-model phase evaluate \
  --request path/to/phase-evaluation-request.json
```

The pre-subcommand form remains a compatibility surface for raw local graph
inspection only:

```sh
npx --no-install collab-loop-model file.loopop --changed document-id
```

## Bounded Inputs

- at most 64 explicit documents;
- at most 256 KiB UTF-8 per document;
- at most 4 MiB UTF-8 aggregate;
- no more changed-document identifiers than admitted documents;
- at most 64 KiB UTF-8 for one phase-candidate request;
- one exact phase candidate with authority, approval, settlement, and evidence
  freshness records;
- every gate record contains a boolean decision, `sha256:` revision, and
  non-empty reason.

No command performs workspace discovery, network access, LSP activation,
watching, persistence, Git mutation, or phase-state mutation.

## Readiness And Exit Status

- `0`: a valid non-blocking report was emitted;
- `1`: a valid blocking diagnostic or denied phase candidate was emitted;
- `2`: usage, input, file, unsupported capability, or output failure.

Resolve `dist/adapters/inbound/cli.js`, package version, supported command, and
Node compatibility before use. If readiness is absent, keep the operation
selected-but-not-activated and report `capability_unproven`.

## Refresh Triggers

Refresh capability evidence after package, CLI schema, Langium grammar,
generated source, XState topology, Node support, input-limit, or output privacy
changes.

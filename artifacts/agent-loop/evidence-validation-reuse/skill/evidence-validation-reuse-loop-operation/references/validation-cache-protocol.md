# Validation Cache Protocol

## Scope Map

The validation scope map contains:

- validation definitions with stable ids and exact commands;
- input and configuration glob patterns;
- explicit secret-free environment fingerprints;
- cache policy and optional maximum age;
- `dependsOn` edges;
- path rules that map changed files to direct validation ids.

The impact graph starts with direct matches and follows reverse dependency
edges to all dependent validations. Unknown ids and cycles are invalid.

## Cache Key

The planner hashes canonical JSON containing:

- validation id and command;
- normalized cache policy;
- sorted resolved input paths and SHA-256 content hashes;
- declared environment fingerprint;
- run-resolved runtime fingerprint such as Node, Python, platform, and
  architecture identifiers;
- upstream validation ids and their current cache keys.

The source revision is retained as receipt provenance, but it is not a global
cache-key input. Adding the whole workspace revision would invalidate unrelated
validations and defeat impact-scoped reuse. Relevant source content must be
covered by the validation's input and configuration patterns instead.

The environment fingerprint is supplied by the operator or runtime adapter. It
must contain stable identifiers, not secrets. Relevant external state that
cannot be fingerprinted requires `mode: never`.

## Hit Rules

A receipt is reusable only when:

- its schema version, validation id, and cache key match;
- its result is `passed`;
- the current validation is cacheable and marked hermetic;
- any maximum age has not elapsed;
- the receipt JSON parses and contains the required fields.

Any uncertainty yields `execute`, never an optimistic hit.

## Recording

The recorder accepts a generated plan entry and a real execution result. It
writes one immutable-addressed receipt per validation id and cache key. It
verifies the plan hash and requires the selected cache root to match the exact
receipt path. A later write for the same key is rejected.
Failed, blocked, and cancelled receipts remain diagnostic evidence but are not
cache hits.

The scripts plan and record validation. They intentionally do not execute
commands, choose architecture, or claim downstream completion.

## Invocation

Create an impact and reuse plan:

```bash
python3 artifacts/agent-loop/evidence-validation-reuse/skill/evidence-validation-reuse-loop-operation/scripts/plan_validation_cache.py \
  --scope-map .collab/artifacts/example-workstream/_shared/validation-scope-map.json \
  --workspace-root . \
  --cache-root .collab/artifacts/validation-cache \
  --changed-paths path/to/changed-paths.json \
  --output .collab/artifacts/example-workstream/run-001/validation-plan.json \
  --source-revision revision-id
```

After executing one `execute` entry, record its real outcome:

```bash
python3 artifacts/agent-loop/evidence-validation-reuse/skill/evidence-validation-reuse-loop-operation/scripts/record_validation_receipt.py \
  --plan .collab/artifacts/example-workstream/run-001/validation-plan.json \
  --cache-root .collab/artifacts/validation-cache \
  --validation-id package-typecheck \
  --result passed \
  --duration-ms 12000 \
  --summary "redacted validation summary"
```

The cache root must be identical for planning and recording. Treat the command
printed in the plan as evidence to execute through the downstream loop's normal
tooling and approval rules; do not evaluate it through these scripts.

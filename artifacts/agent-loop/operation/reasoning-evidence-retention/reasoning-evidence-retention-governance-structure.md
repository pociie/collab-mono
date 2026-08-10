# Reasoning Evidence Retention Governance Structure

## Status And Purpose

- Status: `generated_pending_independent_validation`.
- Contract Acceptance Gate resolution: `policy_refs_only_activation_off`.
- Gate evidence: `gate_ff4e37039916`, authorized by `msg_8465f962d083`.
- Activation: `none`.

This package defines dormant schemas and report-only semantic checks for the
provider-honest reasoning-evidence retention contract. It stores no evidence,
opens no content store, creates no key, changes no database, activates no
provider capture, and grants no runtime authority.

## Artifact Layout

```text
artifacts/agent-loop/operation/reasoning-evidence-retention/
  reasoning-evidence-retention-governance-structure.md
  schemas/
    reasoning-evidence-metadata.schema.json
    sensitive-content-envelope.schema.json
    reasoning-evidence-audit-event.schema.json
  scripts/
    check_reasoning_evidence.py
    test_reasoning_evidence.py
    test_reasoning_evidence_schemas.cjs
```

The fake-only fixtures live inside the two test scripts so this bounded lane
does not create unowned fixture paths.

## Governing Contract

- [reasoning evidence retention contract](../../../loop-architecture/package/reasoning-evidence-retention-contract.md)
- [accepted recovery work order](../../../../docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/work-orders/six-mode-evidence-retention-recovery-operating-plan.md)
- [migration plan](../../../../docs/plan/agent-runtime/reasoning-evidence-retention-migration-plan.md)
- [runtime evidence policy catalog](../../../loop-architecture/package/runtime-evidence-policy-catalog.json)

The contract owns semantics. Schemas own portable record shape. The Python
checker owns report-only cross-record and no-echo checks. Tests prove only the
generated package behavior; they do not independently accept the contract.

## Role Separation

- Contract owner: freezes accepted semantics and deferred decisions.
- Schema/checker generator: materializes this package and reports exact bytes.
- Independent validator: reviews privacy, security, schema, and no-echo
  behavior against the immutable generator commit.
- Integration owner: integrates accepted bytes without content edits.
- Future runtime adapters: implement ports only after separate source and
  activation gates.

No role inherits another role's acceptance, integration, database, or
activation authority.

## Context Boundary

Use this package to:

- validate immutable content-free metadata shape;
- validate an encrypted content envelope with explicit subject/AAD and key
  version refs;
- validate content-free access/audit/retention/hold/delete facts;
- reject hidden-reasoning payloads and availability/content conflicts;
- compare metadata and envelope subject bindings;
- verify tenant-keyed digests after an authorized decrypt operation;
- reject projection content leakage;
- preserve provider summary/trace separation;
- exercise fake-only adversarial fixtures.

Do not use it to:

- infer or reconstruct hidden provider reasoning;
- authorize capture, decrypt, export, retention, hold, delete, or key
  destruction;
- select concrete access, retention, consent, KMS, keychain, or custodian
  policy values;
- validate production cryptography or canonical database state;
- mutate a database, projection, FTS index, socket snapshot, or legacy record;
- self-accept, integrate, register, or activate the generated contract.

## Schema Responsibilities

### Reasoning evidence metadata

[reasoning-evidence-metadata.schema.json](./schemas/reasoning-evidence-metadata.schema.json)
freezes the seven content kinds, six general availability values, four
hidden-availability values, four catalog classifications, provenance refs,
policy/basis refs, keyed-digest fields, and deletion/hold states. Conditional
rules require content metadata only for `captured`, forbid it otherwise, and
require provider exposure provenance for provider summaries and traces.
Every ref is constrained to the shared machine-opaque grammar
`^[a-z][a-z0-9-]{1,15}:v[1-9][0-9]?:[a-z][a-z0-9-]{1,31}:[0-9a-f]{32}$`;
non-empty prose, paths, URLs, and malformed legacy identifiers are rejected.

### Sensitive content envelope

[sensitive-content-envelope.schema.json](./schemas/sensitive-content-envelope.schema.json)
keeps ciphertext mechanics separate from canonical metadata. It requires
opaque encryption key and key-version refs plus exact AAD subject fields. It
does not freeze a concrete key provider, custodian, or production algorithm
allowlist.

### Audit event

[reasoning-evidence-audit-event.schema.json](./schemas/reasoning-evidence-audit-event.schema.json)
defines content-free access, decrypt, export, retention, hold, deletion, and
key-destruction facts. `additionalProperties: false` prevents payload, excerpt,
key identity, path, or database locator fields.

## Report-Only Semantic Checker

[check_reasoning_evidence.py](./scripts/check_reasoning_evidence.py) checks
cross-record semantics that JSON Schema cannot prove:

- exact metadata field allowlist and fail-closed policy refs;
- hidden availability with no content metadata;
- subject and AAD equality between metadata and envelope;
- HMAC-SHA-256 digest equality for already-authorized decrypted bytes;
- separate access and purpose decisions;
- expiry suspension under active legal hold without access or purpose grant;
- legal-hold fences for tombstone, key destruction, and ciphertext purge;
- ref-only projection allowlist plus strict validation of every projected ref;
- provider summary versus exposed-trace attestation kind.

The checker output is limited to `code`, `evidenceRef`, `retryable`, and
`correlationRef`. Parsing and I/O failures also return a typed no-echo result;
the inspected record, path, bytes, and exception are not printed. Caller refs
are returned only after strict grammar validation; otherwise the checker uses
the fixed safe sentinel
`system:v1:unresolved:00000000000000000000000000000000`.

Example report-only invocation against caller-owned fake files:

```sh
python3 artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/check_reasoning_evidence.py \
  --metadata /path/to/fake-metadata.json \
  --envelope /path/to/fake-envelope.json \
  --projection /path/to/fake-projection.json
```

The CLI does not accept plaintext or key material. Digest verification is an
importable function for a future authorized adapter and for fake-only tests.

## Adversarial Coverage

[test_reasoning_evidence.py](./scripts/test_reasoning_evidence.py) and
[test_reasoning_evidence_schemas.cjs](./scripts/test_reasoning_evidence_schemas.cjs)
cover:

| Threat or invariant                            | Expected result                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| hidden payload or hidden content kind          | `hidden_reasoning_payload_forbidden` and/or `content_kind_not_allowed`; no echo |
| keyed digest mismatch                          | `digest_mismatch`; no bytes in result                                           |
| tenant/workspace/session/evidence/AAD mismatch | `decrypt_failed`; no subject values in result                                   |
| access or purpose denial                       | `access_denied` or `purpose_not_allowed`                                        |
| held and expired evidence                      | expiry suspended; access and purpose denials remain independent                 |
| legal hold and destructive deletion ordering   | tombstone, key destruction, and purge blocked by `legal_hold_active`            |
| projection content or malformed ref            | typed rejection; caller value not echoed or published                           |
| provider summary used as trace or vice versa   | `provider_exposure_unverified`                                                  |
| missing policy, basis, key, or digest-key ref  | typed fail-closed failure                                                       |

All fixture identifiers and bytes use an explicit `fake:` or `FAKE_ONLY`
marker. Tests never read production evidence, environment secrets, databases,
provider outputs, or canonical projections.

## Future Source Boundary

No source exists in this slice. A later separately gated implementation must
use collaboration-first and hexagonal placement:

- Agent Runtime `domain/` owns evidence, availability, exposure attestation,
  retention, hold, deletion, and transition invariants;
- `application/ports/inbound/` owns capture/read/hold/delete use-case contracts;
- `application/ports/outbound/` owns metadata ledger, content store, key,
  authorizer, audit, and clock collaboration contracts;
- application use cases remain thin and instantiate no adapters;
- outbound adapters own provider normalization, persistence, crypto/keychain,
  audit, and migration mechanics;
- composition wires dormant implementations;
- Chat Gateway consumes explicit inbound/composition surfaces and owns none of
  the evidence or hidden-reasoning policy.

Cross-aggregate relationships remain refs, snapshots, decisions, or events.
Policies judge without mutation; aggregate roots own state transitions;
factories only create or rehydrate roots. Root facades expose stable inbound or
read-model contracts, not concrete adapters or mutable domain internals.

## Validation

Focused generation checks:

```sh
python3 artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/test_reasoning_evidence.py
node artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/test_reasoning_evidence_schemas.cjs
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/agent-loop/operation/reasoning-evidence-retention
git diff --check
```

Formatting, migration-plan readiness analysis, loop/registry checks, and exact
diff/allowlist checks are delivery evidence. A registry warning caused solely
by the explicit no-registry-edit lane is reportable and is not repaired here.
Node/npm source-compliance claims are out of scope because this package writes
no product source and activates nothing.

## Independent Validation And Integration

The generator reports the exact commit and file digests. A distinct validator
must inspect those immutable bytes, rerun focused/schema/link/no-echo checks,
and issue an acceptance or correction finding. The generator never resolves
its own acceptance.

Only a separately named integration owner may integrate accepted bytes without
content edits. Corrections return to the generator. README, index, registry,
hooks, shared lifecycle, session-handoff, work-history, source, Gateway, and
database paths remain outside this package's write authority.

## Guaranteed Local References

The package guarantees these local files only:

- [metadata schema](./schemas/reasoning-evidence-metadata.schema.json)
- [encrypted envelope schema](./schemas/sensitive-content-envelope.schema.json)
- [audit-event schema](./schemas/reasoning-evidence-audit-event.schema.json)
- [semantic checker](./scripts/check_reasoning_evidence.py)
- [semantic checker tests](./scripts/test_reasoning_evidence.py)
- [schema fixture tests](./scripts/test_reasoning_evidence_schemas.cjs)

The contract, migration plan, accepted gate message, base/tree, runtime policy
catalog, later source, and canonical-state receipts are discovered evidence.
They must be re-resolved by the caller and are not copied into this package.

## Governance And Guardrails

Governance owns the closed vocabularies, metadata/envelope/audit shapes,
projection allowlist, typed failure shape, validation protocol, role split, and
deferred-decision record.

Guardrails reject hidden payloads, unavailable-content conflicts, missing
policy/key refs, provider-attestation mismatch, subject/digest mismatch,
content-bearing projections or audit events, legal-hold bypass, production
fixtures, self-acceptance, out-of-allowlist edits, database mutation, and
activation. Guardrails do not choose concrete operational policy values.

## Deferred Values And Stop Conditions

Concrete policy refs, retention duration/expiry defaults, key provider and
custodian, legal-hold authority, deletion approver/authority, provider capture,
database/schema activation, and runtime flags remain unresolved.

Stop on vocabulary drift, missing provenance, hidden-reasoning reconstruction,
content-bearing failures/audit/projections, subject or digest mismatch,
unsettled policy/key refs, legal-hold bypass, production-data fixture use,
database mutation, or any activation request.

Activation remains exactly `none` / `off`.

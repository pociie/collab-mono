# Reasoning Evidence Retention Contract

## Status And Authority

- Status: `generated_pending_independent_validation`.
- Contract mode: `policy_refs_only_activation_off`.
- Contract Acceptance Gate: `gate_ff4e37039916`.
- Gate authorization: `msg_8465f962d083`.
- Accepted generation base: `c63e9d4010748f5af848c1a7e28f3d8eafc29f02`.
- Runtime, provider-capture, database-mutation, source-activation, public-API,
  and production-authority effects: `none`.

This contract supersedes the blanket rule that no private content may ever be
persisted. It does not rewrite historical evidence. It permits only content
that a provider actually exposed or a principal explicitly authored for
disclosure, and only through a separately authorized encrypted sensitive-content
boundary. Canonical ledgers and every public or operational projection remain
content-free.

Generation does not prove acceptance. A distinct privacy/security/schema
validator must review the immutable generated commit and digests before a
no-content-edit integration owner may publish it.

## Governing Sources

- [accepted recovery work order](../../../docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/work-orders/six-mode-evidence-retention-recovery-operating-plan.md)
- [runtime evidence policy catalog](./runtime-evidence-policy-catalog.json)
- [module operating model](../../../docs/architecture/module-operating-model.md)
- [reasoning evidence operation package](../../agent-loop/operation/reasoning-evidence-retention/reasoning-evidence-retention-governance-structure.md)
- [migration plan](../../../docs/plan/agent-runtime/reasoning-evidence-retention-migration-plan.md)

The gate resolution controls any conflict in classifications or policy
defaults. It authorizes schema presence and fail-closed semantics for opaque
policy and key refs; it does not authorize concrete ref values, retention
durations, custodians, approvers, or activation.

## Provider-Honest Boundary

Hidden provider reasoning is never requested, inferred, reconstructed,
summarized into a captured kind, or renamed as a trace. A provider adapter may
retain only the exact bytes the provider exposed and can attest to as either a
summary or an exposed trace. A short reason, rationale, decision narrative, or
lifecycle narrative is retainable only when its producer explicitly authored
it for disclosure.

The provenance tuple `producerType`, `sourceSystemRef`, `providerRef`,
`modelRef`, `providerExposureRef`, `sourceEventRef`, and
`createdByPrincipalRef` distinguishes provider exposure from human, agent,
model, lifecycle-system, or migration authorship. Provenance never widens the
content vocabulary and never grants access.

## Closed Vocabularies

`contentKind` has exactly seven values:

```text
free_form_reason
natural_language_rationale
provider_reasoning_summary
provider_exposed_reasoning_trace
raw_prompt
model_decision_narrative
lifecycle_narrative
```

No `chain_of_thought`, `private_reasoning`, or `hidden_reasoning` content kind
exists.

General `availability` has exactly six values:

```text
captured
redacted
not_exposed_by_provider
withheld_by_provider
capture_not_supported
unavailable
```

Hidden-reasoning availability has exactly four values:

```text
not_exposed_by_provider
withheld_by_provider
capture_not_supported
unavailable
```

It is metadata, never a content kind. These four values forbid content refs,
digests, lengths, media types, or excerpts. `redacted` also carries no content
metadata. `captured` requires an exposure or authorship attestation, an opaque
content ref, and a tenant-keyed digest.

The classification vocabulary is reused without modification from the runtime
evidence policy catalog:

```text
public
workspace_internal
restricted
secret_prohibited
```

`secret_prohibited` is rejection or metadata-only classification and can never
permit stored plaintext or ciphertext. Captured sensitive content defaults to
`restricted`. A narrower classification requires a separately supplied policy;
this contract does not define one.

## Canonical Metadata

The append-only canonical ledger stores immutable metadata only:

```text
evidenceId, tenantRef, workspaceRef, sessionId, sliceRef, runId,
assignmentRef, contentKind, producerType, sourceSystemRef, providerRef,
modelRef, providerExposureRef, sourceEventRef, availability, classification,
mediaType, byteLength, contentRef, keyedContentDigest, digestAlgorithm,
digestKeyRef, accessPolicyRef, retentionPolicyRef, createdByPrincipalRef,
capturedAt, expiresAt, correlationRef, causationRef, schemaVersion,
policyVersion, supersedesRef, deletionState, legalHoldState
```

The gate additionally requires one opaque non-empty `processingBasisRef` or
`consentRef`. Optional fields are absent unless meaningful. Non-captured
records omit all content metadata. `digestKeyRef` is mandatory whenever a
keyed digest is published.

Every field identified as a ref uses this bounded machine-opaque grammar:

```text
^[a-z][a-z0-9-]{1,15}:v[1-9][0-9]?:[a-z][a-z0-9-]{1,31}:[0-9a-f]{32}$
```

The four components are namespace, positive schema version, ref kind, and a
128-bit lowercase hexadecimal opaque token. Human prose, whitespace, paths,
URLs, excerpts, and legacy values such as `fake:evidence:1` are invalid even
when non-empty. Schema, checker, envelope/AAD, audit, and projection validation
use the same grammar and fail closed before returning or publishing a ref.

The ledger never stores plaintext, ciphertext, nonce, authentication tag,
wrapped key, prompt excerpt, provider payload, narrative fragment, database
locator, or filesystem path. The metadata schema is
[reasoning-evidence-metadata.schema.json](../../agent-loop/operation/reasoning-evidence-retention/schemas/reasoning-evidence-metadata.schema.json).

## Encrypted Sensitive-Content Envelope

Each captured object uses a random per-object data key and an approved
authenticated-encryption algorithm. Associated authenticated data binds:

```text
tenantRef, workspaceRef, sessionId, evidenceId, contentKind, policyVersion
```

The managed content store persists ciphertext, nonce, authentication tag, and
the data key wrapped by an opaque `encryptionKeyRef` plus
`encryptionKeyVersionRef`. The concrete KMS/keychain provider, key custodian,
rotation schedule, and production algorithm allowlist are deferred. The schema
fixture uses AES-256-GCM only as a non-authorizing example.

The ledger digest is tenant-keyed HMAC-SHA-256, never a public plaintext hash.
A plaintext integrity hash may exist only inside encrypted bytes for
post-decrypt verification. A `contentRef` is an address, not decrypt
authority. The envelope schema is
[sensitive-content-envelope.schema.json](../../agent-loop/operation/reasoning-evidence-retention/schemas/sensitive-content-envelope.schema.json).

## Ref-Only Projection Contract

Lifecycle, handoff, Gateway, socket, report, and public-read projections may
carry only evidence identifiers, closed kinds and availability,
classifications, opaque source/content refs, keyed digests, policy refs,
timestamps, deletion state, and hold state. Sensitive bytes are excluded from
FTS, logs, traces, metrics, errors, projections, and full-run socket snapshots.

Projection access does not imply metadata-read or decrypt access. Projection
generation must fail closed if an unapproved field appears. The semantic
checker treats any content-bearing projection field as
`hidden_reasoning_payload_forbidden` without echoing it, and rejects any
projection ref that does not match the canonical opaque grammar.

## Typed No-Echo Failures

The exact failure vocabulary is:

```text
content_kind_not_allowed
hidden_reasoning_payload_forbidden
provider_exposure_unverified
authorship_unverified
availability_content_conflict
classification_required
access_denied
purpose_not_allowed
retention_policy_missing
legal_hold_active
content_expired
content_deleted
payload_ref_missing
digest_mismatch
decrypt_failed
key_unavailable
capture_not_supported
migration_quarantine_required
```

Failures expose only:

```text
code, evidenceRef | operationRef, retryable, correlationRef
```

They never echo rejected bytes, byte length, excerpt, model output, provider
payload, filesystem path, key identity, or database location. AEAD/AAD or
subject-binding mismatch maps to `decrypt_failed`; the vocabulary is not
widened with a subject-specific code. An evidence, operation, or correlation
ref is copied into a failure only after the canonical grammar validates it;
otherwise the checker substitutes the reserved non-locator
`system:v1:unresolved:00000000000000000000000000000000`. No rejected
caller-supplied ref is echoed.

## Access, Audit, Retention, Hold, And Delete

Metadata-read and content-decrypt permissions are separate, default-deny, and
purpose-bound. A non-empty `accessPolicyRef`, `retentionPolicyRef`, and either
`processingBasisRef` or `consentRef` are required. Missing or invalid refs fail
closed with typed no-echo failures.

Every allow, deny, decrypt, export, retention, hold, delete, and
key-destruction decision appends a content-free audit event containing the
principal ref, purpose code, policy version, evidence ref, decision code,
correlation ref, and time. The event schema is
[reasoning-evidence-audit-event.schema.json](../../agent-loop/operation/reasoning-evidence-retention/schemas/reasoning-evidence-audit-event.schema.json).

Retention is content-kind and classification specific. No duration or expiry
default is frozen here. While legal hold is active, expiry evaluation is
suspended and every tombstone, key-destruction, and ciphertext-purge transition
is fenced. Hold does not grant read access: access and purpose denials remain
independent and are still evaluated. Deletion otherwise progresses
monotonically:

```text
requested -> approved -> tombstoned -> key_destroyed -> ciphertext_purged -> verified
```

Immutable metadata, audit, and deletion facts remain after content deletion.
The legal-hold authority, deletion approver, key-destruction authority, and
operational policy values remain deferred to later gates.

## Future Hexagonal Placement

No source is created by this package. Future source must follow the Agent
Runtime boundary and collaboration-first model:

| Layer                                  | Future responsibility                                                                                                                          |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/reasoning-evidence-retention/` | evidence, availability, exposure-attestation, retention, hold, deletion, and transition invariants; domain decisions and immutable values only |
| `application/ports/inbound/`           | capture, metadata-read, authorized decrypt, hold, delete, and retention use-case contracts                                                     |
| `application/ports/outbound/`          | metadata ledger, sensitive-content store, key provider, authorizer, audit, and clock collaboration contracts                                   |
| `application/use-cases/`               | thin orchestration that loads collaborators, invokes domain policy, persists accepted state, and publishes audit facts                         |
| `adapters/outbound/`                   | provider normalization, SQLite/blob vault, authenticated encryption/keychain, audit persistence, and migration mechanics                       |
| `composition/`                         | dormant implementation selection and wiring                                                                                                    |

Domain owns judgment and invariants, application owns ports and orchestration,
adapters own technology, and composition owns concrete assembly. Chat Gateway
may consume an explicit inbound or composition surface but owns no evidence,
encryption, retention, or hidden-reasoning policy. Root facades must not expose
concrete adapters or mutable domain internals.

## Provider Summary And Trace Separation

`provider_reasoning_summary` requires a provider attestation that the exposed
bytes are a summary. `provider_exposed_reasoning_trace` requires a provider
attestation that the exposed bytes are a trace. Neither kind may be inferred
from generic `reasoning_delta`, transformed into the other, or used to label
unavailable hidden reasoning. Explicit model explanations remain
`model_decision_narrative`; authored human or agent rationales retain their
own producer provenance.

## Legacy Quarantine And Migration

Historical material is not relabeled or rewritten to satisfy this contract.
Unproven generic reasoning, lifecycle prose, or carrier content becomes
availability-only metadata or returns `migration_quarantine_required`.
Quarantined content is never copied into reports, fixtures, FTS, sockets, or
canonical ledgers.

Migration order is fixed by the accepted work order: inventory without copying;
accept contract/schemas; settle schema ownership; add dormant ports/adapters;
shadow classify; dual-write with legacy reads authoritative; backfill by proven
source kind; validate bindings/digests/access/hold/delete/projections; switch
authorized reads; then tombstone, destroy eligible keys, purge ciphertext, and
retire carriers only after retention and legal-hold gates.

## Deferred Decisions And Stop Conditions

The following values are intentionally unresolved: concrete access and
retention refs, retention duration and expiry default, processing-basis or
consent values, encryption/digest key refs, key custodian/provider,
legal-hold authority, deletion approver/authority, database identity,
schema-version activation, provider capture, and every activation flag.

Stop on vocabulary drift, missing provider exposure/authorship provenance,
hidden-reasoning reconstruction, plaintext/FTS/socket leakage, policy or key
ref absence, subject/digest mismatch, unauthorized projection fields,
unsettled schema ownership, direct database/projection mutation, or any
activation request without its later HITL gate and rollback evidence.

Activation is exactly `none` / `off`.

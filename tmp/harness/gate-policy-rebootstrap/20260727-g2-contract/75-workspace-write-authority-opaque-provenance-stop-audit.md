# Workspace Write Authority Opaque-Provenance Stop Audit

## verdict

**PASS-STOP — choose A**

A resolver cannot enforce packet-`62` non-leak opacity from an untrusted
reference string alone. Syntax, length, vocabulary rejection, normalization,
hash detection, and encoding detection can reject known representations, but
they cannot establish how an accepted string was created. An owner-issued
opaque reference and a value-derived reference can be byte-for-byte identical;
the resolver receives the same input in both cases and therefore cannot
distinguish their provenance.

Of the three dispositions, only **A** is both goal-consistent and bounded:
the current strict-unavailable slice must reject every positive source
projection and defer positive authority/read-only evidence until a separately
designed owner-issued provenance mechanism exists. **B** can eventually make a
positive result honest, but it is a new issuer/verifier/storage/key-lifecycle
architecture outside the current decision and active slice. **C** trusts a
string shape as origin proof and cannot satisfy packet `62`.

G2 remains deferred. This audit authorizes no source or test edit, positive
authority source, provenance mechanism, capability, or activation.

## execution provenance

- Audit date: `2026-07-28`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Task: `task_078aa70316de`
- Dispatch: `ctx_4953803e3055`
- Method: read-only review of the active implementation plan, reports `60`
  through `74`, packet `62`, decision record `64`, the current
  workspace-write authority domain/application/adapter/composition sources and
  paired tests, the module boundary map, the module operating model, and the
  repository agent workflow.
- Files authorized for this task: this audit and, because one option is
  uniquely bounded and goal-consistent, decision request `76` only.

Governing checkpoint hashes:

| Artifact                         | SHA-256                                                            |
| -------------------------------- | ------------------------------------------------------------------ |
| Active implementation plan       | `7e5fdec17d307d32da8824fc0bdf8ae11ca08d426a048fb5bbc937bd0cd0631d` |
| Packet `62`                      | `9d39463107e17826b56cac0d5fee4b18286ea08221ff58ade814aeeb48d23c3d` |
| Decision record `64`             | `d9765fcf9bb75fb4d9e989eed1de8b09e4f82434bb2c920b639bd6e6ad334aec` |
| Contract validation `71`         | `a8a982472549dc4bccd0c8866173c922c74db22b94a59d70cbb81a2430e7015e` |
| Opaque-reference validation `74` | `ca97b9225148f431bc9cb89ed37c0234600c9fb9cb919c5a3d7bd5387697d4ec` |
| Current access-readiness source  | `dd9ca7c617cdcc82a03e67d629c611b76e3113f8dc4b6fe783fe7066a72be967` |
| Current access-readiness test    | `33afdfa7b38d12f42758d7b047029c5594a1d81d9c2f6b3901464c20838b9de0` |

## governing objective and current state

The active plan requires authority-grade workspace-write evidence, identical
deterministic/structured routing consumption, strict omission, owner
boundaries, and no Gateway recomputation. It also keeps G2 deferred, forbids a
positive production source in the current slice, reserves activation for a
later gate, and treats hard-safety uncertainty as a stop rather than implicit
allow.

Packet `62` and record `64` authorized a strict, non-activating implementation:

- an internal authority vocabulary and source port;
- a fixed unavailable adapter;
- one pre-routing source call;
- a deeply immutable result carried through deterministic and structured
  routing;
- removal of path-presence authority; and
- no positive production source, canonical verifier, registry/lifecycle
  change, run binding, consumption integration, or final write-edge change.

The current production composition still binds only
`UnavailableWorkspaceWriteAuthoritySourceService`, so its reachable result is
false/unavailable. The current application resolver nevertheless contains a
synthetic positive admission branch. That branch attempts to prove opacity by
examining reference strings and can return
`hasWriteAccess: true` for an otherwise valid `authorized` result.

Report `71` showed that raw reason, approval, and base64 path material reached
that positive projection. Report `73` added a canonical
`wra_<16 lowercase hexadecimal characters>` shape and raw-string rejection.
Independent validation `74` then constructed seven shape-compatible
path/reason/identifier/approval hash, encoding, and concatenation references;
all seven were accepted as positive authority. All ordinary tests and fitness
checks remained green, demonstrating that string examples cannot prove the
universal provenance property.

## why string-only opacity is impossible

Let the resolver observe an untrusted string `s` plus request-local values. It
does not observe an issuer identity, authenticated tag, registry record,
unforgeable capability, or verifier result.

Assume the resolver accepts some string `t` as an opaque owner reference.
There are then two possible histories:

1. the owner generated `t` independently as an opaque reference; or
2. a producer derived the same bytes `t` from a prohibited path, identifier,
   reason, approval value, prompt, credential, or combination.

At the resolver boundary, both histories provide exactly `t`. Any
deterministic or randomized string classifier has the same observation and
cannot decide which history occurred. Adding forbidden substrings, known hash
algorithms, canonical encodings, normalization forms, entropy estimates, or a
prefix changes only the set of strings accepted; it does not attach origin to
an accepted string.

This produces an unavoidable choice:

- accept at least one untrusted string and admit a possible value-derived
  reference; or
- reject all positive string-only material.

Collision resistance does not solve the problem. A hash may conceal the raw
value while still being derived from it, which packet `62` expressly forbids.
Random-looking output and high entropy are also not provenance. A fixed
allowlist of expected tokens merely becomes a registry; unless the registry
and its ownership/lifecycle are designed as authoritative state, it is another
trusted-string assertion.

Positive opacity becomes enforceable only when the resolver gains an
independent provenance fact, for example:

- an owner-controlled registry lookup that returns the protected meaning
  without accepting caller-authored meaning;
- a versioned MAC/authenticated capability verified with owner-controlled key
  material and contextual binding;
- an issuer/verifier port whose authenticated result binds the reference to
  policy, request, operation, root, time, revision, revocation, and
  consumption state; or
- an equivalent owner-controlled mechanism with explicit lifecycle and replay
  semantics.

Those mechanisms are not “an untrusted string alone.” They add owner state,
verification authority, or secret material and therefore require a separate
architecture decision.

## exact option comparison

| Dimension             | A — strict unavailable                                                                                                                          | B — provenance architecture now                                                                                                      | C — trust canonical strings                                                     |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Non-leak correctness  | Honest: no positive refs are projected, so untrusted origin cannot leak through a positive result                                               | Potentially honest only with complete issuer, verifier, contextual binding, lifecycle, and failure semantics                         | Fails: syntax cannot prove origin                                               |
| Scope                 | Two already named W1 application source/test files                                                                                              | New domain/application/adapter/composition/storage or key-management paths and tests; likely configuration and operational ownership | Small code change, but false security claim                                     |
| Module boundaries     | Preserves domain vocabulary, application policy, fixed outbound adapter, and composition ownership                                              | Can respect boundaries if separately designed; premature placement risks hidden storage/key/approval ownership                       | Places an authorization decision in a string parser without owner evidence      |
| Future extensibility  | Preserves the existing positive vocabulary as unreachable contract material; a later source can be added behind an approved verifier            | Highest eventual positive capability, but commits to a mechanism before its owner and consumers are selected                         | Accumulates compatibility around forgeable tokens and makes later repair harder |
| Security honesty      | Fail-closed and accurately names unavailable provenance                                                                                         | Honest only if implemented end to end; a partial registry/MAC facade is not enough                                                   | Dishonest: “canonical” is confused with “owner-issued”                          |
| YAGNI                 | Strong: implements only what the current unavailable slice needs                                                                                | Fails current YAGNI: positive production authority is explicitly not selected                                                        | Superficially small, but creates future remediation and incident cost           |
| Compatibility         | Public/socket/CLI/package shapes stay unchanged; current path-presence correction stays strict; internal synthetic positive expectation changes | Could introduce persistence/configuration/rotation/availability and migration compatibility concerns                                 | Preserves a synthetic positive test but violates the approved safety property   |
| Active-plan objective | Directly supports strict omission, hard-floor honesty, bounded progress, and deferred G2                                                        | Belongs to the later separately approved positive-source/final-edge work                                                             | Conflicts with authority-grade evidence and fail-closed stop conditions         |
| Decision              | **Select**                                                                                                                                      | **Defer to a new positive-source proposal**                                                                                          | **Reject**                                                                      |

## option A disposition

Option A is not removal of future vocabulary. The domain preparation union,
source port, and `WorkspaceWriteAccessEvidence` shape may remain unchanged so a
future decision can design a real owner source without reopening routing
carriers. The current application projection alone becomes strict:

- a well-formed `unavailable` source result maps to the existing frozen
  false/unavailable evidence;
- `authorized` and `verified_read_only` source results are unsupported in the
  current slice and map to the same frozen false/unavailable evidence;
- no source-provided evidence reference is projected;
- candidate path presence remains non-authoritative context;
- the resolver still calls `prepare` at most once for a structurally valid
  input and never calls `bindRun` or `consume`;
- omission, throws, hostile material, and every unknown/positive discriminant
  fail closed; and
- production composition remains fixed to the unavailable adapter.

Treating `verified_read_only` as unavailable is required for this slice because
its source-provided references carry the same unprovable opacity claim. A
future provenance mechanism may restore a distinct false/read-only projection
after its owner-issued references can actually be verified.

This disposition deliberately removes the need for a growing string
blacklist. Tests should prove the stronger invariant—no caller-supplied source
material can create a positive or reference-bearing projection—not enumerate
an open-ended set of encodings.

## boundary and scope findings

### Domain

The domain contract already owns the lifecycle vocabulary. No domain edit is
needed for option A. Positive variants remain inert future contract material;
the audit does not claim that their current fields are sufficient for a later
production mechanism.

### Application

`WorkspaceWriteAccessReadiness` owns admission and projection from the
outbound source port. It is the correct location for the strict-unavailable
disposition. The paired test is the only required behavior-test edit.

### Adapter and composition

The unavailable adapter already has zero collaborators and returns only fixed
unavailable results. Composition already binds it as the sole production
source. Neither requires an edit.

### Routing carriers and public compatibility

Opening and downstream carriers already preserve one frozen evidence instance
and explicit false through deterministic and structured routing. No carrier,
Conversation, Agent Runtime, public DTO, socket, CLI, prompt, trace, reply,
status, package export, or package manifest edit is needed.

## option B deferred architecture requirements

Option B must not be smuggled into the option-A correction. A later decision
must name, at minimum:

- the authoritative issuer and verifier owner;
- whether the mechanism is a registry, MAC/authenticated capability, or
  another concrete protocol;
- reference generation entropy and collision handling;
- authenticated binding to policy version, request, principal, operation,
  canonical root, authority/root revisions, validity interval, revocation,
  cancellation, run binding, settled approval, and consumption;
- registry persistence/availability or key storage, rotation, versioning,
  compromise, and rollback;
- replay, concurrency, atomic consumption, retry, and failed-write semantics;
- error/value non-leak behavior;
- exact domain/application/adapter/composition/final-edge paths;
- configuration, dependency, manifest, or operational impact;
- migration from the fixed unavailable source; and
- independent hostile, lifecycle, zero-call, and final-edge validation.

Until that proposal is selected and approved, no hash, encoding, prefix,
allowlist, embedded checksum, unsigned token, test fixture, or Gateway-created
reference may stand in for provenance.

## stop conditions

Stop and return to a fresh positive-source decision if any implementation:

- accepts an `authorized` or `verified_read_only` source result in the current
  strict-unavailable projection;
- emits any source-provided evidence reference;
- adds or trusts a reference shape, allowlist, checksum, signature, MAC,
  registry, cache, database, key, verifier, or issuer;
- edits a file outside the exact option-A source/test pair;
- changes the domain/source port, unavailable adapter, composition, routing
  carriers, approval/root/write/final-edge code, public shape, package surface,
  dependency, manifest, configuration, governance, or boundary map;
- restores path-presence authority or a second source lookup;
- adds a capability, positive source, canonical verifier, run binding,
  consumption, A4, or `development_open`; or
- weakens any A1/A2/A3, explicit-denial, workspace/path, network/secret,
  approval, execution-target, cancellation, revocation, or write-time floor.

## conclusion

The resolver cannot prove packet-`62` opacity from untrusted string content.
The repeated report-`71`/`74` returns are evidence of the category error, not a
request for a larger encoding blacklist. Option A is the only bounded and
goal-consistent disposition; option B is a legitimate future architecture
requiring its own explicit decision, and option C must be rejected.

The exact decision authority and validation contract for option A are
materialized in report `76`.

# Runtime Nonactivation Boundary Final Review

## Verdict

**RETURN-BOUNDED — Option C is the correct owner boundary and needs no new
public-contract decision, but audit `121` does not make the complete typed
decision/`wouldBlock` consistency table normative for every evaluation.**

The central conclusion of audit `121` is correct. The Gateway raw sandbox and
Agent Runtime effective sandbox are intentionally different representations.
Raw structural equality would reject the real owner, while completing a
Gateway semantic drift allowlist would make the Gateway a second sandbox
policy owner. The existing owner posture evaluation is sufficient as the
empty-allowlist attestation when it is exactly correlated with the posture sent
by the Gateway and backed by the required actual-owner cross-mode tests.

However, the proposed common check accepts any identical evaluated/effective
strings without explicitly constraining their public enums or correlating
`wouldBlock`. Packet `90` requires malformed and internally inconsistent owner
material to block, and the accepted Agent Runtime contract defines
`wouldBlock: true` for strict `require_approval` and `block`. A writer following
audit `121` literally could accept malformed equal pairs such as
`allow -> allow` with `wouldBlock: true`, `block -> block` with
`wouldBlock: false`, or unknown equal decision strings. The malformed-owner
proof matrix does not require those cases.

This is a bounded specification correction. Option C, its one-production-file
scope, actual-owner proof, exact pass-through, and no-new-decision conclusion
remain accepted.

## Review provenance and hashes

- Review date: `2026-08-05`
- Review mode: independent read-only contract/current-owner review; this report
  is the only file written by the reviewer.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Audit `121` SHA-256:
  `c916622da4eb4a604d7e05ebf91b6a55ae2ec8d472f9a1e1b8c9762af0085a10`
- Returning review `120` SHA-256:
  `57038709ee2376cf11fc21bef5344b95bdc985edbd6526d359b3a9fc21a13bb3`
- Decision packet `90` SHA-256:
  `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986`
- Approval record `93` SHA-256:
  `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6`
- Agent Runtime validation `96` SHA-256:
  `6d37646b2de9dba5fe2d5702aa60d1af218d52f48246e63e8dd35a53cfde2346`
- Current owner posture policy SHA-256:
  `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176`
- Current owner lifecycle SHA-256:
  `a6d9f2252295803014cbb6ff37d3ab41fa3eac2d5e7868273d7107ea4a6b4c19`
- Current public preparation contract SHA-256:
  `954ea5189f0b1db356913007d95dfc0052288aa063b3a3c70cc339efd06972a1`

The focused current-owner material test was rerun unchanged and passed:
`1 file / 31 tests`.

## Accepted audit findings

### Option C is ownership-correct

Current source confirms audit `121`'s representation finding:

- Gateway raw sandbox retains Gateway runtime-artifact/session/temp write roots
  and local mount labels/descriptions.
- Agent Runtime independently normalizes roots, mounts, access, ordering, and
  descriptions; for a disabled workspace edit its top-level write roots are
  empty and its artifact mount is read-only.
- Agent Runtime's sandbox is the authoritative effective result carried to the
  final driver.

Therefore:

- Option A, raw/effective structural equality, is invalid for the real owner.
- Option B, a Gateway semantic drift allowlist, violates packet `90`'s owner
  boundary and remains incomplete under future sandbox evolution.
- Option C correctly validates owner-issued posture attestation/correlation,
  rejects malformed boundary material, and then passes through the exact owner
  policy/sandbox/guardrail without interpretation.

Removing the partial Gateway sandbox classifier is not removing authoritative
enforcement. Agent Runtime remains the sole policy owner; A1-A4 final-edge
checks remain installed.

### Exact posture attestation facts are correct

Current owner source matches audit `121` exactly:

| Gateway mapped posture                                                          | Required owner rule                                | Required owner reason                              | Scope                        |
| ------------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------- | ---------------------------- |
| Explicit enforced, including omission mapped explicitly and campaign scope miss | `runtime.posture.enforced`                         | `runtime_posture_explicit_enforced`                | `[]`                         |
| Matched local/test                                                              | `runtime.posture.development_open_empty_allowlist` | `runtime_posture_development_open_empty_allowlist` | exact activation `scopeRefs` |

For both modes, `DefaultRuntimeAccessPreparer` emits the posture evaluation as
`target: posture`, `strength: development_gate`, matching enforcement mode,
`allow -> allow`, `wouldBlock: false`, finite `observedAt`, and no synthetic
approval. The Gateway wrapper always supplies a posture explicitly, so the
enforced reason is correctly `explicit_enforced`, not `omitted_enforced`.

Full structural equality between returned owner posture and the exact mapped
posture correctly correlates environment, campaign, actor, reason, scope,
approved roots, activation/expiry, and rollback material without interpreting
sandbox meaning. Exactly one posture attestation plus missing/duplicate/
conflicting rejection is the correct cardinality boundary.

### Actual-owner and rollback proofs are sufficient

The required use of `createChatGatewayRuntimeExecutionPreparationUseCases()`
for enforced, local-open, test-open, and scope-miss scenarios is the right
proof. Comparing owner effective tool policy, sandbox, original/effective
guardrails, final carrier behavior, and synthetic-approval absence across modes
proves current empty-allowlist nonactivation at the owner/consumer seam.

Requiring the test to prove raw Gateway and owner-normalized sandboxes are
different prevents accidental reintroduction of Option A. Requiring exact
returned object/nested-carrier identity and the existing driver/final-edge
carrier path closes Gateway reconstruction risk. Fresh mapped/clean/explicit
rollback, private-recorder reset, warning retention, and public byte parity are
sufficient and remain correctly required.

### Decision and surface sufficiency

Option C uses only existing required `runtimeAccess.posture`, `evaluations`,
effective policy/sandbox/guardrail fields and their already approved stable
owner rules. It creates no digest, signature, verifier, revision, export,
public payload, new environment input, capability, or owner source change.

Packet `90`, review `92`, and approval record `93` already authorize this
Gateway malformed-result validation and exact owner pass-through. Audit `121`'s
mandatory STOP for any new attestation surface, owner edit, sandbox
interpretation, public change, or capability activation is correct.

## Returning finding

### HIGH — common evaluation validation omits the exact typed decision/`wouldBlock` truth table

Audit `121:163-165` requires either identical evaluated/effective decisions or
the accepted non-blocking `warn -> allow_with_warning` pair. That is incomplete
as an executable validation rule unless “supported” is defined with the exact
public enums and `wouldBlock` correlation.

The accepted Agent Runtime finding and current implementation establish:

| Evaluated            | Effective            | Required `wouldBlock` | Disposition |
| -------------------- | -------------------- | --------------------- | ----------- |
| `allow`              | `allow`              | `false`               | accept      |
| `warn`               | `allow_with_warning` | `false`               | accept      |
| `require_approval`   | `require_approval`   | `true`                | accept      |
| `block`              | `block`              | `true`                | accept      |
| any other typed pair | any                  | any                   | reject      |

The current public enums are:

- evaluated: `allow | warn | require_approval | block`; and
- effective: `allow | allow_with_warning | require_approval | block`.

Without this exact table, all of the following malformed or internally
inconsistent values satisfy a naive equality-or-warning predicate:

- `allow -> allow` with `wouldBlock: true`;
- `require_approval -> require_approval` with `wouldBlock: false`;
- `block -> block` with `wouldBlock: false`; and
- unknown equal strings such as `permit -> permit` with either boolean.

The first three contradict the approved meaning that strict
`require_approval` and `block` prevent immediate execution while `allow` and
warning do not. The last bypasses the public discriminated decision contract.
They are malformed/internal inconsistency, not a dishonest sandbox owner, and
are therefore within the Gateway boundary that packet `90` says must fail
closed.

Audit `121`'s malformed-owner proof matrix checks decision details for the
posture attestation, but it does not require these cases for every other
evaluation. The writer could thus implement the incomplete predicate while
claiming conformance.

### Exact bounded audit correction

Retain Option C and add the following normative requirements:

1. Replace “identical or accepted warning” with the exact four-row table above.
2. Require every evaluation's decisions to be members of the public evaluated/
   effective enums and `wouldBlock` to be a boolean matching the table.
3. Keep the posture attestation's stronger exact rule/reason/target/strength/
   mode/scope/timestamp checks and exactly-one cardinality.
4. Define posture-attestation candidates so both duplicate `target: posture`
   entries and conflicting use of either stable posture rule ID reject; a
   posture rule cannot hide under another target.
5. Extend the fake-owner malformed matrix with the four inconsistent/unknown
   cases above, all failing before recorder or driver.
6. Retain own-property rejection for `syntheticApproval`, including explicitly
   present `undefined`.

This correction validates the existing public evaluation language. It does not
interpret sandbox/tool/guardrail semantics and needs no new surface or user
decision.

## Findings by severity

### Critical

None.

### High

- Exact evaluation enum/`wouldBlock` consistency is missing from the normative
  Option C boundary and malformed proof matrix.

### Medium

None beyond the posture-rule conflict case included in the High correction.

### Low

None.

## Final disposition

**RETURN audit `121` for the bounded validation-table correction above.**

Preserve Option C, the exact posture rules/reasons/correlation, actual-owner
equivalence, raw/normalized difference proof, exact carrier identity, warning
and rollback evidence, one-file production scope, and every STOP condition.
After correcting the audit, obtain a fresh independent review before the
serialized Gateway correction. G2 remains deferred and G3 remains not started.

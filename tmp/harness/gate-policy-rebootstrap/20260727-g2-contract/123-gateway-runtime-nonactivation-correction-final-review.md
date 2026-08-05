# Gateway Runtime Nonactivation Correction Final Review

## Verdict

**PASS — the serialized Gateway Option C correction closes the bounded findings
from reports `120` and `122`.**

The Gateway now validates the existing Agent Runtime owner-issued posture
attestation and the complete typed decision/`wouldBlock` table, then returns
the exact owner preparation without interpreting its effective tool policy,
filesystem sandbox, or blocking guardrail. Actual-owner tests prove that
default/explicit enforced, matched local/test development-open, and campaign
scope-miss postures retain equivalent effective capability material while the
first relaxation allowlist is empty. The real owner-normalized sandbox is also
proved intentionally different from the Gateway raw environment material.

No new owner field, attestation surface, public projection, package export,
positive workspace authority, provider/tool/MCP/grant, or runtime capability is
introduced by this correction. This is a PASS for the Option C correction
only. It does **not** pass G2, authorize G3, or activate a nonempty
`development_open` capability; a replacement G2 safety fan-in remains required.

## Review provenance and fingerprints

- Review date: `2026-08-05`
- Review mode: fresh independent source/test/contract review; this report is
  the only repository file written by the reviewer
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Active plan SHA-256:
  `b9c280ee3b19e78b9bc79f12e88f3323457dae89564a73821f27c4371b1c409c`
- Decision packet `90` SHA-256:
  `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986`
- Approval record `93` SHA-256:
  `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6`
- G2 RETURN `119` SHA-256:
  `2ecca82d534b2451dc40fa642e352801c1aeb2293cb791d45c762ea4388e5b6f`
- Gateway warning RETURN `120` SHA-256:
  `57038709ee2376cf11fc21bef5344b95bdc985edbd6526d359b3a9fc21a13bb3`
- Option C audit `121` SHA-256:
  `c916622da4eb4a604d7e05ebf91b6a55ae2ec8d472f9a1e1b8c9762af0085a10`
- Option C bounded review `122` SHA-256:
  `e1b2eefc2786f17d8a960b045b5476931c98faf47b9613c299ce55bb3e7cf6b8`

Current reviewed implementation fingerprints:

| File                                                        | SHA-256                                                            |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| `composition/runtime-collaboration.providers.ts`            | `f08970fbd0dc2fd92c6826069f17a19e1a1eb1c2108b1a92b71974731ff352de` |
| `composition/runtime-warning-contract.test.ts`              | `29e9e3546b0e1b4d29e0bad94f5e810b1297f8ba4d7e2f458cc6f846b8ab3c8c` |
| `composition/gate-enforcement.providers.test.ts`            | `43066b0333f1b3082c5dae5f6235982302d5c7d77b9580b35ec6368b1361281b` |
| `composition/gate-enforcement-rollback.integration.test.ts` | `156c11b9cfd63a91f3f2ac6d7dd55bd71bef3fc357d6b908ed71b21d64c49ba4` |

The Agent Runtime public preparation contract, posture policy, and lifecycle
hashes remain exactly the values independently recorded by report `122`:

| Owner material                                           | SHA-256                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------ |
| `application/ports/inbound/prepare-runtime-execution.ts` | `954ea5189f0b1db356913007d95dfc0052288aa063b3a3c70cc339efd06972a1` |
| `domain/decision-gate/runtime-enforcement-posture.ts`    | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` |
| `application/runtime-preparation-lifecycle.ts`           | `a6d9f2252295803014cbb6ff37d3ab41fa3eac2d5e7868273d7107ea4a6b4c19` |

This continuity proves that the correction did not add or change an Agent
Runtime owner contract or implementation surface after the Option C decision.

## Contract and architecture findings

### Owner boundary and carrier shape — PASS

`assertRuntimeStrictParity(...)` performs only the bounded consumer checks
authorized by audits `121`/`122`:

1. `runtimeAccess`, `effectiveToolPolicy`, and `sandbox` must be present
   non-array objects.
2. `evaluations` must be an array and every entry must be a non-null object.
3. A present `effectiveBlockingGuardrail` must be a non-null object; its
   decision and internal meaning are not interpreted.
4. The returned posture must be structurally equal to the complete posture
   mapped and supplied by the Gateway.
5. Every evaluation must match the exact typed decision table and must omit an
   own `syntheticApproval` property.
6. Exactly one fully correlated owner posture attestation must exist.

After those checks, the provider records a bounded private projection and
returns `preparation` itself. It does not clone, patch, normalize, digest, or
reconstruct `runtimeAccess`, `effectiveToolPolicy`, `sandbox`, evaluations, or
`effectiveBlockingGuardrail`.

### No Gateway sandbox/tool semantic recomputation — PASS

The previously returning `hasPositiveSandboxDrift(...)` classifier is absent.
Fresh production-source scans found no post-owner comparisons or
interpretation of:

- workspace/tool modes;
- read/write roots;
- cwd or executable sets;
- provider-native execution mode;
- mounts, mount access, or mount roots;
- symlink, byte-limit, blocked-pattern, or environment-inheritance semantics;
  or
- blocking-guardrail decision meaning.

The Gateway raw sandbox is used only before owner invocation to obtain the
existing workspace/artifact/session/temp/surface input facts and scope mapping
root. The Agent Runtime owner remains the sole producer of effective policy,
sandbox, and guardrail material.

### Exact posture equality and attestation — PASS

The returned posture is compared with the exact mapped union value, preserving
full environment and activation correlation: campaign ID, actor, reason,
scope refs, approved workspace roots, activation/expiry times, and rollback
reference.

Attestation candidates include either `target: posture` or either stable owner
posture rule ID. Cardinality must be exactly one, so a duplicate posture target
or a stable posture rule hidden under a different target fails closed. The
single candidate must match the exact mode-specific rule, reason, target,
strength, enforcement mode, `allow -> allow`, `wouldBlock: false`, finite
timestamp, and scope refs:

| Mapped posture                                      | Required stable rule                               | Required reason                                    | Required scope               |
| --------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------- | ---------------------------- |
| enforced, including default/explicit and scope miss | `runtime.posture.enforced`                         | `runtime_posture_explicit_enforced`                | `[]`                         |
| matched local/test open                             | `runtime.posture.development_open_empty_allowlist` | `runtime_posture_development_open_empty_allowlist` | exact activation `scopeRefs` |

The fake-owner matrix rejects missing, duplicate, conflicting, wrong-rule,
wrong-mode, wrong-reason, wrong-target, wrong-strength, blocking/non-allow,
wrong-scope, and non-finite attestation material before private recording or
driver use.

### Typed decision and synthetic-approval boundary — PASS

Every evaluation is constrained to exactly four rows:

| Evaluated          | Effective            | `wouldBlock` | Result |
| ------------------ | -------------------- | ------------ | ------ |
| `allow`            | `allow`              | `false`      | accept |
| `warn`             | `allow_with_warning` | `false`      | accept |
| `require_approval` | `require_approval`   | `true`       | accept |
| `block`            | `block`              | `true`       | accept |

All other pairs, unknown equal strings, and inconsistent booleans reject. The
focused matrix exercises all four accepted rows and representative/full typed
difference, blocking-warning, inconsistent-boolean, and unknown-equal cases.
Own-property detection rejects `syntheticApproval` even when its value is
explicitly `undefined`.

### Actual-owner nonactivation and pass-through — PASS

The actual-owner test uses
`createChatGatewayRuntimeExecutionPreparationUseCases()` with fresh route
sessions/compositions for:

- default enforced;
- explicit enforced;
- matched local development-open;
- matched test development-open; and
- a test campaign scope miss mapped to enforced.

Across these rows it proves equivalent effective tool policy, owner-normalized
sandbox, guardrails, blocking guardrail, and effective blocking guardrail. It
also proves no evaluation owns `syntheticApproval`, and verifies the expected
stable posture rule for every row.

The returned preparation, `runtimeAccess`, effective tool policy, sandbox, and
effective blocking guardrail retain exact owner object identity. The same test
explicitly proves that owner-normalized sandbox `writeRoots` and mounts are not
structurally equal to the Gateway raw sandbox. This establishes Option C and
guards against reintroducing invalid raw/effective structural equality.

### Rollback, warning, private evidence, and public boundary — PASS

The retained fresh-process integration constructs mapped, clean-restart, and
explicit-enforced compositions and recorders. It proves:

- deterministic and structured route parity;
- byte-identical public Socket event emission;
- exact owner-result return;
- retained `warn -> allow_with_warning` evidence;
- equivalent mapped/strict capability projections;
- clean private-recorder state per process; and
- no campaign residue after clean or explicit-enforced rollback.

Fresh public-boundary scans found no gate environment key, `runtimeAccess`,
campaign, scope-status, posture, or private-recorder projection in Socket/
WebSocket publishers, public client/publisher ports, public reply/status/trace/
inspection material, or evidence CLIs. The current Gateway package diff remains
the previously reviewed developer-ready smoke script only; no export,
dependency, root workspace/reference, manifest, lockfile, or boundary-map
change belongs to this correction.

The first Agent Runtime open rule remains
`runtime.posture.development_open_empty_allowlist`. Current owner tests and the
cross-mode Gateway test show no tool, shell, provider-native tool, MCP, grant,
workspace-write, or external-action activation. The production workspace-write
authority source also remains the reference-free unavailable implementation
and projects `hasWriteAccess: false`.

## Fresh validation evidence

| Check                                             | Result                         |
| ------------------------------------------------- | ------------------------------ |
| Focused Gateway Option C set                      | PASS — `3 files / 61 tests`    |
| Agent Runtime owner-material test                 | PASS — `1 file / 31 tests`     |
| Full Chat Gateway suite                           | PASS — `269 files / 804 tests` |
| Chat Gateway typecheck                            | PASS                           |
| Agent Runtime typecheck                           | PASS                           |
| Chat Gateway build                                | PASS                           |
| Chat Gateway lint                                 | PASS                           |
| Root typecheck                                    | PASS                           |
| Root fitness                                      | PASS                           |
| Prettier check over the four correction files     | PASS                           |
| Harness plan packet strict check                  | PASS — `0 issues / 0 warnings` |
| `git diff --check`                                | PASS                           |
| Production no-recomputation/public-boundary scans | PASS                           |

The Agent Runtime aggregate suite was not rerun for this correction and is not
claimed as new PASS evidence. Report `119`'s sandbox loopback limitation remains
accurately separate from the pure owner-material and Gateway checks above.

## Findings by severity

### Critical

None.

### High

None.

### Medium

None.

### Low

None.

## Final disposition

**PASS the Gateway Option C runtime-nonactivation correction.**

Reports `120` and `122` are closed by current source and fresh evidence. The
next allowed action is a different replacement G2 final safety fan-in that
reconciles this correction with A1/A2/A3/A4, strict omission, workspace-write
authority, public stability, and rollback. Do not mark G2 passed or begin G3
from this correction review alone.

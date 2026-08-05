# Gateway Owner Warning Parity Correction Final Review

## Verdict

**RETURN — the valid owner warning correction is correct, but the same
production change leaves independently widened sandbox roots, execution cwd,
provider mode, and mount authority admissible.**

The Gateway now preserves the Agent Runtime owner's established
`warn -> allow_with_warning` representation when `wouldBlock` is false. It
continues to reject the other typed decision differences, a blocking warning,
and synthetic approval. Omitted, explicit-enforced, matched local/test, scope-
miss, rollback, exact-result, recorder, and effective-guardrail tests pass.

However, `hasPositiveSandboxDrift(...)` implements only a partial semantic
allowlist. An owner result can add a read/write root, move the execution cwd,
change provider-native execution from `disabled` to `restricted`, or add/
retarget a non-`agent_write` writable mount without triggering the check. The
exact owner sandbox then reaches the final driver. This contradicts the
dispatch requirement that every positive sandbox/executable/mount drift be
rejected and does not close report `119` safely.

This RETURN is bounded to the same one Gateway production file and its tests.
It does not reopen accepted predecessor slices or authorize G2/G3, positive
authority, provider/tool/MCP/grant activation, or public contract work.

## Review provenance and fingerprints

- Review date: `2026-08-05`
- Review mode: fresh independent read-only source/test review; this report is
  the only file written by the reviewer.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Bound G2 RETURN report `119` SHA-256:
  `2ecca82d534b2451dc40fa642e352801c1aeb2293cb791d45c762ea4388e5b6f`
- Reviewed production file SHA-256:
  `15aab35983f4231d52bcdaceea6f749b14fd9c818a63089ddd8266d13469bf98`
- Warning-contract test SHA-256:
  `1fb6dd83c78f5ec571c80216464db0dbc23de9771e66f34697eec42b550a30ec`
- Rollback integration test SHA-256:
  `156c11b9cfd63a91f3f2ac6d7dd55bd71bef3fc357d6b908ed71b21d64c49ba4`

The correction-time file set is exactly:

- `composition/runtime-collaboration.providers.ts`;
- `composition/runtime-warning-contract.test.ts`; and
- `composition/gate-enforcement-rollback.integration.test.ts`.

No other production file, owner package, public Socket/CLI/trace/status/reply/
inspection boundary, recorder implementation, persistence source, package,
export, dependency, root configuration, manifest, lockfile, or boundary map
changed in this correction.

## Accepted correction findings

### Owner warning decision pair

`ownerStrictDecisionPair(...)` now admits:

- any identical typed evaluated/effective pair; and
- only the owner-defined `warn -> allow_with_warning` non-identical pair when
  `wouldBlock === false`.

The complete remaining typed difference matrix is exercised and rejected.
`warn -> allow_with_warning` with `wouldBlock: true` rejects. Synthetic approval
rejects before recorder or driver use. Equal `allow -> allow` and
`block -> block` evidence is exercised by the owner fixtures; source inspection
confirms equality also admits `require_approval -> require_approval`.

This is recognition of the existing owner representation, not construction of
a Gateway effective decision. The Gateway returns the exact preparation object
and records the exact owner decision codes in its private projection.

### Required scenario coverage

The focused warning test covers:

- omitted/default enforced;
- explicit enforced;
- matched `local` and `test` campaigns;
- campaign scope miss mapping to explicit enforced while retaining requested-
  campaign status in private evidence;
- every other typed non-identical decision pair;
- blocking warning and synthetic approval;
- tool-policy workspace-write and provider-native drift; and
- the currently selected sandbox mode/provider/mount cases.

The rollback integration constructs new mapped, clean-env, and explicit-
enforced compositions and recorders. It proves exact owner-result identity,
warning retention across all three, equal mapped/strict capability projection,
fresh recorder state, `allow_with_warning` private evidence, and no campaign
residue after clean/explicit rollback.

The Runtime wrapper continues to return the exact owner preparation. Therefore
the exact `runtimeAccess` object and its `effectiveBlockingGuardrail` identity
are retained; no fallback or cloned final carrier is introduced.

## Returning finding

### HIGH — partial Gateway sandbox semantics admit untested positive authority drift

`composition/runtime-collaboration.providers.ts:302-323` attempts to classify
positive sandbox differences. It checks:

- `workspace_write` mode and `agent_write` mounts when workspace edit was not
  requested;
- fully `allowed` provider-native tools;
- symlink widening;
- increased byte limits;
- removal of blocked patterns;
- environment inheritance; and
- added executable names.

It does **not** compare several authority-bearing facts already supplied by the
existing raw sandbox source:

1. `readRoots`: an owner may append an arbitrary readable root;
2. `writeRoots`: an owner may append the workspace or an unrelated writable
   root while leaving `mode: 'read_only'` and mounts unchanged;
3. `execution.cwd`: an owner may move process execution outside the raw
   workspace root;
4. `execution.providerNativeTools`: raw `disabled` may become `restricted`
   because only `allowed` is rejected;
5. mount identity/root/kind: an owner may add or retarget an
   `approved_root`, `runtime_write`, or `ephemeral_write` mount; and
6. a mount's non-`agent_write` access may widen independently of the top-level
   mode.

Each case can preserve all currently checked root aliases, surface, tool
policy, decision pairs, synthetic-approval absence, limits, patterns,
environment inheritance, and executable set, so `assertRuntimeStrictParity`
accepts it. `RuntimeTextExecutionContext` then intentionally passes that exact
owner sandbox to the final driver. A partial semantic classifier at the
Gateway cannot establish nonactivation and duplicates only some Agent Runtime
sandbox meaning.

The current tests do not isolate these cases:

- the “sandbox write grant” fixture adds `writeRoots` only while also setting
  `mode: 'workspace_write'`, so the mode check masks the missing root-set
  check;
- the “sandbox mount grant” fixture changes an existing mount specifically to
  `agent_write`, so it does not cover an added/retargeted
  `runtime_write`/`ephemeral_write` or approved read mount; and
- no executable-addition, cwd, read-root, standalone write-root, restricted-
  provider, or mount-root/kind case exists.

This is a real authorization gap, not only missing test coverage.

### Required bounded correction and architecture boundary

The correction must reject every counterexample above without extending the
Gateway's partial interpretation of sandbox semantics. Two routes are
architecturally possible, and the writer must use only the one already proved
by the accepted owner contract:

1. If the current first-slice Agent Runtime contract guarantees that its
   `runtime.sandbox.strict_parity` result is value-equivalent to the normalized
   sandbox produced from the exact Gateway-supplied raw root/surface facts,
   replace the individual root/surface checks plus
   `hasPositiveSandboxDrift(...)` with one complete **structural provenance
   equality** check. The current owner implementation resolves from those same
   facts and snapshots/clones the result, and current mapped tests already show
   value equality. This candidate compares provenance material; it does not
   select a policy, change the owner result, or require object identity.
2. If owner normalization is allowed to produce a structurally different but
   valid strict sandbox, the Gateway may not invent a larger semantic drift
   classifier. That would recompute owner sandbox meaning. In that case the
   work must STOP and return to an explicit owner-contract decision for an
   owner-issued strict-parity/provenance attestation or another owner-defined
   validation seam.

In either route, the accepted final carrier remains the exact owner
`runtimeAccess`, sandbox, and effective guardrail. This review does not approve
a new digest, attestation, public field, or owner surface; it records the
decision boundary if simple structural provenance is not already contractual.

Extend `runtime-warning-contract.test.ts` with isolated cases proving rejection
of:

- added `readRoots`;
- added `writeRoots` without a mode change;
- changed `execution.cwd`;
- `disabled -> restricted` provider-native execution;
- added executable;
- added/retargeted mount root or kind for read/runtime/ephemeral access; and
- every other unequal sandbox field.

Also add a cloned-but-deep-equal owner sandbox acceptance case and explicit
equal-pair cases for `allow`, `require_approval`, and `block`. Re-run the
existing omitted, explicit, matched local/test, scope-miss, warning rollback,
private-recorder, and identity assertions unchanged.

Under the current value-equivalent first-slice contract, no additional
production file, owner change, public carrier, or policy enum should be
required. If that premise cannot be proved, do not broaden the one-file
correction; use the explicit architecture decision described above.

## Validation evidence

| Check                                                                                            | Result                      |
| ------------------------------------------------------------------------------------------------ | --------------------------- |
| Focused warning/mapping/rollback/recorder set                                                    | PASS — 5 files, 55 tests    |
| Chat Gateway full suite                                                                          | PASS — 269 files, 775 tests |
| Chat Gateway typecheck                                                                           | PASS                        |
| Chat Gateway build                                                                               | PASS                        |
| Chat Gateway lint                                                                                | PASS                        |
| Root typecheck                                                                                   | PASS                        |
| Root fitness with `PYTHONPYCACHEPREFIX=/tmp/orca-harness-plugin-pycache`                         | PASS                        |
| `git diff --check`                                                                               | PASS                        |
| Isolated read/write-root, cwd, restricted-provider, executable, and mount-root/kind drift matrix | MISSING — RETURN condition  |

These green checks prove general regression compatibility but do not exercise
the accepted sandbox counterexamples. No loopback-dependent check was needed
to identify or correct this pure composition-boundary issue.

## Findings by severity

### Critical

None.

### High

- Partial sandbox provenance/drift validation permits positive authority facts
  that the final driver consumes.

### Medium

None beyond the missing focused matrix subsumed by the High finding.

### Low

None.

## Final disposition

**RETURN report `119`'s bounded warning correction for the exact sandbox
provenance correction above.**

Preserve the accepted warning decision-pair logic, exact result/guardrail
identity, scenario/rollback/private-recorder evidence, and all predecessor
closures. After the one-file plus focused-test correction, dispatch a new
independent review. Do not update G2 to passed or begin G3/positive capability
work from this report.

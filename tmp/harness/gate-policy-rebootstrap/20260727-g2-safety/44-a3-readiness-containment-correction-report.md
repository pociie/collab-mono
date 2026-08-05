# A3 readiness containment correction report

## packet_status

`IMPLEMENTED_AWAITING_INDEPENDENT_REVALIDATION`

The exact report-98 two-file correction is complete. Runtime provider-host
readiness is now snapshotted inside one catch-all reflection boundary, and
hostile decision/allowlist material is replaced by fixed value-free evidence.
This packet does not pass or activate G2; G2 remains deferred pending
independent revalidation, A4, and final safety fan-in.

## provenance

- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Preserved A1 authorities: reports 36 and 97
- Preserved A2 final authority: report 92
- A3 implementation authorities: reports 42 and 43
- Correction authority: report 98, high finding H1

## exact_scope

Modified:

1. `apps/components/core-domain/agent-runtime/application/model-execution/provider-host-enforcement.ts`
2. `apps/components/core-domain/agent-runtime/test/provider-host-enforcement.test.ts`
3. this report

No other product, test, plan, prior report, public/export, Gateway, root,
dependency, manifest, lockfile, A1, A2, A4, Track B, or P1-P4 file was edited
by this dispatch. Existing shared-worktree changes were preserved.

## corrected_semantics

`requireProviderHostReady` now accepts runtime material as `unknown` and performs
all inspection inside one containment boundary:

1. Require a non-null object with exact `Object.prototype`.
2. Snapshot required decision fields only through own property descriptors.
3. Reject missing, inherited, accessor-backed, proxy-trapped, revoked,
   wrong-prototype, wrong-type, extra-string, extra-symbol, or otherwise
   unverifiable decision material.
4. Require exact ready or rejected own-key sets; no inherited or extra
   authority is accepted.
5. For a ready decision, require both allowlists to be genuine arrays with
   exact `Array.prototype`, exact own keys consisting only of `length`, and an
   own data `length` descriptor whose numeric value is zero.
6. Reject nonempty, sparse/indexed, accessor-bearing, symbol-bearing,
   extra-property, proxy-trapped, revoked, or wrong-prototype allowlists.
7. For a rejected decision, snapshot `reason` and `wouldBlock` through own data
   descriptors, require `wouldBlock === true`, and accept only the closed
   stable reason vocabulary.
8. Exit the containment boundary before throwing a valid rejected decision's
   preserved stable reason.

Any reflection, descriptor, prototype, own-key, array, proxy, or validation
failure is replaced with:

- class/name: `ProviderHostEnforcementError`
- message: `provider host enforcement blocked`
- policy: `provider-host-empty-v1`
- mechanism: the trusted expected mechanism
- reason: `provider_host_material_malformed`
- `wouldBlock: true`

No hostile exception, getter value, proxy marker, provider output, allowlist
entry, or runtime field is copied into the replacement.

Compatibility controls remain exact:

- `providerHostReady(...)` is accepted;
- `providerHostRejected(...)` still rejects with its validated stable reason;
- existing stable provider-host reason codes and `wouldBlock: true` remain
  unchanged.

## source_managed_adversarial_coverage

The focused test now contains all eight report-98 hostile paths:

1. `decision` accessor;
2. `policyVersion` accessor;
3. `mechanism` accessor;
4. native allowlist accessor;
5. native allowlist proxy with hostile `length` descriptor trap;
6. MCP allowlist accessor;
7. MCP allowlist proxy with hostile `length` descriptor trap;
8. rejected `reason` accessor.

Additional controls cover:

- revoked decision proxy;
- inherited decision fields;
- null/wrong decision prototype;
- wrong field and allowlist types;
- unknown rejected reason;
- extra decision string property;
- extra decision symbol;
- extra allowlist string property;
- extra allowlist symbol;
- allowlist accessor that is never invoked;
- nonempty allowlist; and
- valid helper-created ready and rejected decisions.

Accessor cases assert zero getter calls. Every hostile case asserts the fixed
name/message/policy/mechanism/reason/`wouldBlock` evidence and confirms marker
absence from both `String(error)` and serialized evidence.

## validation

Authoritative commands ran under Node `v22.23.1` and npm `10.9.8`.

| Check | Result |
| --- | --- |
| Focused `provider-host-enforcement.test.ts` | PASS, 1 file / 17 tests |
| Report-40 9-file A3/A1 matrix | PASS, 9 files / 149 tests |
| Full Agent Runtime suite | PASS, 100 files / 992 tests |
| Agent Runtime typecheck | PASS |
| Agent Runtime build | PASS |
| Agent Runtime lint `--no-cache` | PASS |
| Adjacent Gateway unified-stream/terminal-client tests | PASS, 2 files / 4 tests |
| Adjacent Gateway typecheck | PASS |
| `npm run fitness` | PASS |
| Built-code hostile readiness matrix | PASS, 8 cases / 8 stable replacements / 0 leaks |
| Product marker/non-leak scan | PASS |
| Public/export scan | PASS; no export added |
| Dependency/manifest scan | PASS for this dispatch; no dependency or manifest edit |
| `git diff --check` | PASS |

The built-code matrix imported the emitted Agent Runtime implementation and
exercised exactly the original eight hostile paths. It reported:

```text
cases=8 stable=8 leaks=0
```

## compatibility_and_authority

Preserved:

- exact-version Claude/Ollama readiness and strict argv behavior;
- static Codex denial;
- explicit empty OpenAI/Strands SDK registration;
- legacy factory clone/reconstruction containment;
- named-MCP zero-lookup/zero-construction denial;
- A1 host/network/lifecycle admission;
- A2 event/result admission;
- supported empty provider-host decisions and ordinary output behavior;
- adjacent Gateway behavior without readiness recomputation.

No development-open, approval, fallback, public authority, or provider
capability was added.

## stop_condition_audit

| Stop condition | Result |
| --- | --- |
| Correction requires another source or test file | No |
| Any runtime decision property is read before descriptor containment | No |
| Hostile getter or proxy exception escapes | No |
| Valid rejected stable reason is lost | No |
| Public/export/Gateway/dependency/root widening required | No |
| A1/A2/A4 or capability activation required | No |

## residual_risk_and_next_action

- This correction deliberately accepts only exact plain decision objects and
  exact dense empty arrays. Future internal representation changes fail closed
  until separately reviewed.
- The trusted `expectedMechanism` remains an internal typed call-site input;
  foreign readiness material cannot override it.
- Provider-internal behavior beyond the pinned exact-version empty-registration
  mechanisms is not claimed.
- Independent revalidation should rerun the report-98 matrix and then feed the
  accepted A3 result into the still-deferred G2 safety fan-in. A4 remains a
  separate veto.

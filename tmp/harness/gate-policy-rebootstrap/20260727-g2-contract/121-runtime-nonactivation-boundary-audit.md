# Runtime Nonactivation Boundary Audit After RETURN 120

## Verdict

**PASS-READY-BOUNDED — use option C, the existing Agent Runtime owner-issued
posture attestation, and remove Gateway sandbox-policy interpretation. No new
public-contract decision is required.**

The Gateway raw sandbox and the Agent Runtime effective sandbox are not the
same representation and are not required to be. The Gateway supplies root,
surface, and requested tool-policy facts. Agent Runtime normalizes those facts,
owns the effective tool policy, sandbox, evaluations, and effective blocking
guardrail, and returns the exact owner snapshot that reaches execution. A
Gateway raw/effective sandbox equality rule would reject the real owner. A
Gateway positive-drift allowlist would remain an incomplete second sandbox
policy engine.

The minimal correct boundary is already present in the approved owner result:

- the returned posture must equal the exact posture mapped and sent by the
  Gateway;
- enforced posture must carry the exact owner
  `runtime.posture.enforced` attestation;
- mapped local/test posture must carry the exact owner
  `runtime.posture.development_open_empty_allowlist` attestation;
- that posture attestation must remain `allow -> allow`, non-blocking, and
  contain no synthetic approval;
- every evaluation must remain within the already accepted strict decision-pair
  contract and must have no own `syntheticApproval` field; and
- the Gateway must return the exact owner preparation and trust its effective
  tool policy, sandbox, and guardrail without reinterpreting them.

Actual-owner tests, rather than a consumer-side policy copy, must prove that
mapped `development_open` and enforced posture produce equivalent effective
tool policy, sandbox, blocking guardrail, and final carrier behavior while the
first relaxation allowlist is empty.

This correction is authorized by packet `90` and approval record `93`. It adds
no field, digest, verifier, export, policy, capability, or public evidence. If
the implementation instead needs a new owner attestation surface, or requires
the Gateway to defend against an arbitrarily dishonest Agent Runtime owner,
the correction must **STOP** and return to an explicit owner-contract decision.

## Audit provenance

- Audit date: `2026-08-05`
- Audit mode: read-only source/contract review; this report is the only file
  written by the auditor
- Selected plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Public decision packet `90` SHA-256:
  `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986`
- Explicit approval record `93` SHA-256:
  `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6`
- Accepted Agent Runtime final validation `96` SHA-256:
  `6d37646b2de9dba5fe2d5702aa60d1af218d52f48246e63e8dd35a53cfde2346`
- Returning Gateway review `120` SHA-256:
  `57038709ee2376cf11fc21bef5344b95bdc985edbd6526d359b3a9fc21a13bb3`
- Product source edits: `none`
- Plan edits: `none`

## Authority reconciliation

Packet `90` and record `93` already approve all parts needed by option C:

1. Agent Runtime owns the required `runtimeAccess` result containing posture,
   evaluations, effective tool policy, sandbox, and effective blocking
   guardrail.
2. Omitted or explicit enforced posture remains strict behavior.
3. The first Agent Runtime development-relaxation allowlist is exactly empty.
4. The Gateway passes through the complete owner result and may not construct a
   local fallback or recompute the effective owner policy.
5. Missing, malformed, or internally inconsistent owner material must block
   before execution.
6. `syntheticApproval` is forbidden in enforced posture and throughout this
   first empty-allowlist slice.

The approved plan repeats the same owner boundary: the Gateway maps posture,
retains private evidence, and forwards the owner result unchanged. It does not
own runtime filesystem sandbox semantics.

Consequently, using the already-defined posture evaluation as the owner's
empty-allowlist attestation is an implementation correction inside the
approved Gateway mapping boundary. It is not a new public contract and does
not require another user decision.

## Current owner facts

### The owner already emits the required attestation

`RuntimeEnforcementPosturePolicy.evaluate(...)` has two relevant successful
outcomes:

| Mapped input                      | Owner rule                                         | Owner reason                                       | Owner posture                     |
| --------------------------------- | -------------------------------------------------- | -------------------------------------------------- | --------------------------------- |
| explicit enforced                 | `runtime.posture.enforced`                         | `runtime_posture_explicit_enforced`                | the supplied enforced environment |
| valid local/test development open | `runtime.posture.development_open_empty_allowlist` | `runtime_posture_development_open_empty_allowlist` | the validated activation snapshot |

`DefaultRuntimeAccessPreparer.preflight(...)` puts that rule into the first
posture evaluation with:

- `target: 'posture'`;
- `strength: 'development_gate'`;
- `enforcementMode` equal to the owner posture mode;
- `evaluatedDecision: 'allow'`;
- `effectiveDecision: 'allow'`;
- `wouldBlock: false`;
- the exact owner reason and scope references; and
- no synthetic approval.

The same owner method independently builds the effective tool-policy clone and
resolves the effective filesystem sandbox. `settle(...)` clones those owner
values and adds guardrail evaluations without a mode-specific relaxation
branch. Accepted validation `96` independently proved this behavior and the
empty first allowlist.

### Raw Gateway and owner sandbox representations intentionally differ

Both sandbox builders receive the same root and requested-policy facts, but
their representations have different responsibilities. For a disabled
workspace-edit request, examples include:

| Field                         | Gateway raw environment                        | Agent Runtime owner normalization             |
| ----------------------------- | ---------------------------------------------- | --------------------------------------------- |
| `writeRoots`                  | runtime artifact/session/temp roots            | empty unless workspace write is owner-allowed |
| artifact mount                | `runtime_write`                                | `read_only`                                   |
| mount IDs                     | Gateway-local stable labels such as `artifact` | owner-derived kind/root IDs                   |
| descriptions                  | Gateway environment prose                      | Agent Runtime domain prose                    |
| approved roots/mount ordering | Gateway environment construction               | owner normalization and de-duplication        |

These differences are not development relaxation. The exact Agent Runtime
sandbox is the authoritative effective sandbox and is the object carried to
the final driver. Report `120` correctly found that the existing Gateway
partial comparison cannot establish authority safety.

## Option evaluation

| Option                                       | Disposition | Reason                                                                                                                                                                                                                                                                                         |
| -------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A — raw structural parity                    | **REJECT**  | Deep equality is false for the real, valid owner because raw and normalized sandbox representations intentionally differ. Making them equal would couple the Gateway adapter to Agent Runtime normalization and would change an accepted owner boundary.                                       |
| B — Gateway semantic drift allowlist         | **REJECT**  | The current classifier omits roots, cwd, restricted provider mode, and mount identity/kind/root cases. Completing it requires the Gateway to own every current and future sandbox authority rule, violating the no-recomputation contract and creating permanent drift risk.                   |
| C — owner-issued empty-allowlist attestation | **SELECT**  | The exact posture rule and result already exist in the approved owner contract. The Gateway can validate correlation and malformed material, then trust and pass through the exact effective owner objects. Actual-owner equivalence tests prove nonactivation without adding consumer policy. |

## Exact Gateway validation boundary

The Gateway wrapper should receive the exact `mapping.runtimePosture` as its
expected posture, rather than only the reduced effective mode and campaign ID.
It should perform the following checks before private recording or return.

### Common structural and ownership checks

Reject with the existing stable Gateway failure before recorder or driver use
when any of these is false:

1. `preparation.runtimeAccess` is a non-null object.
2. `effectiveToolPolicy` and `sandbox` are present non-null objects. This is a
   presence/type boundary only; their fields are not interpreted.
3. `evaluations` is a real array of non-null objects.
4. `runtimeAccess.posture` is structurally equal to the exact posture sent to
   Agent Runtime. Owner cloning is allowed; identity is not required.
5. Exactly one evaluation is the posture attestation; missing, duplicate, or
   conflicting posture attestations reject.
6. Every evaluation has a supported already-approved strict pair: identical
   evaluated/effective decisions, or the accepted non-blocking
   `warn -> allow_with_warning` owner representation.
7. No evaluation has an own `syntheticApproval` property, including an
   explicitly present `undefined` value.
8. If `effectiveBlockingGuardrail` is present, it is a non-null object. Its
   decision and contents remain owner-owned and are not correlated or patched
   by the Gateway.

The existing `ownerStrictDecisionPair(...)` correction accepted by report
`120` therefore remains. The synthetic-approval check should use own-property
presence, not `value !== undefined`, because packet `90` permits omission only.

### Enforced posture attestation

For every Gateway-mapped enforced posture, including default startup,
explicit-enforced startup, and a development campaign scope miss, require the
single posture evaluation to contain exactly:

```text
ruleId              runtime.posture.enforced
target              posture
strength            development_gate
enforcementMode     enforced
evaluatedDecision   allow
effectiveDecision   allow
wouldBlock           false
reason              runtime_posture_explicit_enforced
scopeRefs           []
observedAt          finite number
```

The reason is `explicit_enforced`, not `omitted_enforced`, because the Gateway
wrapper always sends `mapping.runtimePosture` explicitly to the owner. The
posture environment must equal the exact mapped environment; a scope miss may
therefore legitimately produce enforced/test rather than enforced/production.

### Development-open empty-allowlist attestation

For a matched valid local/test mapping, require the single posture evaluation
to contain exactly:

```text
ruleId              runtime.posture.development_open_empty_allowlist
target              posture
strength            development_gate
enforcementMode     development_open
evaluatedDecision   allow
effectiveDecision   allow
wouldBlock           false
reason              runtime_posture_development_open_empty_allowlist
scopeRefs           exact owner posture activation.scopeRefs
observedAt          finite number
```

The returned owner posture must structurally equal the complete mapped posture,
including environment, campaign ID, actor, bounded scopes, approved roots,
activation/expiry times, and rollback reference. A mode-only or campaign-only
comparison is insufficient.

### Checks that must be removed

The Gateway must remove all of the following from the strict-parity assertion:

- `effectiveToolPolicy` equality against the requested tool policy;
- root, surface, cwd, executable, limit, pattern, symlink, provider-mode, or
  mount comparisons between owner and Gateway raw sandbox;
- `hasPositiveSandboxDrift(...)` and any replacement semantic allowlist;
- direct checks that owner `workspaceEdit` or provider-native policy has a
  particular value; and
- reconstruction, normalization, digesting, or patching of any owner effective
  policy, sandbox, or blocking guardrail.

Those checks confuse an owner result with consumer-computed authority. The
Gateway continues to pass the exact owner preparation object, exact
`runtimeAccess`, exact sandbox, and exact effective guardrail into their
existing carriers.

## Required proof matrix

### Actual-owner equivalence proof

Using `createChatGatewayRuntimeExecutionPreparationUseCases()` rather than a
fake owner, prepare the same runtime request under:

1. default/explicit enforced;
2. matched local development-open;
3. matched test development-open; and
4. campaign scope miss mapped to enforced/test.

For the matched local/test results, prove against an enforced result from a
fresh composition/session:

- `runtimeAccess.effectiveToolPolicy` is deeply equal;
- `runtimeAccess.sandbox` is deeply equal;
- prepared guardrails and blocking guardrail are deeply equal;
- `runtimeAccess.effectiveBlockingGuardrail` is deeply equal;
- no evaluation has an own `syntheticApproval` property;
- the only posture-related difference is the exact owner posture attestation;
- the exact owner result and its nested effective objects are returned without
  a Gateway clone; and
- the same exact carrier reaches the already-tested driver/final-edge path.

The test must also assert that the real owner sandbox is **not** structurally
equal to the Gateway raw sandbox in at least the known write-root/mount
representation. This prevents a future correction from reintroducing option A
under a misleading “strict parity” name.

### Malformed-owner proof

With bounded fake owners, prove fail-closed behavior before recorder/driver for:

- missing/null `runtimeAccess`;
- missing/non-object effective tool policy or sandbox;
- missing/non-array evaluations or a non-object evaluation;
- posture value mismatch;
- missing, duplicate, wrong-mode, wrong-rule, wrong-reason, wrong-target,
  wrong-strength, non-allow, blocking, wrong-scope, or non-finite posture
  attestation;
- synthetic approval as an own field, including `undefined`; and
- malformed present effective blocking guardrail.

Keep the accepted warning matrix and explicit equal-pair cases. Do not add fake
sandbox-widening rejection cases: those would assert that the Gateway is a
second sandbox owner. Owner drift is caught by the actual-owner equivalence
test and Agent Runtime owner tests.

### Rollback and public nonactivation proof

Retain the fresh-process rollback integration and prove that mapped, clean
restart, and explicit-enforced processes:

- retain exact owner warning evidence;
- reproduce equivalent owner capability projections;
- clear campaign evidence from clean/enforced private recorders; and
- emit byte-compatible public events with no campaign/runtime-access fields.

Retain production scans proving no new Socket, CLI, trace, reply, status,
inspection, persistence, package export, dependency, manifest, lockfile, root
configuration, or boundary-map change.

## Exact correction file set

### Production — one file only

- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-collaboration.providers.ts`
  - pass `mapping.runtimePosture` into the assertion;
  - replace raw/effective sandbox and tool-policy drift checks with the exact
    owner posture-attestation checks above;
  - retain the accepted owner warning pair;
  - strengthen synthetic approval to own-property rejection; and
  - delete `hasPositiveSandboxDrift(...)` and now-unused imports/parameters.

### Tests — three existing files only

- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-warning-contract.test.ts`
  - malformed owner/attestation matrix, warning compatibility, exact owner
    pass-through, and synthetic-approval own-property cases.
- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement.providers.test.ts`
  - actual-owner enforced/local/test/scope-miss attestation and mapped-vs-
    enforced effective-result equivalence; explicitly prove raw and normalized
    sandbox representations differ.
- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement-rollback.integration.test.ts`
  - retain actual-owner mapped/clean/explicit equivalence, exact identity,
    warning, recorder reset, and public-byte rollback evidence.

No Agent Runtime production or contract edit is required. Its existing
`test/prepare-runtime-execution-materials.test.ts` should be rerun unchanged as
owner evidence. No public type, package index, export map, adapter, driver,
socket, recorder, plan, root configuration, or manifest file belongs in this
correction.

## Validation commands and acceptance

Run the focused Gateway files first, then the existing accepted package and
governance matrix:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway test -- \
  composition/runtime-warning-contract.test.ts \
  composition/gate-enforcement.providers.test.ts \
  composition/gate-enforcement-rollback.integration.test.ts
npm --prefix apps/components/core-domain/agent-runtime test -- \
  test/prepare-runtime-execution-materials.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm run typecheck
PYTHONPYCACHEPREFIX=/tmp/orca-harness-plugin-pycache npm run fitness
git diff --check
```

Acceptance requires a fresh independent review confirming:

- exact owner attestation validation for both enforced and mapped modes;
- actual-owner effective-result equivalence with raw/normalized structural
  difference explicitly covered;
- no Gateway sandbox/tool/guardrail semantic recomputation;
- exact owner carrier identity;
- malformed/synthetic material blocks before recording or execution;
- no capability or public-surface activation; and
- no file outside the exact correction set changed by this slice.

## No-capability-activation argument

This correction grants nothing. The Gateway mapping still supplies only the
already-approved posture and root/surface facts. Agent Runtime still names the
open rule `runtime.posture.development_open_empty_allowlist`; its owner tests
and the new actual-owner cross-mode test prove identical effective tool policy,
sandbox, and guardrail behavior. No synthetic approval is admitted. The exact
owner objects continue to flow to A4 final-edge enforcement, and no provider,
tool, MCP, skill, hook, grant, credential, workspace-write authority, network
operation, or external action is enabled.

Removing the Gateway's partial sandbox checker does not remove an enforcement
layer. That checker was neither complete nor authoritative. It replaces an
invalid consumer policy copy with the approved owner boundary and regression
proof at the owner/consumer seam.

## Decision sufficiency and STOP boundary

### Decision sufficiency

Packet `90`, final review `92`, and approval record `93` are sufficient for the
exact correction above because they already authorize:

- the required owner `runtimeAccess` result;
- the exact empty first relaxation allowlist;
- Gateway mapping and fail-closed malformed-result handling;
- complete owner-result pass-through without recomputation; and
- private-only evidence and rollback validation.

The stable owner rule/reason is already part of that result. Treating it as the
owner's empty-allowlist attestation adds no contract surface.

### Mandatory STOP

Stop and return to a new explicit owner-contract decision if any correction
requires:

- a new attestation, digest, signature, revision, verifier port, or public
  result field;
- an Agent Runtime source or public-contract edit;
- Gateway interpretation of sandbox roots, cwd, mounts, executable sets,
  provider modes, limits, blocked patterns, or guardrail meaning;
- defense against a semantically dishonest but structurally valid Agent
  Runtime owner result rather than malformed boundary material;
- a nonempty relaxation allowlist, synthetic approval, or any effective
  mapped/enforced behavior difference;
- a public Socket/CLI/trace/status/reply/inspection/persistence change; or
- any provider/tool/MCP/skill/hook/grant/workspace-write/external-action
  activation.

## Final disposition

**Proceed with one serialized Gateway correction using option C, followed by a
different independent validator and a replacement G2 final safety fan-in.**

G2 remains deferred until that correction and fan-in pass. G3 remains not
started, and no development-open capability is activated by this audit.

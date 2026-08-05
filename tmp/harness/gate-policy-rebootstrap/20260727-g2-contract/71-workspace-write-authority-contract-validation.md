# Workspace Write Authority V1 Contract Validation

## verdict

**RETURN**

The packet-`62` contract/source slice is not ready for fan-in. The internal
contract, fixed unavailable source, default composition binding,
descriptor-safe fail-closed admission, negative lifecycle behavior, zero
host/approval collaboration, type-only internal barrel surface, package
checks, root typecheck, fitness, and diff checks all passed.

One high-severity contract finding remains. The resolver's opaque-reference
admission rejects only whitespace, controls, duplicates, and literal input
substrings. It therefore admits a packet reason code, approval-derived prose,
and a base64-encoded candidate root as evidence references and returns
`hasWriteAccess: true`. Packet `62` explicitly forbids all three and requires
the independent non-leak matrix to prove their rejection.

This report makes no source correction. W1, W2, and W3 must not fan in until a
bounded writer closes the finding and a different independent validator
repeats the adversarial reference matrix.

## independent execution provenance

- Validation date: `2026-07-28`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Starting revision: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Validator task: `task_22592692783f`
- Validator dispatch: `ctx_0d62963f1c08`
- Validator terminal:
  `term_bb83e024-4f22-4528-9cb1-56bbc0523d6c`
- W1 writer terminal:
  `term_2f483d42-6e8f-406e-b71d-f1ea495f01aa`
- W2 writer terminal:
  `term_dc17608f-cbad-49db-be8d-f2656d8b844c`
- W3 writer terminal:
  `term_63f7e7bf-7a2e-4877-8207-9198a8098677`
- Runtime: Node `v24.16.0`, npm `11.13.0`
- Packet `62` SHA-256:
  `9d39463107e17826b56cac0d5fee4b18286ea08221ff58ade814aeeb48d23c3d`
- Decision record `64` SHA-256:
  `d9765fcf9bb75fb4d9e989eed1de8b09e4f82434bb2c920b639bd6e6ad334aec`

The validator is different from every W1, W2, and W3 writer. Orca task
provenance records W1, W2, and W3 completed before this validation began.

## high finding

### H1 — forbidden and encoded material is admitted as opaque evidence

Packet `62` requires opaque references not to contain:

- a path, request/run/user/team identifier, or reason;
- prompt, command, environment, credential, or approval prose; or
- a hash, base64 value, other encoding, or concatenation from which those
  values can be recovered.

The required validation repeats that evidence refs must contain no reason,
approval prose, encoded equivalent, or other listed sensitive material.

The current implementation in
`application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts`
implements `referencesAreOpaque` by checking:

1. reference uniqueness;
2. whitespace and control-character absence; and
3. absence of the literal request, team, user, and candidate-root strings.

It does not reject the fixed reason vocabulary, approval-derived labels, or
encoded forms of prohibited values.

A clean read-only `tsx` probe supplied an otherwise structurally valid frozen
authorized fixture and varied only its single `evidenceRefs` entry. All three
forbidden entries were admitted:

```text
workspace_write_authority_expired
  -> hasWriteAccess=true
  -> evidenceRefs=["workspace_write_authority_expired"]

L3dvcmtzcGFjZS9wcm9qZWN0
  -> hasWriteAccess=true
  -> evidenceRefs=["L3dvcmtzcGFjZS9wcm9qZWN0"]

approval_unsettled
  -> hasWriteAccess=true
  -> evidenceRefs=["approval_unsettled"]
```

`L3dvcmtzcGFjZS9wcm9qZWN0` is the base64 encoding of the candidate root
`/workspace/project`.

This is not merely a missing assertion. The current runtime output exposes the
forbidden material on a positive evidence result. It violates packet `62`'s
exact resolver projection and required non-leak matrix and reaches the packet
stop condition that evidence can contain path-derived, reason, or approval
material.

Required correction characteristics:

- fail closed for the complete packet-`62` forbidden-reference matrix;
- preserve fixed value-free false/unavailable output on rejection;
- do not add a production-positive source or capability;
- do not add host, filesystem, approval, provider, network, process, MCP, tool,
  hook, socket, manifest, dependency, or public-surface collaboration; and
- add focused regression cases for at least the three reproduced inputs and
  every other packet-listed forbidden reference class that can be admitted
  syntactically.

The correction owner and exact file authority belong to the coordinator. This
validation report authorizes no edit.

## contract and source validation

The following packet requirements passed source inspection:

- policy version is exactly `workspace-write-authority-v1`;
- operation is exactly `workspace_edit_plan`;
- the 15 value-free reason codes match packet `62`;
- preparation, run-binding, and consumption phases remain discriminated;
- the source port contains exactly `prepare`, `bindRun`, and `consume`;
- the fixed unavailable adapter returns only frozen unavailable results for
  all three phases;
- the production composition binds
  `UnavailableWorkspaceWriteAuthoritySourceService`;
- the resolver takes a frozen own-data preparation snapshot;
- omitted source, source exception, malformed result, unknown discriminant,
  mutable material, negative lifecycle state, and hostile descriptor/proxy
  material return fixed false/unavailable evidence;
- result and `evidenceRefs` arrays are frozen;
- malformed, inherited, accessor-backed, and proxy-trapped resolution inputs
  are rejected before `prepare`;
- the resolver calls only `prepare`; it never calls `bindRun` or `consume`;
- the source and resolver import no filesystem, approval, write, provider,
  network, process, MCP, tool, hook, or socket collaborator; and
- the unavailable adapter has no constructor or instance collaborator.

The default output is exact:

```ts
{
  hasWriteAccess: false,
  workspacePath: candidateRoot,
  source: 'unavailable',
  evidenceRefs: [],
}
```

Candidate-root presence does not promote this fixed result.

## hostile and negative lifecycle matrix

The focused resolver suite passed `24` tests. It independently exercised:

- source omission;
- exact one-call frozen preparation;
- valid synthetic authorized and verified-read-only fixtures;
- request mismatch;
- operation mismatch;
- root mismatch;
- not-yet-valid material;
- expired authority;
- missing revision material;
- revoked authority;
- cancelled authority;
- consumed authority;
- expired verified root;
- all eight source-negative reason states selected by the test;
- thrown source;
- mutable result;
- unknown status;
- accessor-backed source material;
- proxy-trapped source material;
- inherited resolution input;
- accessor-backed resolution input;
- proxy-trapped resolution input;
- blank request reference; and
- inherited principal material.

All tested hostile and negative cases produced fixed false/unavailable output,
and malformed input produced zero source calls. The additional opaque-reference
probe is the one failing adversarial class described in H1.

## zero host and approval calls

The unavailable adapter test passed and proved:

- the adapter constructor arity is zero;
- the adapter instance has no collaborators;
- `prepare`, `bindRun`, and `consume` return frozen unavailable results; and
- no root, authority, or evidence array is emitted by `prepare`.

Static import inspection found no filesystem, approval, registry, write,
provider, network, process, MCP, tool, hook, or socket dependency in the
contract, source port, resolver, or unavailable adapter. Resolver execution
invokes the authority source exactly once through `prepare`; no run binding or
consumption call occurs.

## exports, dependencies, and scope

Packet-`68` correction validation remains intact:

- `domain/prompt-run/index.ts` contains exactly the six authorized type-only
  workspace-authority exports;
- the source port and unavailable adapter use only canonical `import type`
  declarations for those six names;
- no workspace-authority runtime constant, function, class, source token,
  lifecycle helper, reason-code array, or seventh type is barrel-exported;
- the Chat Gateway package has no `exports` map; and
- no public package subpath was added.

Current protected hashes match report `70`:

| Protected artifact                      | SHA-256                                                            |
| --------------------------------------- | ------------------------------------------------------------------ |
| Chat Gateway package manifest           | `27d87c514fb3ac50274fac52c3e383200240fd6f085702afe87467285813959a` |
| Chat Gateway README                     | `b70d1e815b01616d2861e187b9fb872189949e0e5ea3b21106ca218cea3e3d12` |
| root `package.json`                     | `6e3a8d170fa60e90a81a7ce8b26d24484fea22eecd78cdccad1c1fc9f54be797` |
| root `package-lock.json`                | `172b5ece35929f215ce63b9fc1167813efd24e0540e18454c356c7fd6ebb27eb` |
| root `tsconfig.json`                    | `e224594df8b10b9821ad40795b821059b1143ea5a23665f19c092001e9e37ab3` |
| root `turbo.json`                       | `dcd75115af0faa516adf11afef08dff96f4b1a1e0927ccef0945f4844757189c` |
| module boundary map                     | `8edc4e9f28c0110efcd7590bf85816ee6e460d2ed2bc280b2d65ef7bf519e2`   |
| focused port-boundary governance source | `39716f077fae631d13b160c974fc04ffcdbd3ef365ca6f9c48175291e05d0a92` |

Orca completion records show:

- W1 modified exactly its eight authorized product/test files and report `65`;
- W2 modified exactly its seven authorized composition/opening files;
- W3 modified exactly its 15 authorized carrier/test files; and
- the packet-`68` writer modified exactly its four type-only correction files
  and report `69`.

No packet writer completion record names an approval owner, root resolver,
write applier, Conversation, Agent Runtime, public surface, dependency,
manifest, lockfile, root configuration, or boundary-map file.

The shared worktree contains unrelated concurrent changes, including a
pre-existing Chat Gateway package script and README change. Their protected
hashes are unchanged from the pre-W3 report-`70` checkpoint, and none is
attributed to W1, W2, W3, or this validator.

## command validation

### Focused W1/W2 matrix

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  domain/prompt-run/workspace-edit/workspace-write-authority.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts
```

Result: **PASS**, 5 files and 34 tests.

### Chat Gateway

| Command                                                                      | Result                         |
| ---------------------------------------------------------------------------- | ------------------------------ |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`      | **PASS**, 260 files, 682 tests |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | **PASS**                       |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`     | **PASS**                       |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run lint`      | **PASS**                       |

### Cross-owner regression

| Command                                                                | Result                          |
| ---------------------------------------------------------------------- | ------------------------------- |
| `npm --prefix apps/components/core-domain/conversation run test`       | **PASS**, 32 files, 187 tests   |
| `npm --prefix apps/components/core-domain/conversation run typecheck`  | **PASS**                        |
| `npm --prefix apps/components/core-domain/agent-runtime run test`      | **PASS**, 100 files, 1001 tests |
| `npm --prefix apps/components/core-domain/agent-runtime run typecheck` | **PASS**                        |

### Root and architecture checks

| Command                                                                                  | Result   |
| ---------------------------------------------------------------------------------------- | -------- |
| `npm run typecheck`                                                                      | **PASS** |
| `npm run fitness`                                                                        | **PASS** |
| `node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs`          | **PASS** |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict` | **PASS** |
| `node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict`  | **PASS** |
| `git diff --check`                                                                       | **PASS** |

`npm run fitness` reported all central governance and strict documentation
checks passing. Its Turbo phase reported no package-defined `fitness` tasks,
which is the current root-script behavior; the three focused architecture
commands above were therefore also run directly.

## disposition

Return the packet-`62` V1 slice for one bounded correction of H1. Preserve the
strict unavailable source, zero host/approval calls, package/public surfaces,
dependencies, manifests, configuration, and all passed regression behavior.

After correction, a different independent validator must rerun:

1. the focused 34-test matrix;
2. a complete reason/approval/path/identifier/encoded-reference rejection
   matrix;
3. the fixed false/unavailable and zero-call assertions;
4. package test, typecheck, build, and lint;
5. root typecheck and fitness;
6. focused port/layer/shape fitness; and
7. scope, export, dependency, and diff checks.

G2 remains deferred. This validation activates no positive source,
`development_open`, capability, A4 path, approval integration, canonical
filesystem verification, run binding, consumption, or write edge.

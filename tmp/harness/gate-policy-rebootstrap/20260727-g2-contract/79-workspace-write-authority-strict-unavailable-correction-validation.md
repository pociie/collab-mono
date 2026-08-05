# Workspace Write Authority Strict-Unavailable Correction Validation

## Verdict

**PASS**

Decision record `77`'s exact two-file correction is independently validated.
The current resolver cannot produce a positive or reference-bearing projection
from any source preparation return. A structurally admitted request calls
`prepare` exactly once, discards the return value, and returns the exact deeply
frozen false/unavailable evidence. Malformed input and source omission call no
source, and `bindRun` and `consume` are never called.

The exact focused matrices, all full Gateway, Conversation, Agent Runtime,
package and root checks, all four focused architecture checks, Prettier, and
the repository whitespace check pass. Protected owner, port, adapter,
composition, carrier, public, package, dependency, export, configuration, and
governance surfaces remain within the approved boundary.

Packet-`62` V1 **may now fan in**. G2 remains deferred, and this result
authorizes no positive provenance mechanism, positive source, capability, A4
path, `development_open`, approval/root/write integration, or activation.

## Independent Execution Provenance

- Validation date: `2026-07-28` in the configured Asia/Seoul timezone
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Starting revision: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Validator task: `task_5be284f55e2d`
- Validator dispatch: `ctx_51ddf07d7cf3`
- Validator terminal:
  `term_eaa90f80-1970-4191-ac90-4495a97edea6`
- Correction writer task: `task_ec84ef1f9978`
- Correction writer dispatch: `ctx_91b4a3bc7790`
- Correction writer terminal:
  `term_9d04a529-4b76-4297-b70c-33896448d0fe`
- Report-`71` validator terminal:
  `term_bb83e024-4f22-4528-9cb1-56bbc0523d6c`
- Report-`74` validator terminal:
  `term_f7d6e9ef-989c-4867-8fd3-e95356ce3150`
- Runtime: Node `v24.16.0`, npm `11.13.0`

This validator is different from the correction writer and both prior
returning validators. The live Orca dispatch record shows the correction
completed before this validation began.

## Governing Artifact Hashes

All required artifacts were read completely before validation.

| Artifact                   | SHA-256                                                            |
| -------------------------- | ------------------------------------------------------------------ |
| Packet `62`                | `9d39463107e17826b56cac0d5fee4b18286ea08221ff58ade814aeeb48d23c3d` |
| Decision record `64`       | `d9765fcf9bb75fb4d9e989eed1de8b09e4f82434bb2c920b639bd6e6ad334aec` |
| Contract validation `71`   | `a8a982472549dc4bccd0c8866173c922c74db22b94a59d70cbb81a2430e7015e` |
| Routing validation `72`    | `49161e1a0183a8cfbf144b673a9dedea0ed2fc96dec2d2481bc16b03879ea34e` |
| Correction report `73`     | `f0590df82397e7da8029d52076d3a16515d345b01a3f909da1a1a899d1830983` |
| Correction validation `74` | `ca97b9225148f431bc9cb89ed37c0234600c9fb9cb919c5a3d7bd5387697d4ec` |
| Provenance stop audit `75` | `0d43e5b8b2aac98dc9cfe3b4f8c09a829da7f7a17a4fb9dd0fdd38d27e6cba42` |
| Decision request `76`      | `e56bc197297703a93f43c66e494e2141c1bd79f2d8d999f9a2786dde14ac8537` |
| Final review `76`          | `1233bf83461a0a0d83b9456f9313f969075500983b65957a1003baa60c538f5f` |
| Decision record `77`       | `84486fa32bf76887217edb59b3a4322af2f4d7adc06960b0581db30bc1ea7b26` |
| Correction report `78`     | `fd66ee4c452aff37d3f655a42d00275b85f65108474ca46c6618731c2d3b0e51` |

The packet, decision, audit, review, and correction hashes match their
recorded immutable bindings.

## Status-Level Invariant

### Static proof

The corrected
`WorkspaceWriteAccessReadiness.resolve` retains descriptor-safe input
snapshotting and the fixed output constructor. After building the frozen
preparation input, its only source interaction is:

```ts
await this.source.prepare(sourceInput);
return unavailableEvidence(snapshot.candidateRoot);
```

There is no assignment of the source return, no status switch, no positive
admission helper, no reference classifier, and no projection of a root,
authorization, request/run-binding, or evidence reference. Consequently,
source-return contents cannot influence the result:

- a fulfilled `authorized`, `verified_read_only`, `unavailable`, unknown,
  primitive, mutable, accessor-backed, or proxy-backed return reaches the same
  fixed unavailable result;
- a rejected or thrown preparation is caught and reaches the same fixed
  unavailable result;
- an omitted source or malformed input reaches the same result without a
  source call; and
- no code path invokes `bindRun` or `consume`.

The only retained path is the descriptor-safely inspected candidate path from
the resolution input. Source material cannot provide or replace it.

The exact result with an admitted candidate path is:

```ts
{
  hasWriteAccess: false,
  workspacePath: '/workspace/project',
  source: 'unavailable',
  evidenceRefs: [],
}
```

The object and its empty `evidenceRefs` array are frozen. If candidate material
is absent or uninspectable, `workspacePath` is omitted.

### Fresh dynamic probe

A clean Node probe imported the freshly built resolver and did not use the
paired Vitest fixture. It exercised:

- one structurally valid frozen `authorized` result;
- one structurally valid frozen `verified_read_only` result;
- report `71`'s three exact references;
- report `74`'s seven exact canonical-shape references;
- one arbitrary `wra_`-shaped control and one arbitrary non-shaped control;
- a thrown source;
- mutable, accessor-backed, proxy-backed, unknown-discriminant, `null`,
  string, and number returns;
- source omission; and
- nine malformed, inherited, accessor-backed, proxy-trapped, wrong-value,
  extra-key, or missing-candidate input rows.

Probe result:

```json
{
  "verdict": "PASS",
  "validAndHostileSourceRows": 22,
  "historicalAndControlReferenceRows": 12,
  "malformedInputRows": 9,
  "omittedSourceRows": 1,
  "prepareCalls": 22,
  "bindRunCalls": 0,
  "consumeCalls": 0,
  "accessorReturnReads": 0,
  "exactFrozenOutput": true,
  "candidatePathPreserved": true,
  "positiveOrReferenceBearingProjectionObserved": false
}
```

Every admitted row called `prepare` once with the exact frozen preparation
snapshot and frozen principal. All malformed rows called it zero times.
Neither the hostile accessor nor the hostile proxy return was inspected.

### Historical reference reproductions

All references below were supplied inside otherwise structurally valid frozen
authorized results. Every row returned the exact frozen false/unavailable
projection with an empty array, one `prepare`, and zero later-phase calls.

| Origin                           | Reference                           |
| -------------------------------- | ----------------------------------- |
| Report `71` reason               | `workspace_write_authority_expired` |
| Report `71` base64 path          | `L3dvcmtzcGFjZS9wcm9qZWN0`          |
| Report `71` approval prose       | `approval_unsettled`                |
| Report `74` path hash            | `wra_e3af8a7251583e76`              |
| Report `74` reason hash          | `wra_0f2112fcdcc3cf1b`              |
| Report `74` path hex             | `wra_2f6162632f646566`              |
| Report `74` request hex          | `wra_6162636431323334`              |
| Report `74` request base64       | `wra_deadbeefdeadbeef`              |
| Report `74` approval hex         | `wra_617070726f766564`              |
| Report `74` reversed identifiers | `wra_4321dcba8765feeb`              |
| Arbitrary shaped control         | `wra_0123456789abcdef`              |
| Arbitrary non-shaped control     | `caller-authored-reference`         |

The outcome no longer depends on string classification. The stronger
status-level invariant closes the category error identified by reports `71`,
`74`, and audit `75`.

## Protected Architecture and Scope

### Exact correction scope

The correction dispatch completion record names exactly:

1. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts`
2. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts`
3. `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/78-workspace-write-authority-strict-unavailable-correction-report.md`

Thus exactly the two decision-authorized product/test files changed for the
correction; report `78` is the sole additional artifact. Current correction
hashes match report `78`:

| Correction artifact | SHA-256                                                            |
| ------------------- | ------------------------------------------------------------------ |
| Readiness source    | `37e2e606585f57e5f135d358d9112b3ed14487ec2ce6cb90466d1de7d3973f6f` |
| Readiness test      | `8145db4e2b1adc236303c5b8ea2edb6583e501ae6c6cfd9e45936abd7fb51ced` |

The shared worktree contains extensive earlier campaign changes, so a
whole-worktree diff is not correction attribution. Orca dispatch provenance,
the report-`74` pre-correction hashes, the report-`78` final hashes, and the
unchanged protected checkpoint hashes provide the bounded attribution.

### Owner, ports, adapter, and composition

Independent source inspection confirms:

- the domain retains the packet-`62` lifecycle vocabulary without correction
  edits;
- `domain/prompt-run/index.ts` exports exactly the six approved authority
  types through `export type`, with no authority runtime value or seventh type
  exposed there;
- the authority source port still contains exactly `prepare`, `bindRun`, and
  `consume`;
- the access resolver port and evidence union are unchanged;
- the unavailable adapter has no constructor collaborator and returns only
  frozen unavailable results for all three phases;
- `WORKSPACE_PROVIDERS` still binds
  `WORKSPACE_WRITE_AUTHORITY_SOURCE` to
  `UnavailableWorkspaceWriteAuthoritySourceService`;
- the access resolver is still constructed only from that source token; and
- prompt-run submission composition injects the resolver without adding a
  positive source or second lookup.

The corrected source imports only its existing application ports and domain
authority vocabulary. It imports no filesystem, approval, write, root,
provider, network, process, MCP, tool, hook, socket, host, or credential
collaborator.

### Carrier and public compatibility

Source inspection and the exact carrier tests confirm this unchanged path:

```text
opening resolver result
  -> opening snapshot
  -> submission workflow
  -> route collaboration
  -> runtime material
  -> routing material
  -> structured readiness
  -> structured routing
```

The source lookup occurs only in opening readiness. Downstream production code
contains no authority source token or resolver call and passes the same
`workspaceWriteAccess` instance. Routing-context projection copies only the
candidate path and false boolean. Structured Conversation routing reads that
same instance and supplies explicit false. It does not project evidence
references into the model or Conversation call.

The extra public compatibility matrix passed all nine files and 28 tests
covering WebSocket ingress, CLI parsing, socket publication/emission, reply,
public status, structured-route prompt, and system prompt shapes. No
workspace-authority source or private reference field was found in those
surfaces.

### Protected hash inventory

The group digests below are SHA-256 over the ordered per-file `shasum -a 256`
output. They record the exact inspected current state.

| Group                                                             | Files | Aggregate SHA-256                                                  |
| ----------------------------------------------------------------- | ----: | ------------------------------------------------------------------ |
| Domain owner, ports, unavailable adapter and paired tests         |     7 | `a44fe369141ff02b34050857262efbc1197725b5607c4ecc74c431eff5742add` |
| Composition and opening carrier/test surfaces                     |     7 | `9ad8fe2a1124609eaec7350f9565ecdd55e0f5a09eaa6ca76aadfe3e08b9a709` |
| Exact packet-`62` downstream carrier/test paths                   |    15 | `1bc0496a486463ab528814e5870a905345d8831ebe5b42978622a1131663b63f` |
| Nine public compatibility source/test pairs                       |    18 | `0c5b7fec792115fad58d5f5c85c72c48a43e07f9fe16a0bf48b9fb434f7fd728` |
| Package, root configuration, boundary map, focused fitness source |     8 | `df724b553eb1f41aff7f486334340a736df00fee3f14980b71f648e65aa89c8b` |

The individually checkpointed protected hashes remain exactly the values in
reports `71` and `74`:

| Protected artifact               | SHA-256                                                            |
| -------------------------------- | ------------------------------------------------------------------ |
| Chat Gateway package manifest    | `27d87c514fb3ac50274fac52c3e383200240fd6f085702afe87467285813959a` |
| Chat Gateway README              | `b70d1e815b01616d2861e187b9fb872189949e0e5ea3b21106ca218cea3e3d12` |
| Root `package.json`              | `6e3a8d170fa60e90a81a7ce8b26d24484fea22eecd78cdccad1c1fc9f54be797` |
| Root lockfile                    | `172b5ece35929f215ce63b9fc1167813efd24e0540e18454c356c7fd6ebb27eb` |
| Root `tsconfig.json`             | `e224594df8b10b9821ad40795b821059b1143ea5a23665f19c092001e9e37ab3` |
| Root `turbo.json`                | `dcd75115af0faa516adf11afef08dff96f4b1a1e0927ccef0945f4844757189c` |
| Module boundary map              | `8edc4e9f28c0110efcd7590bf85816ee6e460d2ed2bc280b2d65ef7bf519e2`   |
| Chat Gateway port fitness source | `39716f077fae631d13b160c974fc04ffcdbd3ef365ca6f9c48175291e05d0a92` |

The Chat Gateway manifest still has no `exports` map. Its pre-existing
worktree diff adds only `developer-ready-smoke`; it changes no dependency or
public subpath. Root manifests, lockfile, TypeScript/Turbo configuration,
boundary map, and focused governance source have no current diff.

## Command Validation

### Required focused matrices

| Invocation                              | Result                      |
| --------------------------------------- | --------------------------- |
| Exact source/adapter/composition matrix | **PASS**, 5 files, 47 tests |
| Exact carrier/non-leak matrix           | **PASS**, 9 files, 18 tests |
| Extra public compatibility matrix       | **PASS**, 9 files, 28 tests |

### Full package and cross-owner regressions

| Command                                                                      | Result                           |
| ---------------------------------------------------------------------------- | -------------------------------- |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`      | **PASS**, 260 files, 695 tests   |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | **PASS**                         |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`     | **PASS**                         |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run lint`      | **PASS**                         |
| `npm --prefix apps/components/core-domain/conversation run test`             | **PASS**, 32 files, 187 tests    |
| `npm --prefix apps/components/core-domain/conversation run typecheck`        | **PASS**                         |
| `npm --prefix apps/components/core-domain/agent-runtime run test`            | **PASS**, 100 files, 1,001 tests |
| `npm --prefix apps/components/core-domain/agent-runtime run typecheck`       | **PASS**                         |

### Root, architecture, formatting, and diff

| Command                                                                                  | Result                                                                  |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `npm run typecheck`                                                                      | **PASS**                                                                |
| `npm run fitness`                                                                        | **PASS**; central checks pass, zero package-defined Turbo fitness tasks |
| `node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs`          | **PASS**                                                                |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict` | **PASS**                                                                |
| `node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict`  | **PASS**                                                                |
| `node governance/hexagonal-architecture/composition-boundary-fitness.mjs --strict`       | **PASS**                                                                |
| Decision-`76` Prettier check for the exact source/test pair                              | **PASS**                                                                |
| `git diff --check`                                                                       | **PASS**, no diagnostics                                                |

All 18 exact commands required by decision request/final review `76` passed
from this validator's terminal. The direct architecture commands cover the
known root-fitness Turbo phase that currently executes zero package-defined
fitness tasks.

## Residual Risk and Disposition

The current result is intentionally strict:

- `verified_read_only` is projected as unavailable because its references
  have no independently verifiable owner provenance;
- the positive domain and port vocabulary remains inert future material;
- a future positive or reference-bearing projection requires option B's
  separately approved issuer/verifier and lifecycle architecture;
- a caller-supplied source still executes one `prepare` for a valid input, but
  current production composition binds only the zero-collaborator unavailable
  adapter; and
- the wider shared worktree remains dirty with separately attributed campaign
  changes, which this validation neither approves nor reattributes.

No residual defect blocks the exact decision-`77` correction. Packet-`62` V1
may fan in using this PASS together with routing compatibility PASS report
`72`. G2 itself remains deferred until its separately governed later work and
decisions are complete.

# Workspace Write Authority Opaque-Reference Correction Validation

## verdict

**RETURN**

Report `73` closes report `71`'s exact three raw probes, and every commanded
test, typecheck, build, lint, fitness, protected-scope, export, dependency, and
diff check passes. Valid synthetic opaque references also remain accepted.

The complete independent adversarial matrix does not pass, however. The new
canonical shape admits seven forbidden references when the value-derived
material is encoded into the permitted `wra_<16 lowercase hexadecimal
characters>` form. Truncated hashes of the candidate root and a reason, exact
recoverable hex encodings of a short path, request identifier, and approval
prose, a recoverable base64 request identifier, and a recoverable reversed
identifier concatenation all return `hasWriteAccess: true`.

This is the same packet-`62` stop condition as report `71`: forbidden
path/reason/approval/identifier/encoded material can appear in positive
evidence. Packet-`62` V1 must not fan in until a bounded correction closes the
shape-compatible matrix and another fresh independent validator repeats it.

## independent execution provenance

- Validation date: `2026-07-28`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Starting revision: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Validator task: `task_7a9381630783`
- Validator dispatch: `ctx_98240fc4bee9`
- Validator terminal:
  `term_f7d6e9ef-989c-4867-8fd3-e95356ce3150`
- Correction writer task: `task_e84af3a1124c`
- Correction writer dispatch: `ctx_8fba2860ccab`
- Correction writer terminal:
  `term_4ea2e5d6-8671-4017-a04b-e48f92bb9112`
- Runtime: Node `v24.16.0`, npm `11.13.0`
- Packet `62` SHA-256:
  `9d39463107e17826b56cac0d5fee4b18286ea08221ff58ade814aeeb48d23c3d`
- Decision record `64` SHA-256:
  `d9765fcf9bb75fb4d9e989eed1de8b09e4f82434bb2c920b639bd6e6ad334aec`
- Report `71` SHA-256:
  `a8a982472549dc4bccd0c8866173c922c74db22b94a59d70cbb81a2430e7015e`
- Report `73` SHA-256:
  `f0590df82397e7da8029d52076d3a16515d345b01a3f909da1a1a899d1830983`

The validator is distinct from the report-`71` validator, the correction
writer, and every packet-`62` W1/W2/W3 writer. Orca records the correction
dispatch completed before this validation began and names exactly the two
authorized readiness source/test files plus report `73`.

## exact report-71 reproduction

A clean inline Node probe imported the newly built resolver and supplied an
otherwise valid frozen authorized fixture. It varied only the single
`evidenceRefs` entry, exactly reproducing report `71`:

| Reference                           | Access | Projection               | Calls                     |
| ----------------------------------- | ------ | ------------------------ | ------------------------- |
| `workspace_write_authority_expired` | false  | fixed frozen unavailable | prepare 1, bind/consume 0 |
| `L3dvcmtzcGFjZS9wcm9qZWN0`          | false  | fixed frozen unavailable | prepare 1, bind/consume 0 |
| `approval_unsettled`                | false  | fixed frozen unavailable | prepare 1, bind/consume 0 |

For all three, the exact result was:

```ts
{
  hasWriteAccess: false,
  workspacePath: '/workspace/project',
  source: 'unavailable',
  evidenceRefs: [],
}
```

The result and `evidenceRefs` were frozen. This closes the three literal
reproductions but not the complete contract matrix.

## complete adversarial matrix

### raw and non-canonical material

The independent probe exercised `35` rows covering:

- all 15 authority reason codes;
- approval accepted/rejected/unsettled prose;
- literal and normalized paths;
- literal request, run, user, and team identifiers;
- SHA-256 and MD5 path/reason/identifier hashes;
- base64 and base64url path encodings;
- percent, hex, and reversed path encodings; and
- raw identifier concatenation.

All `35` were rejected to the exact frozen false/unavailable value. Every row
called `prepare` exactly once and called `bindRun` and `consume` zero times.

### canonical-shape controls

The matrix then embedded the same forbidden classes in references satisfying
the production admission pattern. The valid opaque control and all seven
forbidden rows were admitted:

| Class                                      | Reference              | Result |
| ------------------------------------------ | ---------------------- | ------ |
| valid opaque control                       | `wra_474e691fd9de463f` | true   |
| truncated SHA-256 of `/workspace/project`  | `wra_e3af8a7251583e76` | true   |
| truncated SHA-256 of the expired reason    | `wra_0f2112fcdcc3cf1b` | true   |
| exact hex of short path `/abc/def`         | `wra_2f6162632f646566` | true   |
| exact hex of request identifier `abcd1234` | `wra_6162636431323334` | true   |
| exact base64 of the supplied request ID    | `wra_deadbeefdeadbeef` | true   |
| exact hex of approval prose `approved`     | `wra_617070726f766564` | true   |
| reversed request/user concatenation        | `wra_4321dcba8765feeb` | true   |

Each admitted row returned
`source: 'authorized_workspace_edit_boundary'`, preserved the forbidden
reference in `evidenceRefs`, called `prepare` once, and called `bindRun` and
`consume` zero times. The opaque control proves that the positive synthetic
contract remains compatible; the other seven rows prove that canonical shape
alone does not establish opacity.

The base64 row uses a request identifier whose canonical base64 spelling is
the 16-character lowercase-hex string `deadbeefdeadbeef`. Decoding that
reference payload recovers the supplied identifier exactly. The path,
request, and approval hex rows are likewise fully reversible, and the
concatenation row recovers the two identifiers by reversing its two
eight-character halves.

## high finding

### H1 — canonical shape admits value-derived evidence

`referencesAreOpaque` first requires:

```text
^wra_[0-9a-f]{16}$
```

It then rejects literal and NFKC-normalized prohibited substrings. That
substring logic cannot identify hashes or reversible transformations once the
result already satisfies the canonical shape.

The new 36-row focused regression is therefore necessary but insufficient. Its
hash, base64, hex, reversed, concatenated, and prose cases are all raw strings
that fail the shape check before their value derivation is meaningfully
tested. It contains no `wra_`-shaped forbidden hash or recoverable encoding.

Packet `62` says opaque references must not be a path, identifier, reason,
approval prose, a hash/base64/other encoding of those values, or a
concatenation from which they can be recovered. The seven positive rows above
violate that exact requirement and fail the requested fixed
false/unavailable projection.

Required correction characteristics remain bounded:

- reject the seven reproduced canonical-shape forbidden rows and the complete
  packet-`62` hash/encoding/concatenation classes;
- preserve admission of genuinely owner-issued opaque references;
- preserve fixed deeply frozen false/unavailable output on rejection;
- preserve one `prepare` call and zero `bindRun`/`consume` calls;
- add canonical-shape adversarial regressions rather than only raw strings;
- add no production-positive source, capability, host/approval collaborator,
  dependency, public surface, manifest, configuration, or boundary change.

This report authorizes no source or test edit.

## focused validation

### Legacy W1/W2 matrix

The exact five report-`71` files were run with only the 36 newly added
parameterized rows excluded:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  domain/prompt-run/workspace-edit/workspace-write-authority.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  -t '^(?!.*fails closed for forbidden evidence reference:).*$'
```

Result: **PASS**, 5 files and 34 tests; 36 new rows skipped.

### New focused regressions

| Scope                                | Result                            |
| ------------------------------------ | --------------------------------- |
| 36 new forbidden-reference rows only | **PASS**, 36 passed, 24 skipped   |
| corrected resolver file              | **PASS**, 60 tests                |
| combined five-file W1/W2 matrix      | **PASS**, 5 files and 70 tests    |
| independent raw adversarial probe    | **PASS**, 35/35 fixed unavailable |
| independent canonical-shape probe    | **FAIL**, 7/7 forbidden rows true |
| valid opaque control                 | **PASS**, accepted                |

## full regression validation

### Chat Gateway

| Command                                                                      | Result                         |
| ---------------------------------------------------------------------------- | ------------------------------ |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`      | **PASS**, 260 files, 718 tests |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | **PASS**                       |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`     | **PASS**                       |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run lint`      | **PASS**                       |

### Conversation and Agent Runtime

| Command                                                                | Result                          |
| ---------------------------------------------------------------------- | ------------------------------- |
| `npm --prefix apps/components/core-domain/conversation run test`       | **PASS**, 32 files, 187 tests   |
| `npm --prefix apps/components/core-domain/conversation run typecheck`  | **PASS**                        |
| `npm --prefix apps/components/core-domain/agent-runtime run test`      | **PASS**, 100 files, 1001 tests |
| `npm --prefix apps/components/core-domain/agent-runtime run typecheck` | **PASS**                        |

### Root and architecture

| Command                                                                                  | Result   |
| ---------------------------------------------------------------------------------------- | -------- |
| `npm run typecheck`                                                                      | **PASS** |
| `npm run fitness`                                                                        | **PASS** |
| `node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs`          | **PASS** |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict` | **PASS** |
| `node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict`  | **PASS** |
| `git diff --check`                                                                       | **PASS** |

Central fitness reported all governance, strict module documentation, and
plugin runtime contract checks passing. Its Turbo phase again reported no
package-defined fitness tasks, so the three focused architecture checks were
also run directly.

## protected scope, exports, and dependencies

All report-`71` protected hashes remain exact:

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

Independent export/dependency inspection also passed:

- the Chat Gateway manifest still has no `exports` map;
- `domain/prompt-run/index.ts` still exposes exactly the six authorized
  workspace-authority types through one `export type` declaration;
- no workspace-authority runtime value, seventh type, or public subpath was
  added;
- the correction source retains only its application-port, source-port, and
  domain-contract imports;
- no filesystem, approval registry, write applier, process, MCP, socket, host,
  provider, network, hook, or credential dependency was added; and
- the protected manifest and lockfile hashes prove no dependency change.

The two correction files currently hash to:

| Correction artifact                        | SHA-256                                                            |
| ------------------------------------------ | ------------------------------------------------------------------ |
| `workspace-write-access-readiness.ts`      | `dd9ca7c617cdcc82a03e67d629c611b76e3113f8dc4b6fe783fe7066a72be967` |
| `workspace-write-access-readiness.test.ts` | `33afdfa7b38d12f42758d7b047029c5594a1d81d9c2f6b3901464c20838b9de0` |

The shared worktree remains intentionally dirty with unrelated concurrent
campaign changes. The correction writer's Orca completion record attributes
only the two authorized readiness files and report `73`; this validator edited
no product source, test, prior artifact, package, governance, dependency, or
configuration file.

## disposition

Return report `73` H1 for another bounded correction. The next correction must
exercise forbidden material after it has been transformed into the canonical
reference shape; raw strings rejected solely by the shape regex do not satisfy
the packet's hash/encoding/concatenation validation.

After correction, use another fresh independent validator to repeat:

1. report `71`'s exact three probes;
2. all 15 reasons and raw approval/path/identifier rows;
3. canonical-shape path/reason/identifier/approval hashes;
4. canonical-shape reversible hex/base64/other encodings and concatenations;
5. fixed false/unavailable, freeze, and source-call assertions;
6. genuinely opaque positive controls;
7. the legacy 34-test and new focused matrices;
8. full Gateway, Conversation, and Agent Runtime regressions; and
9. package/root typechecks, build, lint, central/focused fitness, protected
   scope, export, dependency, and diff checks.

G2 remains deferred. This validation activates no positive source,
`development_open`, capability, A4 path, approval integration, canonical
filesystem verification, run binding, consumption, or write edge.

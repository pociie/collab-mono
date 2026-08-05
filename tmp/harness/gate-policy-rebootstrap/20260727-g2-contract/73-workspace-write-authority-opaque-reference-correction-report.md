# Workspace Write Authority Opaque-Reference Correction Report

## verdict

**PASS**

Report `71` H1 is corrected within the bounded packet-`62` W1 file authority.
Positive preparation material now fails closed unless every projected
reference has the canonical owner-issued opaque shape, remains distinct, and
contains neither literal nor normalized forbidden material. The correction
adds no production-positive source, capability, collaborator, dependency,
public surface, or change outside the authorized readiness source/test pair.

## execution provenance

- Date: `2026-07-28`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Task: `task_e84af3a1124c`
- Dispatch: `ctx_8fba2860ccab`
- Runtime: Node `v24.16.0`, npm `11.13.0`
- Report `71` disposition: bounded correction of H1 only

## changed artifacts

Exactly the two authorized product/test files were edited:

1. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts`
2. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts`

This report is the only additional artifact:

3. `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/73-workspace-write-authority-opaque-reference-correction-report.md`

No third product file, public contract, package, governance source,
dependency, W2/W3 carrier, A4 path, or production-positive source was needed.

## correction

Reference admission now requires the existing canonical synthetic
owner-reference form:

```text
wra_<16 lowercase hexadecimal characters>
```

Admission also rejects duplicates and case-insensitive literal or NFKC
normalized forms of:

- the candidate root and request, user, and team identifiers;
- the policy version, operation, and all 15 authority reasons; and
- path/workspace, request/run/user/team, reason, prompt, command, environment,
  credential, secret/token/password, and approval vocabulary.

The narrow shape rejects path normalization, concatenation, percent/hex/base64
and other recoverable encodings, ordinary digest shapes, and prose rather than
trying to recognize every possible value-bearing string permissively. Existing
opaque `wra_` fixtures remain admitted.

Any rejected source result still projects exactly:

```ts
{
  hasWriteAccess: false,
  workspacePath: candidateRoot,
  source: 'unavailable',
  evidenceRefs: [],
}
```

The result and empty `evidenceRefs` remain frozen. Resolution still performs
one `prepare` call for structurally valid input and zero `bindRun` or `consume`
calls.

## adversarial regression matrix

The focused test adds 36 rejection rows:

- the exact report-`71` reproductions:
  `workspace_write_authority_expired`,
  `L3dvcmtzcGFjZS9wcm9qZWN0`, and `approval_unsettled`;
- literal, normalized, percent-encoded, hex-encoded, and concatenated paths;
- literal request, run, user, and team identifiers plus concatenated
  identifiers;
- prompt, command, environment, credential, and approval prose;
- a SHA-256 path digest, base64url material, and a reversible path form; and
- every one of the 15 authority reason codes.

Every row proves the fixed false/unavailable output, deep freezing, exactly one
`prepare` call, and zero `bindRun`/`consume` calls. The existing positive
authorized and verified-read-only fixtures prove that truly opaque references
and W1 behavior remain intact.

## validation

### Focused W1/W2 matrix

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  domain/prompt-run/workspace-edit/workspace-write-authority.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts
```

Result: **PASS**, 5 files and 70 tests.

The corrected resolver alone passes 60 tests.

### Full Chat Gateway

| Command                                                                      | Result                         |
| ---------------------------------------------------------------------------- | ------------------------------ |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`      | **PASS**, 260 files, 718 tests |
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

### Root and architecture

| Command                                                                                  | Result   |
| ---------------------------------------------------------------------------------------- | -------- |
| `npm run typecheck`                                                                      | **PASS** |
| `npm run fitness`                                                                        | **PASS** |
| `node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs`          | **PASS** |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict` | **PASS** |
| `node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict`  | **PASS** |

Root fitness reported no package-defined Turbo fitness tasks, matching the
known current behavior; the three focused architecture checks therefore ran
directly and passed.

## scope, dependency, and compatibility checks

- Prettier check passed for both authorized source/test files.
- Static import inspection found only the existing application port types,
  source port type, and domain authority contract; no filesystem, host,
  approval, provider, network, process, MCP, tool, hook, socket, or credential
  collaborator was added.
- The protected Chat Gateway manifest, README, root manifests/configuration,
  module boundary map, and focused port-fitness source retain the hashes
  recorded in report `71`.
- No package export or public subpath was added.
- The full Chat Gateway suite covers the previously implemented W1, W2, and W3
  behavior, and the cross-owner suites remain green.
- Scoped status names only the authorized source/test pair and this report for
  this correction.

## remaining work

No correction work remains under this writer authority. Packet-`62` fan-in
still requires the already requested independent validator to repeat the
complete adversarial matrix and final scope review.

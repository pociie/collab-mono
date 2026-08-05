# Workspace Write Authority Port-Fitness Correction Decision Request

## decision status

- `decision_status`: `awaiting_explicit_user_decision`
- `requested_decision`: `yes | no`
- `decision_scope`: exact four-source-file, type-only Chat Gateway
  port-boundary correction
- `capability_activation`: `none`
- `development_open_activation`: `false`
- `production_positive_authority_source`: `not_authorized`
- `public_package_surface_change`: `none`
- `internal_domain_index_change`: `six_type_only_reexports`
- `w3_status`: `blocked`
- `g2_status`: `deferred`

This packet records no approval. Silence, packet-`62` approval, completed W1 or
W2 work, task readiness, support evidence, or merge state cannot answer this
decision.

## explicit approval question

**Yes or no: approve only the exact four-source-file, type-only correction
specified below, including six type-only exports from the internal
`domain/prompt-run/index.ts` surface, while making no package export, public
shape, runtime behavior, governance, dependency, activation, or positive
authority change and keeping W3 blocked until independent validation passes?**

## why a new decision is required

Independent audit `67` reproduced exactly three findings from:

```sh
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
```

One finding is local to the named W1 domain leaf. Two findings enforce an
existing architecture rule: application ports and adapters must import
prompt-run domain values from `domain/prompt-run/index.js`, not a leaf
subpath. The six required types are not currently exported by that index.

Packet `62` explicitly did not authorize a domain index edit (`62:468-469`) and
requires a new decision when the strict slice needs an unnamed file
(`62:716-735`). The omitted index cannot be added by inference, by a W1/W2
completion report, or by W3.

## exact authorized source files and effects

A `yes` authorizes one sole correction writer to edit exactly these four
product files:

### 1. Explicit named domain types

`apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-write-authority.ts`

Authorized effect:

- replace only the current `typeof`-derived definitions of
  `WorkspaceWriteAuthorityPolicyVersion`,
  `WorkspaceWriteAuthorityOperation`, and
  `WorkspaceWriteAuthorityReasonCode`;
- use the explicit literal types already specified at packet `62:116-146`;
- optionally use compile-time `satisfies` checks to keep the existing constants
  aligned with those named types; and
- preserve every runtime constant, literal value, array order, discriminated
  input/result, and lifecycle meaning.

### 2. Canonical internal prompt-run type surface

`apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/index.ts`

Authorized effect:

- add exactly one type-only re-export block from
  `./workspace-edit/workspace-write-authority.js`; and
- export exactly these six types:
  - `WorkspaceWriteAuthorityConsumptionInput`;
  - `WorkspaceWriteAuthorityConsumptionResult`;
  - `WorkspaceWriteAuthorityPreparationInput`;
  - `WorkspaceWriteAuthorityPreparationResult`;
  - `WorkspaceWriteAuthorityRunBindingInput`; and
  - `WorkspaceWriteAuthorityRunBindingResult`.

No constant, class, function, symbol, resolver evidence, policy version value,
reason-code array, lifecycle helper, or other type may be exported by this
decision.

### 3. Outbound source port canonical import

`apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-authority-source.ts`

Authorized effect:

- change only the six domain type imports from the workspace-edit leaf to
  `../../../../domain/prompt-run/index.js`; and
- preserve the source token, interface, method names, parameter/result types,
  promises, and semantics.

### 4. Unavailable adapter canonical import

`apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.ts`

Authorized effect:

- change only the six domain type imports from the workspace-edit leaf to
  `../../../domain/prompt-run/index.js`; and
- preserve the Nest binding, class, method bodies, fixed unavailable results,
  timestamps, reason code, zero collaborators, and runtime behavior.

## exact evidence artifacts after a `yes`

To avoid another unnamed-file ambiguity, a `yes` also authorizes:

- the sole correction writer to create only
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/69-workspace-write-authority-port-fitness-correction-report.md`;
- a different, independent validator to create only
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/70-workspace-write-authority-port-fitness-correction-validation.md`.

Neither report author may edit product source outside the role above. The
validator may edit no product source or test.

## semantic and compatibility effects

The correction is type-only and import-only:

- explicit types replace compiler derivation but retain the exact packet-`62`
  vocabulary;
- the internal prompt-run barrel becomes the canonical source for six existing
  domain types;
- TypeScript-only exports and imports erase from runtime output;
- no authorization can become true;
- no source call, host call, route call, or evidence flow changes;
- W1's fixed unavailable result and W2's one-call opening order and immutable
  evidence identity remain unchanged; and
- no public Socket.IO, CLI, request, event, reply, trace, status, prompt, or
  package shape changes.

The Chat Gateway remains a private runtime application with no `exports` map.
This decision does not turn its internal domain barrel into a reusable
cross-package contract.

## exclusions

This decision does not authorize edits to:

- any fifth product source or any test;
- any W2 or W3 carrier/workflow file;
- `governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs`;
- any other governance file or boundary map;
- `apps/components/generic-sub-domain/chat-gateway/package.json`, README,
  package-root entry, public export, or subpath;
- any root package, workspace, TypeScript, Turbo, CI, manifest, lockfile, or
  dependency;
- Conversation, Agent Runtime, A4, approval, root resolution, write
  application, run binding, consumption, or final write-edge code;
- a production-positive authority source or canonical filesystem verifier;
- Socket.IO, CLI, reply, trace, status, prompt, public DTO, or evidence payload
  material; or
- `development_open`, any capability, relaxation allowlist, Track B, or P1-P4.

It does not weaken A1/A2/A3, explicit denial, workspace/path, network/secret,
approval, execution-target, cancellation, revocation, consumption, or
write-time containment floors.

## implementation and validation sequence

The required serialized sequence is:

```text
explicit yes
  -> one correction writer: four exact source files + report 69
  -> independent validator: report 70 only
  -> coordinator reviews PASS evidence
  -> W3 may be reconsidered under its existing packet-62 authority
```

W3 remains blocked during the decision, correction, and validation. A `yes`
does not dispatch or complete W3 and does not broaden W3's exact file list.

The correction writer and independent validator must run:

```sh
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs

npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  domain/prompt-run/workspace-edit/workspace-write-authority.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts

npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
```

Required results:

- the focused Chat Gateway port-boundary command passes with zero findings;
- the five W1/W2 focused files retain the current 34 passing tests;
- lint and both component architecture commands pass;
- the correction causes no new typecheck/build diagnostic;
- until W3 is implemented, typecheck/build may retain only the already recorded
  report-`66` async opening mismatch at
  `prompt-run-submission-collaborators.ts:108`; that known diagnostic is not
  authority to edit the file in this correction;
- Prettier and scoped whitespace checks pass for the four source files and
  reports `69`/`70`;
- a scoped diff lists only the role-authorized files; and
- hashes/diffs prove the package manifest, README public-surface statement,
  root configuration, boundary map, governance source, tests, W2 files, and W3
  files are unchanged.

The independent validator must inspect the emitted/source diff, not rely only
on test results, and must confirm that the index exports are type-only and
limited to the six exact names.

## rollback

Rollback is one bounded revert of:

1. the three explicit domain type aliases;
2. the six type-only prompt-run index exports; and
3. the two canonical import-specifier changes.

The revert must touch only the same four source files. It restores the W1/W2
runtime checkpoint because the correction has no runtime behavior, but it also
restores the three known fitness findings. W3 therefore remains blocked after
rollback.

Rollback may not restore path-presence authority, remove the fixed unavailable
source, change composition, weaken approval/write-time floors, or edit packet
`62`.

## stop conditions

Stop and return to another explicit decision if:

- any product file other than the four exact paths is required;
- any test edit is required;
- more than the six exact domain types must be added to the prompt-run index;
- any runtime value must be re-exported;
- a package export/subpath, manifest, dependency, root configuration,
  boundary-map, or governance change is proposed;
- the correction changes runtime output or authorization semantics;
- the focused fitness command still reports a finding or reports a new one;
- any correction-caused typecheck, build, lint, focused-test, or component
  architecture failure remains;
- the report-`66` single expected async boundary expands to another diagnostic;
- W3 would need a file outside its existing packet-`62` list; or
- any packet-`62` hard floor or exclusion would be weakened.

## consequences of `yes`

A `yes`:

- authorizes only the four exact source edits and reports `69` and `70`;
- approves the six type-only internal domain-index exports needed to satisfy
  the existing architecture rule;
- preserves all runtime, package, public-shape, and safety semantics;
- authorizes no test or governance edit;
- does not approve or dispatch W3;
- permits the coordinator to reconsider W3 only after report `70` independently
  records a complete `PASS`; and
- keeps G2 deferred with no activation or positive authority source.

## consequences of `no`

A `no`:

- authorizes no correction or new report `69`/`70`;
- leaves the three independently reproduced fitness findings in place;
- forbids deep-import evasion, type duplication, governance weakening, or
  package/public-surface workarounds;
- keeps W3 blocked;
- leaves W1/W2 runtime behavior and the fixed unavailable source unchanged; and
- keeps G2 deferred with no activation or positive authority source.

## requested record

Record exactly one:

- `yes` — approve only the exact correction, two evidence reports, validation,
  rollback, and continued W3 block described here; or
- `no` — reject the correction and retain the current port-fitness stop.

Until that explicit record exists:

`decision_status: awaiting_explicit_user_decision`.

# Reusable Gate Hook Protocols

## Purpose

This directory owns reusable Hook protocols attached by reference to native
Gate definitions. One Hook unit lives at
`artifacts/gates/hooks/<unit>/hook.json`; its adjacent `protocol.md` explains
the timing and receipt contract.

A Gate Hook owns only reusable boundary timing, evidence capture, failure
handling constraints, and a report-only receipt shape. It never owns the Gate
condition, normalized decision, authority, activation, acceptance, or runtime
effect.

## Attachment Model

```text
gate-hook/v1
  -> gate-definition/v1 hookAttachments[]
       -> consuming Gate binding hookAttachmentIds[]
            -> exact stage or Workflow edge
```

The Gate definition decides which Hooks are compatible with its reusable
evaluation lifecycle. The consuming Loop or Workflow selects the attachment
for one exact binding. A Hook is not activated merely because it is listed on
a Gate definition.

Every attachment records its point relative to Gate evaluation, whether its
receipt is required, how that receipt is used, and its failure policy. The
native checker rejects missing Hook refs, incompatible attachment points, and
failure policies not supported by the Hook protocol.

## Protocol Classes

| Class                   | Purpose                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| `boundary_timing`       | capture before/after Gate-evaluation boundary timing                   |
| `checkpoint_capture`    | capture session, delivery, or settlement evidence at a named boundary  |
| `gate_evidence_adapter` | request a native Checker/evaluator and present its receipt to the Gate |

`gate_evidence_adapter` does not resolve its containing Gate. The functional
Loop, policy, and Checker named by `semanticOwnerRefs` retain the substantive
decision semantics.

## Reusable Portfolio

- harness PreHook and PostHook;
- session checkpoint;
- slice-delivery checkpoint;
- shared-worktree preflight;
- worktree settlement; and
- reusable-artifact lifecycle transition.

The worktree write-admission Gate attaches the shared-worktree preflight and
settlement Hooks. The improvement-disposition Gate attaches lifecycle
transition capture. The postcondition-settlement Gate exposes optional
delivery and worktree settlement Hooks. Loop-assurance Gates demonstrate
reusable pre/checkpoint/post attachments.

Validate the portfolio with:

```sh
node artifacts/gates/spec/scripts/check_gate_definitions.cjs
node --test artifacts/gates/spec/scripts/test_gate_definitions.cjs
```

## Boundary

Gate Hook descriptors and attachments have `authorityEffect: none` and
`runtimeEffect: none`. Runtime adapters must still resolve the exact binding,
inputs, idempotency key, timeout, receipt destination, authority decision, and
effect admission. Mutable receipts belong under runtime artifact boundaries,
not in these reusable units.

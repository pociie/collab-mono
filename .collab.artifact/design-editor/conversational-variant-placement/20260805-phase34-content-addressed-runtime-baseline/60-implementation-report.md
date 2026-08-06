# Phase 34 Implementation Report

## Runtime baseline contract

`@collab/app-design-preview` now defines
`collab-design-preview/runtime-baseline-receipt/v1`. The outer receipt records
the app identity, operation count, optional renderer revision, capture time,
atomic/source-owned flags, and a SHA-256 fingerprint over both child states.

The DOM operation adapter snapshots each active preview operation together with
the exact current style, attribute, class, or text value and the information
needed for later reset semantics. The Agent Runtime Observer renderer snapshots
the active correlation recipe, props, operation identity, and active execution
receipt. The composite adapter captures both, restores both, and uses temporary
compensation snapshots if only one side restores.

## Design Editor integration

Opening a comparison session asynchronously captures the host receipt and the
corresponding Editor-side active preview history and source-candidate state.
Variant switching waits for a successful capture. Restoring the baseline asks
the owning preview host to restore the receipt and then restores the matching
Editor tracking state. Keeping or ending comparison releases host snapshots.

The gallery renders the abbreviated state hash with
`data-runtime-baseline-receipt="content-addressed"`. Async receipt enrichment is
allowed only for the same frozen target identity and cannot replace the frozen
target metadata or immutable concept set.

## Browser smoke correction

The first authenticated smoke attempts still opened the old default Observer
even when the command supplied `previewUrl=5277`. The provisioning helper
replaced the requested URL with the broker's base `grant.toolUrl`, dropping the
safe preview query. This made the smoke test the wrong runtime.

The helper now copies only the allowlisted `previewUrl` parameter after it has
verified that the grant and requested tool origins match. It does not copy
arbitrary query values or the provisioning token. The token is still consumed
by POST and the resulting browser URL remains token-free.

## Runtime isolation

The final smoke used temporary current-worktree overlays:

- Design Editor `:5281`
- Agent Runtime Observer `:5277`
- Admin launch broker `:3104`

Existing Design Editor `:5280`, Observer `:5176`, Admin `:3103`, Chat Gateway
`:3101`, and React `:5273` remained running. All three temporary overlays were
stopped after the passing report was written.

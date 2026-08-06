# Phase 8 Canonical Notion Parent Correction

## Trigger

The first independent validator rejected Phase 8 in
`30-parity-validation.md` because equivalent compact, hyphenated, and
case-varied spellings of one Notion UUID did not share one lock or one parent
comparison rule. No live Notion request was made before or during correction.

## Corrections

### One live-profile identity

`requireConfirmedNotionLiveProfile` still requires the separately entered
confirmation to match the operator's parent value exactly. After that gate, it
canonicalizes the validated UUID to lowercase hyphenated form. The lock digest,
Team and Workspace constructors, redaction check, and released confirmed
profile therefore all use one representation.

The gate regression holds that lock and attempts a nested run using an
equivalent spelling. Compact uppercase, hyphenated lowercase, and case
variation now contend for the same digest-only lock, and the losing callback is
never constructed.

### Provider parent equality

Team now uses its existing semantic Notion ID equality rule for:

- persisted resource parent verification;
- newly created database parent verification; and
- direct-child database enumeration filtering.

Workspace now uses semantic Notion ID equality when validating the explicitly
retrieved page and when scoping exact-title database matches to that parent.
Neither change weakens title, marker, database, data-source, or ambiguity
checks.

### Replay regressions

- Team receives a compact uppercase parent, observes hyphenated provider
  responses, then replays with a case-varied hyphenated parent. It creates five
  databases once and returns `matched` on replay.
- Workspace receives a compact uppercase parent, observes equivalent
  hyphenated/case-varied page and database parents, reuses the exact existing
  database, and performs no create.

## Files Changed

- `e2e/lib/notion/notion-live-profile.ts`
- `e2e/tests/notion/notion-live-profile-gate.test.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-directory-provisioner.adapter.ts`
- `apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts`
- `apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts`
- `apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts`

## Coordinator Validation

```text
Team focused Notion test
  1 file, 10 tests passed

Team full package test
  10 files, 88 tests passed

Team typecheck and lint
  passed

Workspace focused Notion test
  1 file, 16 tests passed

Workspace full package test
  6 files, 39 tests passed

Workspace typecheck and lint
  passed

Focused Notion E2E with every live variable unset
  2 files, 12 tests passed; 1 file, 1 live test skipped

E2E P0/P1 with every live variable unset
  9 files passed, 3 skipped; 61 tests passed, 18 skipped

E2E typecheck
  passed
```

The first sandboxed Team full-test attempt could not bind its temporary
loopback test server (`EPERM`). The identical approved command outside that
sandbox passed 88/88; no assertion failed in the accepted run.

## Claim Boundary

This correction closes only `P8-F-01` and `P8-F-02`. Live external mutation,
provider response conformance, stopped/restarted live services, and cross-host
locking remain unexecuted and unclaimed. The dormant profile must remain
disabled until a coordinator owns an exactly confirmed disposable parent and
exclusive serial run.

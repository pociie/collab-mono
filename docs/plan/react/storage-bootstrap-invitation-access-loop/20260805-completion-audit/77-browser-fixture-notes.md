# Browser Matrix Fixture Notes

Date: 2026-08-05

## Purpose

`75-browser-fixture.mjs` is a loopback-only HTTP fixture for materializing the
accepted `VP-01` through `VP-18` matrix. It follows the current React request
paths and the accepted Phase 5 server-projection rules without starting Notion,
Obsidian, Dapr, a production identity system, or any provider SDK.

`76-browser-matrix-manifest.json` is the capture source of truth. Every VP row
maps to a browser route, scenario, viewport, theme, font, scale, motion
preference, accepted current component/state/slot selectors, sensitive-empty
checks, and an allowlist of fixture response payloads.

This is fixture infrastructure, not evidence that a VP row passed. A capture
runner must still apply the display preferences, execute the named interaction,
run selector and sensitive-value preflight, and record the target/current pair.

## Start The Fixture

The smallest Team/Admin-only setup is:

```sh
node docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/75-browser-fixture.mjs
```

It listens only on `127.0.0.1:3399`. The port can be changed with
`COLLAB_BROWSER_FIXTURE_PORT`; pending states default to four seconds and can
be changed from 250 through 30000 milliseconds with
`COLLAB_BROWSER_FIXTURE_DELAY_MS`. RSC responses use an independent zero-delay
clock by default and can be changed from 0 through 30000 milliseconds with
`COLLAB_BROWSER_FIXTURE_RSC_DELAY_MS`; increasing an HTTP pending delay must
not delay the bounded null Flight responses or create RemoteSlot timeouts.

Health and manifest reads are available at:

```text
http://127.0.0.1:3399/__fixture/health
http://127.0.0.1:3399/__fixture/manifest
```

## Isolated Development Port Contract

Ports `5173`, `3002`, `3003`, `3301`, `3004`, `5176`, `5180`, and the matching
RSC/gRPC endpoints belong to the Woodpecker-managed `macbook-local`
`runtime-full` deployment when its ownership metadata is present. A developer
or browser validator must not stop, borrow, or proxy into that deployment to
produce evidence for this worktree.

The completion-audit browser lane uses the following loopback-only isolated
range instead:

| Surface                   | Port   |
| ------------------------- | ------ |
| Web Vite                  | `5174` |
| Team HTTP                 | `3399` |
| Workspace HTTP            | `3400` |
| Chat RSC                  | `3401` |
| Workspace RSC             | `3402` |
| Team RSC                  | `3403` |
| Report RSC                | `3404` |
| Report HTTP               | `3405` |
| Chat HTTP/socket boundary | `3406` |

Preflight every port before starting the fixture. Any occupied isolated port
is a fail-closed validation blocker; do not fall back to a CI/CD port and do
not kill an unrelated owner.

For a full shell capture, start one fixture process on the isolated proxy
ports:

```sh
COLLAB_BROWSER_FIXTURE_PORTS=3399,3400,3401,3402,3403,3404,3405,3406 \
COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT=3400 \
COLLAB_BROWSER_FIXTURE_DELAY_MS=10000 \
COLLAB_BROWSER_FIXTURE_RSC_DELAY_MS=0 \
  node docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/75-browser-fixture.mjs
```

Then point every Web proxy at its corresponding isolated fixture listener and
start Vite on `5174` without changing the package's canonical CI/CD port:

```sh
COLLAB_TEAM_HTTP_ORIGIN=http://127.0.0.1:3399 \
COLLAB_WORKSPACE_HTTP_ORIGIN=http://127.0.0.1:3400 \
COLLAB_CHAT_RSC_ORIGIN=http://127.0.0.1:3401 \
COLLAB_WORKSPACE_RSC_ORIGIN=http://127.0.0.1:3402 \
COLLAB_TEAM_RSC_ORIGIN=http://127.0.0.1:3403 \
COLLAB_REPORT_RSC_ORIGIN=http://127.0.0.1:3404 \
COLLAB_REPORT_HTTP_ORIGIN=http://127.0.0.1:3405 \
COLLAB_CHAT_HTTP_ORIGIN=http://127.0.0.1:3406 \
  npm --prefix apps/web/react run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Open a manifest route such as
`http://127.0.0.1:5174/?fixture=vp-12`. Vite preserves the browser referrer on
proxied requests, so the fixture reads the `fixture` query parameter from that
referrer. Direct HTTP clients may instead pass `?fixture=vp-12` on each request
or the `x-collab-fixture: vp-12` header. A fixture cookie is set only by the
unlock response to keep the scenario stable across proxied setup calls.

For a pending-state row, set its viewport, display preferences, and motion
emulation before navigation. Then set the explicit `collab_fixture` cookie and
navigate to the row URL. This ordering ensures that pending evidence is
captured at the accepted viewport rather than at the embedded pane's previous
size. The ten-second HTTP delay shown above is the deterministic browser-review
profile; RSC stays at zero delay so authenticated pending rows remain
console-clean.

The Vite proxy defaults remain compatible with the ordinary local runtime and
CI/CD deployment. The `COLLAB_*_ORIGIN` values above are evidence-local
overrides and must not be committed as shared environment defaults. The
fixture never binds a non-loopback address.

For each request, fixture stdout emits a JSON line containing only the method,
path (without query parameters), selected deterministic scenario, and local
listener port. The browser report uses these lines to prove which isolated
proxy targets received traffic. Request bodies, headers, cookies, query
parameters, and invitation values are never logged.

RSC endpoints stay pending for the configured delay and then return the
minimal valid React Flight `null` model (`0:null`) as `text/x-component`.
This keeps first-frame shell capture deterministic and console-clean without
inventing remote component content; it is not RSC content evidence.

## Scenario And Interaction Rules

- The default scenario is `vp-01`; unknown selectors also fail closed to that
  non-authenticated, uninitialized projection.
- `vp-08-empty` and `vp-08-populated` split the two required invitation-member
  states. Both start from the same server-prepared operation; the empty and
  populated rows are local, pre-completion presentation states introduced by
  `task_066ef18afa70`.
- `vp-13-loading`, `vp-13-empty`, and `vp-13-selection` split the project
  context states.
- `invitation-idle`, `invitation-pending`, `invitation-failure`,
  `invitation-accepted`, and `invitation-ambiguous` are the initial invitation
  routes expected by the slice following `task_066ef18afa70`.
- Pending scenarios delay only the selected response. They do not depend on a
  random clock or a live provider.
- `POST /__fixture/reset?fixture=<scenario>` clears the scenario's accepted
  invitation boolean. It stores no submitted value.

For a form interaction, use only the manifest's deterministic
`visualOnlyInputCanary`. It is a nonsecret local placeholder. Never use a real
bootstrap token, credential, invitation code, or recovery value in this
fixture.

The setup schema review is server-projected by `setup.schema-review` and
`schema.compatible`. It contains one compatible, one missing, and one terminal
conflict row with a bounded correlation reference. Initial invitation rows are
reached only after the server returns the prepared setup operation. The rows
remain local drafts until completion, limit roles to `member | observer`, and
contain no invitation code.

## Authorization Coverage

The profiles intentionally keep Team role and system permission independent:

| Scenario/profile          | Team role | `storage:manage` | Team administration | Storage administration |
| ------------------------- | --------- | ---------------- | ------------------- | ---------------------- |
| `vp-15` / owner           | owner     | absent           | allowed             | `403`                  |
| `vp-16` / storage admin   | member    | present          | `403`               | allowed                |
| `vp-17` / observer        | observer  | absent           | `403`               | `403`                  |
| `owner-storage`           | owner     | present          | allowed             | allowed                |
| `vp-13`, `vp-14` / member | member    | absent           | `403`               | `403`                  |

All denials use the same bounded safe error shape. They do not disclose an
inaccessible Team, principal directory, credential, invitation, provider
response, or storage path. Member-visible storage health is a separate redacted
payload from protected storage administration.

The accepted authenticated administration routes are URL-addressable through
the real settings surface: `settings=team` for owner and forbidden checks, and
`settings=storage` for the independent storage-administrator profile. The
`fixture` parameter selects only server data; `settings` selects the same
permission-gated product category a user can open from the application shell.

## Sensitive-Value Boundary

The server consumes mutation bodies as an unparsed byte stream with a 64 KiB
limit. It never logs, parses, compares, caches, echoes, or writes request
bodies. In particular, invitation and recovery plaintext can never enter a
fixture log or response. The only process output is a fixed listening message
containing the loopback origin.

The response catalog contains deterministic identifiers, display names, an
`.invalid` endpoint, fixed timestamps, safe state enums, and bounded
correlation references. It contains no credential, bootstrap token,
invitation code, recovery code, session cookie value, provider response body,
or filesystem path. The successful invitation scenario stores only
`{ accepted: true }` in memory so the next session read can project an invited
member.

Before accepting any capture, the runner must:

1. assert every selector in `sensitiveEmptySelectors` has an empty value;
2. exclude dynamic identity/resource regions declared by the UI from pixel
   comparison;
3. assert forbidden selectors are absent;
4. scan document text and accessibility output for the interaction canary;
5. avoid persisting a screenshot while any sensitive field is populated.

## Contract Boundaries

The Phase 5 readiness packet originally proposed `startup-router`,
`welcome-shell`, and its generic `primary-action` slot. The later accepted
Phase 4C implementation registered `onboarding-welcome`, `onboarding-shell`,
`welcome-primary-action`, and `setup-review`; the Phase 6 invitation contract
explicitly preserves those Phase 4C onboarding selectors. That later accepted
registry supersedes the three older startup/welcome names for VP-01, VP-02,
and VP-14. The manifest records the document paths and replacements under
`contract.selectorSupersession`.

VP-01 and VP-02 therefore preflight the real `onboarding-welcome` idle surface
and `welcome-primary-action`; the pending branch uses
`onboarding-shell[data-state="pending"]` with its `route` and `status` slots.
VP-14 uses the same onboarding-shell transition selector, then identifies the
first ready frame by the existing accessible mobile-menu control instead of
inventing an `app-frame` component selector.

For selectors outside this narrow supersession, `expectedSelectors` remains
the accepted Phase 5/later contract, not a compatibility translation for
implementation-local aliases. A missing selector is a failed preflight and
must not be silently replaced. The fixture adds forward-compatible fields such
as storage `phase` and schema rows; current consumers may ignore extra fields
while the selected setup slice lands.

Completion is deliberately represented as a delayed bounded failure after the
pending capture. The fixture never fabricates or returns the one-time recovery
plaintext required by a real successful completion exchange. Likewise,
invitation administration mutation responses never return a one-time code;
those visual states are out of this accepted VP matrix.

## Validation Commands

```sh
node --check docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/75-browser-fixture.mjs
node -e "JSON.parse(require('node:fs').readFileSync('docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/76-browser-matrix-manifest.json', 'utf8'))"
npx prettier --check \
  docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/75-browser-fixture.mjs \
  docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/76-browser-matrix-manifest.json \
  docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/77-browser-fixture-notes.md
```

Runtime smoke should use a temporary non-default port and must unset live
provider flags. Static scans should cover secret-shaped assignments, request
logging, network clients, non-loopback binds, and forbidden plaintext response
fields.

## Coordinator Provenance Amendment — 2026-08-06

```text
execution_mode: orca_orchestration
executor: Codex browser-matrix fixture worker
task_or_agent_ref: task_b49b9c666d41 / ctx_8fccd70f9808
started_at: 2026-08-05T11:44:10Z
completed_at: 2026-08-05T12:07:04.798Z
files_written: 75-browser-fixture.mjs; 76-browser-matrix-manifest.json; this report
provenance_check: valid successful worker report msg_88a4632b36ea matches the task, dispatch, terminal, and three-file output
evidence_inspected: active Phase 5 contract, accepted VP-01 through VP-18 matrix, current query contracts, and prior temporary fixture only as a lead
accepted_findings: loopback-only deterministic fixture and complete machine-readable VP manifest were materialized without real secrets
rejected_or_non_applicable_findings: no React source, package configuration, live-provider call, or browser acceptance decision was included
unresolved_or_stop_findings: coordinator-owned browser execution and scoring remained after fixture delivery
validation_refs: node syntax; JSON integrity; targeted Prettier; runtime smoke; secret, log, network, and diff scans
residual_risk: fixture fidelity still required independent actual-DOM browser validation
```

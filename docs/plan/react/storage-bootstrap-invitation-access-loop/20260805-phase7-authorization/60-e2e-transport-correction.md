# Phase 7 E2E Transport Authorization Correction

## Outcome

**FINAL-F-03 corrected.**

The coordinator authorization suite now invokes current Admin, Board,
Reporting, Chat WebSocket, Reporting RSC/gRPC, and Provenance/Dapr transport
adapters or controllers with deterministic fakes. It compares complete safe
transport failures, exercises current-session and request-local OBO behavior,
and preserves the frozen fail-closed decisions without opening live ports or
broadening a production package export.

This correction does not address FINAL-F-01 or FINAL-F-02 from
`50-final-security-audit.md`; final Phase 7 acceptance still depends on their
separate owners and a subsequent audit.

## Files

- `e2e/tests/authorization/http-rsc-authorization.transport.test.ts`
- `e2e/tests/authorization/websocket-grpc-dapr-authorization.transport.test.ts`
- this report

The existing `authorization-matrix.test.ts` remains the pure cross-module
decision layer. The two new files add 20 direct transport cases, producing 26
focused authorization tests in total.

## Direct Transport Matrix

### Admin HTTP

- `RequestAuthorityHttpResolver` re-resolves two independent browser cookies;
  revoking one subject makes only that cookie public on its next lookup.
- Team navigation and dashboard responses filter Teams/projects to the current
  membership projection.
- exact configured Admin service identity plus current OBO produces the fixed
  `team:read` authority; wrong audience cannot fall back to a valid browser
  cookie, and a configured service without the required capability receives a
  safe `403` at the Team controller.
- Team owner without `storage:manage` cannot read protected storage, while an
  independent storage administrator can mutate only with the exact Origin.
- invitation mutation rejects a suffix-lookalike Origin, returns only the safe
  DTO, forwards the opaque session to the owner-authorized application service,
  and maps a non-owner result to safe `403`.

### Board HTTP

- browser document mutation requires exact Origin; observer mutation returns
  safe `403` before command execution.
- exact Board identity, audience, token, and current OBO resolve to fixed
  `workspace:read`; wrong audience returns
  `401 internal-service.unauthorized` without cookie fallback.
- a service missing `workspace:read` receives safe `403`; an exact service
  with an OBO subject outside the requested Team receives safe `404`.
- missing and out-of-scope mission selectors produce identical normalized
  complete responses:

  ```text
  status 404
  { code: "resource.not-found", retryable: false, correlationId: "board_<correlation>" }
  ```

- workspace data filters documents/missions to allowed projects; health stays
  public/coarse and diagnostics remain denied to an ordinary member.

### Reporting HTTP and RSC

- HTTP deploy requires exact Origin, ignores the attacker-shaped legacy
  `userId`, and passes only the verified principal actor to the command.
- observer deployment returns safe `403`.
- missing and cross-Team HTTP reports produce identical normalized complete
  safe `404` responses with exactly `code`, `retryable`, and `correlationId`.
- RSC reads only the incoming `collab_session`, passes it as the per-request
  gRPC OBO context, returns private/no-store `401` for anonymous access, and
  makes missing and query-Team-mismatched reports indistinguishable.

### Chat WebSocket

- namespace middleware rejects a suffix-lookalike Origin before authority
  resolution and registers only after the exact-Origin Cookie handshake.
- `open_session`, `publish_message`, `receive_instruction`, `confirm_plan`, and
  `halt_execution` replace participants or actor-like fields with the verified
  principal.
- every event re-resolves the opaque session; revoking one socket disconnects
  it while a second principal's socket remains usable.
- observer write and cross-Team prompt requests return exact stable codes.
- global run/inspection/approval/cancellation events and
  `submit_adjustment` remain denied before their unowned/Dapr capabilities.
- unexpected provider/token/path/stack errors become the exact
  `internal.unavailable` socket body with no reflected raw text.
- interleaved async contexts produce only their own Admin/Board audience and
  OBO session headers.

### Reporting gRPC and Provenance/Dapr

- missing or wrong-audience metadata returns exact
  `UNAUTHENTICATED/auth.unauthenticated` before reader/command invocation.
- a configured identity without `report:write` returns exact
  `PERMISSION_DENIED/auth.forbidden`.
- a current OBO subject outside the restored report Team returns exact
  `NOT_FOUND/resource.not-found`.
- initialization and feedback replace attacker actor/author fields with the
  verified OBO principal; observer initialization is denied.
- missing and cross-Team reads return the identical `{ code, details }` gRPC
  failure.
- the actual Provenance Dapr reader invokes Reporting without metadata and is
  rejected by the Reporting authority resolver before report lookup.

## Harness Boundary

The E2E TypeScript project intentionally does not enable legacy Nest decorator
compilation. Static imports of controller/gateway source would make E2E
typecheck recursively compile production decorator implementations under the
wrong compiler mode. The transport tests therefore use Vitest runtime imports
resolved from `import.meta.url` for decorated controller/gateway classes, while
pure adapters and contracts remain ordinary static imports. This loads the
current TypeScript source in the test runner, keeps `npm --prefix e2e run
typecheck` green, and avoids changes to E2E configuration or production export
surfaces.

No required case was excluded because of a package export. No live Dapr,
Socket.IO, HTTP, RSC, or gRPC port is required.

## Validation

Passed on the final correction:

- focused authorization directory:
  `npx vitest run -c vitest.config.ts tests/authorization` — 3 files, 26 tests;
- `npm --prefix e2e run typecheck` — passed;
- `npm --prefix e2e run test:p0p1` — 49 passed, 17 opt-in/live skipped;
- targeted Prettier and diff checks — passed.

## Residuals

- FINAL-F-01 (Chat wildcard-host Origin configuration) and FINAL-F-02
  (deployment identity placeholders) remain outside this correction scope.
- Board Dapr callback identity remains unimplemented; the tested browser Chat
  adjustment path stays denied.
- Provenance remains functionally unavailable until it receives an exact
  Reporting identity and a current request-local OBO contract.

These residuals do not weaken the new transport evidence. FINAL-F-03 may be
closed, but the existing final audit remains REJECT until the other blocking
findings are corrected and independently re-audited.

# A4 Final Fan-In Report

## Verdict

**PASS — A4 final-edge compatibility and route-session lifecycle are closed.**

The accepted implementation preserves one Agent Runtime-owned opaque session
from route-model readiness through full execution, validates route and full
edges inside the same private authority, and disposes the session exactly once
on success, error, interruption, and cancellation. A never-resolving stream is
now abortable through the concrete OpenAI, Strands, and local CLI execution
edges.

This report does not pass G2 and does not activate `development_open`, a
provider, tool, MCP, skill, hook, workspace write, public transport field, or
Track B feature. G2 remains deferred until Gateway posture mapping, private
original/effective evidence, rollback, and the final safety fan-in pass.

## Bound decision chain

| Material       | Disposition                                                  | SHA-256                                                            |
| -------------- | ------------------------------------------------------------ | ------------------------------------------------------------------ |
| Packet `91`    | complete carrier and lifetime contract                       | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` |
| Packet `93`    | ownership-transfer correction                                | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` |
| Packet `95`    | atomic capture correction                                    | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622` |
| Approval `97`  | conditional `yes` for the exact route-session implementation | `8405a0463161fb277aa79982031f4751fd3c3196ce55ff54f3c705e81df30510` |
| Review `99`    | Agent Runtime public-surface correction PASS                 | `7e340339a2920e0802ea61901e2841b29a1cc72fc7da6c612a266c41b70a1d0c` |
| Review `101`   | test-fake admission correction PASS                          | `a26b80661e54b6108b7f50733cc48a8a6d24f4101e46fd6270bd65f53a141fbb` |
| Packet `106`   | cancellation/session lifecycle extension                     | `07e0f9ca6d09e21ac892c46f76d94d999722049e201b8b1822154372f76b5f00` |
| Review `107`   | lifecycle decision PASS                                      | `da7cbb26e19b25c87d71e6a4f128d0f540e7ee049c26e788395d284dc3a645a8` |
| Approval `108` | conditional `yes` for packet `106`                           | `d22051a81e619afbb246b30f95aeb98fa93515354098e4d73ed677c8eaac1a61` |
| Review `109`   | lifecycle implementation PASS                                | `30ab91a073534400c0097d33f64a134ca02378e50267333ca8232ee266d57d5a` |

## Correction disposition

- Review `98` returned the first Agent Runtime implementation because private
  compatibility views and edge taxonomy leaked through a public subpath.
  Review `99` accepted the correction: only the opaque session and open/close
  ports remain public; route/full views remain composition-private.
- Audit `100` found that `CHAT_GATEWAY_TEST_RUNTIME` returned fakes before
  Agent Runtime admission. Review `101` accepted the corrected collaborator
  injection: fake and real factories now run only after the same private
  preflight, and standalone adapters remain strict-unavailable.
- Reviews `102`-`104` returned synthetic or incomplete terminal-lifetime
  evidence. Those returns exposed a real non-settling cancellation gap rather
  than being waived. Audit `105`, packet `106`, review `107`, and approval
  `108` bounded the required lifecycle extension. Review `109` accepted its
  implementation and actual pending-stream/child-process evidence.

No returned report is treated as passing evidence by this fan-in.

## Requirement matrix

| A4 requirement                                                                      | Accepted evidence                                                                                                                                                  |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| One private authority per composition and isolated session per submission           | Reviews `99` and `109`; identity, copy, foreign, stale, duplicate, and concurrent-session tests                                                                    |
| Route model available before full preparation without a second configuration        | Packets `91`/`93`/`95`; retained route view and later full binding tests accepted by `99`                                                                          |
| Missing, copied, foreign, disposed, or wrong-phase carrier invokes zero fake/host   | Reviews `99` and `101`; route/full admission focused matrix                                                                                                        |
| Same opaque session crosses all model/status/workspace/runtime preparation branches | Gateway carrier tests and module-boundary fitness accepted by `109`                                                                                                |
| Submission captures ownership before throwable trace work and closes once           | Packet `95`; actual lifecycle tests and review `109`                                                                                                               |
| Non-settling cancellation cannot leak a session or provider/process work            | Packet `106`; private registry, pending-next race, OpenAI `signal`, Strands `cancelSignal`, local CLI `SIGTERM`, and real child-process evidence accepted by `109` |
| No transport, persistence, trace, capability, or policy activation                  | Public-surface scans, runtime projection tests, package manifests, and review `109`                                                                                |
| Architecture boundaries remain valid                                                | Gateway-local opaque carrier boundary; root typecheck and fitness PASS                                                                                             |

## Validation matrix

| Check                                                | Result                                            |
| ---------------------------------------------------- | ------------------------------------------------- |
| Chat Gateway complete suite                          | **PASS — 262 files / 713 tests**                  |
| Chat Gateway package typecheck/build/lint            | **PASS**                                          |
| Agent Runtime focused cancellation/final-edge checks | **PASS — 62 selected tests**                      |
| Real pending local CLI process abort                 | **PASS — `AbortError`, `SIGTERM`, bounded close** |
| Agent Runtime package typecheck/build/lint           | **PASS**                                          |
| Root typecheck                                       | **PASS**                                          |
| Root fitness with sandbox-local Python cache         | **PASS**                                          |
| Git diff check                                       | **PASS**                                          |

The Agent Runtime full suite passed `100` files / `1001` tests. The remaining
`13` rows in one loopback/proxy file could not bind `127.0.0.1` in the current
sandbox and failed with `EPERM` or derivative timeouts. They are not counted as
A4 proof. The exact cancellation rows and a real child-process termination
probe passed independently, as recorded by review `109`.

## Next allowed move

The next Track A slice is Gateway posture mapping and rollback evidence only:
validate local/test campaign scope and expiry, map the already approved owner
postures without recomputation, preserve original/effective evidence in a
private record, keep the public Socket/CLI contract unchanged, and prove strict
default plus rollback. Only after that slice passes may the final G2 safety
fan-in evaluate A1/A2/A3/A4 and owner-boundary evidence together.

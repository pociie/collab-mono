# A4 Corrected Final Fan-In Report

## Verdict

**PASS — A4 final-edge compatibility, route-session ownership, terminal
lifetime, and cancellation lifecycle are closed.**

This report replaces the returned fan-in `110`. Consistency review `111`
accepted the cancellation implementation but returned `110` for a missing
real pre-execution-interruption terminal row, a regressed issued-session test,
and inaccurate validation wording. Fresh review `112` passed the actual
composition-issued session and interruption correction. The validation matrix
below also reports the selected-test and aggregate-suite results exactly.

This PASS does not pass G2 or activate `development_open`, a positive workspace
authority source, provider, tool, MCP, skill, hook, public transport field, or
Track B feature.

## Bound chain

| Material                               | Disposition                                                       | SHA-256                                                                                                                                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Packets `91` / `93` / `95`             | retained route view, complete carrier, atomic ownership contracts | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` / `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` / `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622` |
| Approval `97`                          | exact route-session implementation `yes`                          | `8405a0463161fb277aa79982031f4751fd3c3196ce55ff54f3c705e81df30510`                                                                                                                                           |
| Reviews `99` / `101`                   | public-surface and fake-admission corrections PASS                | `7e340339a2920e0802ea61901e2841b29a1cc72fc7da6c612a266c41b70a1d0c` / `a26b80661e54b6108b7f50733cc48a8a6d24f4101e46fd6270bd65f53a141fbb`                                                                      |
| Packet / review / approval `106`-`108` | cancellation lifecycle decision chain                             | `07e0f9ca6d09e21ac892c46f76d94d999722049e201b8b1822154372f76b5f00` / `da7cbb26e19b25c87d71e6a4f128d0f540e7ee049c26e788395d284dc3a645a8` / `d22051a81e619afbb246b30f95aeb98fa93515354098e4d73ed677c8eaac1a61` |
| Review `109`                           | cancellation/session lifecycle implementation PASS                | `30ab91a073534400c0097d33f64a134ca02378e50267333ca8232ee266d57d5a`                                                                                                                                           |
| Fan-in `110` / review `111`            | returned; not accepted as passing evidence                        | `d4a8fec5835daa7c0fdfcf8510df8de13ca166603df07aaa7e5428f9d8c03aca` / `563c9d561dea5ce783e5c36bd6b7d7ca226402cd4df9d7da71787f1f871520e9`                                                                      |
| Review `112`                           | terminal-lifetime evidence correction PASS                        | `ef9bc9a278bf3f2083d068036a2af3039a2ead9bc67099faae3426194b29680c`                                                                                                                                           |

## Return and correction disposition

- Review `98` returned private route/full compatibility types exposed through
  a public package subpath. Review `99` accepted the composition-private view
  correction; the allowed public carrier remains opaque.
- Audit `100` found test-runtime fakes returning before Agent Runtime
  admission. Review `101` accepted collaborator injection after the same
  private preflight used by real adapters.
- Reviews `102`-`104` rejected label-only terminal tests and identified two
  actual evidence needs: non-settling cancellation and pre-execution
  interruption through the submission owner.
- Audit/decision/review/approval `105`-`108` bounded the cancellation extension,
  and review `109` accepted its implementation and concrete provider/process
  abort propagation.
- Review `111` correctly rejected fan-in `110`: cancellation did not by itself
  dispose the separate interruption row, and current tests no longer bound the
  opaque identity to an actual Agent Runtime-issued session. Review `112`
  accepted a composition-edge correction using the real open/close authority,
  the actual prepared flow, and the default interruption resolver.

No RETURN report is counted as passing evidence.

## Requirement matrix

| Requirement                                                                 | Current accepted evidence                                                                                                        |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Per-submission private authority and isolated identity                      | Reviews `99`, `101`, and `109`; copy/foreign/disposed/concurrency tests                                                          |
| Route model remains usable before and after later full binding              | Packets `91`/`93`/`95`; retained-route and distinct-full-view tests accepted by `99`                                             |
| Fake and real edges fail before invocation on invalid carriers              | Review `101`; zero-invocation route/full admission matrix                                                                        |
| Exact session crosses model/status/workspace/runtime branches               | Composition-edge normal branch rows accepted by `112`                                                                            |
| Trace/error/normal/interruption/cancellation terminal ownership closes once | Packet `95`, review `109`, and actual interruption/finalizer row accepted by `112`                                               |
| Non-settling stream terminates without session or provider work leak        | Packet `106` and review `109`: pending-next race, private registry, OpenAI `signal`, Strands `cancelSignal`, local CLI `SIGTERM` |
| Disposed session cannot be reused                                           | Real Agent Runtime preparation rejection after every composition-edge terminal row in `112`                                      |
| Session and signal never project outward                                    | Recursive trace/run/reply material assertions in `112`, public-surface checks in `109`                                           |
| Module boundaries remain valid                                              | Gateway-local opaque carrier, root typecheck and fitness PASS                                                                    |

## Validation matrix

| Check                                                 | Result                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| Chat Gateway complete suite after terminal correction | **PASS — 263 files / 717 tests**                              |
| Chat Gateway typecheck/build/lint                     | **PASS**                                                      |
| Terminal correction focused review                    | **PASS — 2 files / 12 tests**                                 |
| Agent Runtime cancellation name-filtered checks       | **PASS — 6 selected tests; 56 skipped in the selected files** |
| Real pending local CLI child termination              | **PASS — `AbortError`, `SIGTERM`, bounded child close**       |
| Agent Runtime typecheck/build/lint                    | **PASS**                                                      |
| Root typecheck                                        | **PASS**                                                      |
| Root fitness with sandbox-local Python cache          | **PASS**                                                      |
| Git diff check                                        | **PASS**                                                      |

The Agent Runtime aggregate test command was **not green in this sandbox**. It
reported `100` passing files / `1001` passing tests and `13` failures in one
loopback/proxy file. Every failure was `listen EPERM 127.0.0.1` or a derivative
timeout because the sandbox forbids loopback listeners. These failed rows are
not used as A4 proof. The exact cancellation/admission rows and a real local
child-process termination probe passed independently.

## Disposition and next allowed move

A4 is accepted for the eventual G2 safety fan-in. G2 itself remains deferred.
The next Track A slice is limited to Gateway owner-posture mapping and rollback
evidence: validate local/test campaign scope and expiry, pass the approved
Conversation and Agent Runtime owner results without recomputation, retain
original/effective evidence privately, preserve strict omission/default and
the public Socket/CLI schema, and prove rollback. Only after that slice passes
may a final G2 fan-in evaluate A1/A2/A3/A4 and the owner boundaries together.

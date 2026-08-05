# Chat Gateway Developer-Ready Baseline

## Environment

- requested runtime: Node `22.x`, npm `10.x`
- executed runtime: Node `v22.23.1`, npm `10.9.8`
- dependency bootstrap:
  `env PATH=/Users/judangs/.nvm/versions/node/v22.23.1/bin:... npm ci`
- dependency result: passed; 687 packages installed
- audit observation: 30 existing dependency findings (17 moderate, 13 high);
  no audit fix was run because dependency upgrades are outside Track A

## Build And Package Checks

Fresh checkout ordering matters.

1. Direct package typecheck before referenced project build failed with missing
   `conversation`, `agent-runtime`, and `engine` build outputs.
2. `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`
   passed and built referenced projects.
3. The same package typecheck passed after build.
4. One test invocation observed transient missing installed package files and
   was stopped after worker processes could not progress.
5. Immediate package inspection showed the files present; a clean rerun passed:
   - test files: `256 passed`
   - tests: `648 passed`

Accepted bootstrap order for the current checkout:

```sh
npm ci
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

The initial failures are environment/build-order evidence. They do not justify
an unrelated Chat Gateway product patch.

## Server And Ingress Smoke

The server was started with:

```sh
CHAT_GATEWAY_TEST_RUNTIME=1 CHAT_PORT=33101 \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run start
```

Results:

- Nest application start: passed
- WebSocket `/chat` namespace registration: passed
- `GET http://127.0.0.1:33101/health`: passed with
  `{"ok":true,"service":"chat-gateway"}`
- CLI `--help`: passed
- deterministic CLI prompt with `test-runtime/test-runtime-model`: passed
- CLI evidence:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/02-cli-evidence.json`
- Socket.IO `/chat` connection: passed
- `send_chat_prompt` to final `chat_reply`: passed
- socket response preserved one generated request ref and deterministic reply

## Current Limitation

`COLLAB_GATE_ENFORCEMENT_MODE` and a development campaign envelope are not
implemented yet. Therefore this baseline proves the current strict/default
gateway path and deterministic developer entrypoints, but it does not yet prove
development-open activation or rollback. Those checks remain Phase 3
acceptance, not a reason to modify unrelated P1-P4 features.

## G0B Classification

- current developer entrypoints: accepted
- dependency/build order: accepted with explicit ordering
- deterministic build/typecheck/test/health/CLI/socket baseline: accepted
- environment/product-defect separation: accepted
- development-open start/rollback: pending Track A implementation

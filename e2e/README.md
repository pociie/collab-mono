# Collab E2E

This package owns user-level and cross-module quality tests.

The layout follows the same broad shape as the referenced `open-design/e2e` package:

- `specs/`: long-form core capability chains.
- `tests/`: focused cross-module hotspots.
- `lib/`: local test helpers.
- `resources/`: declarative scenario and query resources.
- `ui/`: flat Playwright UI tests only.
- `scripts/`: e2e-only helper scripts.

## Default Checks

These do not require live servers:

```bash
npm test --workspace @collab/e2e
npm run typecheck --workspace @collab/e2e
```

## Live RAG Checks

Assumes LightRAG is already running:

```bash
npm run rag:start
npm run test:rag --workspace @collab/e2e
```

The RAG probes live in `resources/rag-quality-queries.json`.

## Live Chat Runtime Checks

Assumes chat-gateway, supporting backend services, and the MCP build are available.
For local CI smoke, the managed chat-gateway runs on `127.0.0.1:3301` and the
runner sets `COLLAB_CHAT_API=http://127.0.0.1:3301`:

```bash
npm run test:chat-runtime --workspace @collab/e2e
```

The live chat scenarios live in `resources/chat-runtime-quality-scenarios.json` and intentionally reference
`resources/plan/` documents so the tests stay close to real planning and routing work.

By default the live chat runtime check writes reproducible local artifacts under
`.tmp/e2e/chat-runtime-quality`. CI smoke profiles set
`COLLAB_E2E_CHAT_RUNTIME_ARTIFACT_DIR` to
`.tmp/ci-local-smoke/artifacts/chat-runtime-quality` so pipeline runs do not
produce repo-tracked artifact files.

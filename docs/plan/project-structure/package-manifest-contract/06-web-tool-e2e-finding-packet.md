# Web Tool E2E Finding Packet

## role

web-tool-e2e-reviewer

## scope

Reviewed package manifest contracts for:

- `apps/web/*/package.json`
- `apps/tools/*/package.json`
- `e2e/package.json`
- `apps/components/supporting-domain/design-preview/package.json`
- `apps/components/supporting-domain/design-tooling/package.json`
- `apps/components/supporting-domain/display-system/package.json`
- `apps/components/supporting-domain/tool-runtime/package.json`
- `apps/components/supporting-domain/plugin-catalog/package.json`

Focus: web/tool/e2e/supporting package role contracts, private/public intent,
dependency ownership, and oversized tool script surfaces.

## execution_provenance

- execution_mode: codex_subagent
- executor: web-tool-e2e-reviewer
- task_or_agent_ref: `multi_agent_v1` agent
  `019f79e6-4b38-7423-a14e-1759433dabba`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: subagent returned packet content; coordinator materialized
  `docs/plan/project-structure/package-manifest-contract/06-web-tool-e2e-finding-packet.md`
- provenance_check: wait_agent completed

## evidence_inspected

- `docs/plan/project-structure/package-manifest-contract-loop-plan.md`
- `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- `artifacts/agents/project-structure/agents/web-tool-e2e-reviewer.yaml`
- Web manifests:
  - `apps/web/react/package.json`
  - `apps/web/metrix-observer/package.json`
  - `apps/web/shared/package.json`
- Tool manifests:
  - `apps/tools/agent-runtime-observer/package.json`
  - `apps/tools/design-editor/package.json`
- E2E manifest:
  - `e2e/package.json`
- Supporting manifests:
  - `apps/components/supporting-domain/design-preview/package.json`
  - `apps/components/supporting-domain/design-tooling/package.json`
  - `apps/components/supporting-domain/display-system/package.json`
  - `apps/components/supporting-domain/tool-runtime/package.json`
  - `apps/components/supporting-domain/plugin-catalog/package.json`
- Package-local TypeScript, Vite, Vitest, and nodemon configs for the same
  scope.
- Import/reference scan for `@collab/app-design-preview`,
  `@collab/app-display-system`, `@collab/app-tool-runtime`,
  `@collab/app-design-tooling`, `@collab/web-shared`, tool, web, and e2e package
  names.

## accepted_findings

- `@collab/app-web` and `@collab/app-metrix-observer` match private web app
  contracts: both are `private: true`, have no public `main`/`types`/`exports`,
  and own Vite dev/build/preview/typecheck scripts.
- `@collab/tool-agent-runtime-observer` and `@collab/tool-design-editor` match
  private executable tool contracts: both are `private: true`, have no public
  `main`/`types`/`exports`, and own local Vite, test, smoke, audit, and artifact
  scripts.
- `@collab/e2e` matches private validation package intent: `private: true`, no
  public entry/export surface, Vitest command variants for priority/live suites,
  and local Node/Vitest TypeScript config.
- `@collab/web-shared` is source-only and consumable by web code. Its
  `exports: { "./*": "./*" }` and lack of `private: true` are consistent with an
  internal shared web source package rather than a runtime app.
- `@collab/app-design-preview`, `@collab/app-display-system`, and
  `@collab/app-tool-runtime` are intentionally consumed by web/tool packages
  through documented public subpaths and compiled `dist` exports. Their missing
  `private: true` should not be treated as a failure without a repository-wide
  publish policy decision.
- `@collab/app-design-tooling` is a compatibility/source facade over
  `@collab/app-tool-runtime`; its scripts delegate build/typecheck/test/generation
  to `tool-runtime`, which is consistent with the README-described compatibility
  role.
- `@collab/app-plugin-catalog` is a private supporting runtime service, not a
  public library. Its `private: true`, `main: ./dist/main.js`, `start`, `serve`,
  and Nest/gRPC dependencies align with executable service intent.

## rejected_findings

- Do not move React, Vite, socket, dnd-kit, query, or Zustand dependencies from
  private web/tool manifests to root; inspected imports/configs show
  package-local runtime or bundler ownership.
- Do not make web/tool/e2e packages public merely because they are workspaces;
  their missing export surfaces are intentional private executable/validation
  contracts.
- Do not classify the supporting `@collab/app-*` library packages as private app
  failures solely from name prefix. Actual imports and READMEs show public
  internal contracts for display, preview, and tool runtime subpaths.
- Do not collapse `e2e` live test dependencies into app manifests.
  `@modelcontextprotocol/sdk` and `@collab/feature-conversation` are used by
  validation scenarios and belong in the validation package unless runtime
  imports prove otherwise.

## unresolved_decisions

- Whether internal-but-consumed supporting libraries with `@collab/app-*` names
  should explicitly declare `private: true` plus stay workspace-only, or remain
  publishable/internal packages with their current export surfaces.
- Whether `@collab/app-design-tooling` should continue exporting source `.ts`
  files while sibling supporting packages export compiled `dist` files, or align
  to the compiled package pattern.
- Whether `@collab/app-plugin-catalog` should remain runtime-only with no
  `types`/`exports`, or expose a small composition/inbound surface like other
  runtime/supporting packages.
- Whether the two tool manifests should keep dozens of detailed
  smoke/export/apply/audit aliases directly in `package.json`, or move low-level
  script catalogs behind a smaller package-local runner while preserving stable
  root/operator entrypoints.
- Whether the agent-runtime-observer scripts prefixed `design-editor:*` belong
  permanently in the observer package or should be owned by
  `@collab/tool-design-editor` with observer-level orchestration wrappers only.

## validation_refs

Read-only commands used by the reviewer:

```sh
rg --files docs/plan/project-structure artifacts/agents/project-structure apps e2e
sed -n '1,240p' docs/plan/project-structure/package-manifest-contract-loop-plan.md
sed -n '1,260p' docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md
sed -n '1,220p' artifacts/agents/project-structure/agents/web-tool-e2e-reviewer.yaml
jq '{name,private,version,type,main,module,types,exports,scripts,dependencies,devDependencies,peerDependencies,optionalDependencies}' <manifest>
rg '@collab/(app-design-preview|app-design-tooling|app-display-system|app-tool-runtime|app-plugin-catalog|tool-agent-runtime-observer|tool-design-editor|app-web|app-metrix-observer|web-shared|e2e)' apps e2e
find apps/web apps/tools e2e apps/components/supporting-domain -maxdepth 2 \( -name 'tsconfig*.json' -o -name 'vite*.ts' -o -name 'vitest*.ts' -o -name 'nodemon.json' \) -print
```

Suggested follow-up validation after any manifest edits:

```sh
npm run fitness:package-manifest
npm run fitness:script-surface
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run typecheck --workspace @collab/app-web
npm run build --workspace @collab/app-web
npm run typecheck --workspace @collab/tool-agent-runtime-observer
npm run build --workspace @collab/tool-agent-runtime-observer
npm run typecheck --workspace @collab/tool-design-editor
npm run build --workspace @collab/tool-design-editor
npm run test --workspace @collab/e2e
```

## residual_risk

- The worktree has extensive unrelated changes; this packet is based on current
  file contents and avoids changing or normalizing them.
- Supporting library public/private intent is inferred from exports, imports,
  and README references; final policy still needs owner confirmation.
- Tool script surfaces are large enough to hide stale aliases. A dedicated
  script-surface pass should decide which commands are stable user/operator
  contracts and which should move behind package-local runners.

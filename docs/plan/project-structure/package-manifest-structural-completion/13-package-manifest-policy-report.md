# Package Manifest Policy Report

## role

Report-only package manifest policy governance.

## scope

Classify dependency ownership, role-specific manifest contract, and loop evidence completeness candidates before strict promotion.

## execution_provenance

- execution_mode: `local_coordinator_after_subagent_fan_in`
- executor: Loop Coordinator
- task_or_agent_ref: package manifest policy report generation
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written:
  - `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.json`
  - `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.md`
- provenance_check: report-only policy candidates are generated from current workspace manifests and active source imports

## summary

- dependency_findings: 37
- dependency_policy_required: 26
- dependency_missing: 0
- role_policy_gaps: 0
- evidence_gaps: 0

## policy_decisions

- dependency.vitest.local-ownership: policy_required. Keep package-local vitest ownership report-only until the repository decides whether root-hoisted test tooling is an accepted shared contract.
- dependency.rsc.runtime-vs-build: policy_required. Keep React/RSC plugin runtime-source imports report-only until RSC packages are classified as runtime dependencies or build/dev implementation dependencies.
- dependency.optional-peer-transport: accepted_exception_candidate. Optional transport clients may remain optional peers when the package exposes a reusable adapter and consumers own concrete installation.
- dependency.config-cicd-script-transport: policy_required. Transport imports under config/cicd scripts need a script-execution owner decision; they should not automatically add dependencies to the private @collab/config facade.
- dependency.virtual-plugin-alias: policy_required. Virtual plugin aliases need an explicit plugin-bundle policy before they are treated as missing workspace dependencies.
- manifest.role-contracts: report_only_before_strict. Role-specific package manifest rules should stay report-only until every workspace role row has an owner and exception rationale.
- evidence.loop-completeness: report_only_before_strict. Evidence completeness can be checked mechanically, but should become strict only after each loop plan declares required packet ids.

## dependency_ownership_findings

- @collab/config:@grpc/grpc-js: policy_required; manifestField=none; policy=transport clients need package-local, optional-peer, or explicit script-owner policy classification
- @collab/engine:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/feature-agent-runtime:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/feature-conversation:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/feature-team-collaboration:vitest: declared; manifestField=devDependencies; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/feature-workspace-model:vitest: declared; manifestField=devDependencies; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/service-reporting:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/service-reporting:@vitejs/plugin-rsc: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/service-reporting:@grpc/grpc-js: declared; manifestField=dependencies; policy=transport clients need package-local, optional-peer, or explicit script-owner policy classification
- @collab/service-reporting:@grpc/proto-loader: declared; manifestField=dependencies; policy=transport clients need package-local, optional-peer, or explicit script-owner policy classification
- @collab/service-provenance:@grpc/grpc-js: declared; manifestField=dependencies; policy=transport clients need package-local, optional-peer, or explicit script-owner policy classification
- @collab/service-plugin-catalog:@grpc/grpc-js: accepted_exception_candidate; manifestField=peerDependencies; policy=transport clients need package-local, optional-peer, or explicit script-owner policy classification
- @collab/service-plugin-catalog:@grpc/proto-loader: accepted_exception_candidate; manifestField=peerDependencies; policy=transport clients need package-local, optional-peer, or explicit script-owner policy classification
- @collab/e2e:vitest: declared; manifestField=devDependencies; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/app-infra:@vitejs/plugin-rsc: policy_required; manifestField=none; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-chat-gateway:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/app-chat-gateway:react: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-chat-gateway:@vitejs/plugin-rsc: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-admin:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/app-admin:react: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-admin:@vitejs/plugin-rsc: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-board:react: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-board:@vitejs/plugin-rsc: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-board:@collab/plugin-document-viewer: policy_required; manifestField=none; policy=plugin bundle aliases require explicit virtual-plugin policy before missing workspace dependency enforcement
- @collab/app-design-preview:vitest: declared; manifestField=devDependencies; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/app-design-preview:react: policy_required; manifestField=peerDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-display-system:vitest: declared; manifestField=devDependencies; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/app-display-system:react: policy_required; manifestField=peerDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-tool-runtime:vitest: declared; manifestField=devDependencies; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/app-web:react: policy_required; manifestField=dependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-web:@vitejs/plugin-rsc: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/app-metrix-observer:react: policy_required; manifestField=dependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/tool-agent-runtime-observer:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/tool-agent-runtime-observer:react: policy_required; manifestField=dependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/tool-agent-runtime-observer:@vitejs/plugin-rsc: policy_required; manifestField=devDependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement
- @collab/tool-design-editor:vitest: policy_required; manifestField=none; policy=test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided
- @collab/tool-design-editor:react: policy_required; manifestField=dependencies; policy=RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement

## role_policy_findings

- @collab/config:private_config_package: pass; checks=private:pass, no_scripts:pass, exports_config_facades:pass
- @collab/engine:workspace_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/artifact-collab-agent-mcp:workspace_package: pass; checks=private_exception:pass
- @collab/feature-agent-runtime:feature_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/feature-conversation:feature_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/feature-team-collaboration:feature_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/feature-workspace-model:feature_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/service-reporting:service_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/service-provenance:service_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/service-plugin-catalog:service_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/e2e:e2e_package: pass; checks=private:pass, has_scripts:pass
- @collab/app-infra:infra_app: pass; checks=private:pass, has_scripts:pass
- @collab/woodpecker-gateway:workspace_package: pass; checks=private_exception:pass
- @collab/app-chat-gateway:runtime_or_supporting_app: pass; checks=private_exception:pass
- @collab/app-admin:runtime_composition_app: pass; checks=private:pass, main:pass, types:pass, composition_export:pass, start_scripts:pass
- @collab/app-board:runtime_composition_app: pass; checks=private:pass, main:pass, types:pass, composition_export:pass, start_scripts:pass
- @collab/app-plugin-catalog:runtime_or_supporting_app: pass; checks=private_exception:pass
- @collab/app-design-preview:runtime_or_supporting_app: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/app-design-tooling:runtime_or_supporting_app: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/app-display-system:runtime_or_supporting_app: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/app-tool-runtime:runtime_or_supporting_app: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/web-shared:workspace_package: pass; checks=exports:pass, types_when_main_exists:pass
- @collab/app-web:runtime_or_supporting_app: pass; checks=private_exception:pass
- @collab/app-metrix-observer:runtime_or_supporting_app: pass; checks=private_exception:pass
- @collab/tool-agent-runtime-observer:tool_app: pass; checks=private:pass, grouped_scripts:pass, build_typecheck:pass
- @collab/tool-design-editor:tool_app: pass; checks=private:pass, grouped_scripts:pass, build_typecheck:pass

## evidence_completeness_findings

- 00-run-context.md: pass; execution provenance is recorded
- 01-shared-package-manifest-inventory.md: pass; execution provenance is recorded
- 02-root-script-surface-finding-packet.md: pass; execution provenance is recorded
- 03-cicd-deploy-surface-finding-packet.md: pass; execution provenance is recorded
- 04-runtime-app-contract-finding-packet.md: pass; execution provenance is recorded
- 05-feature-service-supporting-contract-finding-packet.md: pass; execution provenance is recorded
- 06-tool-web-e2e-contract-finding-packet.md: pass; execution provenance is recorded
- 07-dependency-ownership-finding-packet.md: pass; execution provenance is recorded
- 08-governance-fitness-finding-packet.md: pass; execution provenance is recorded
- 09-documentation-reference-finding-packet.md: pass; execution provenance is recorded
- 10-fan-in-decision-report.md: pass; execution provenance is recorded
- 11-implementation-log.md: pass; execution provenance is recorded
- 12-validation-report.md: pass; execution provenance is recorded

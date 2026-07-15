import type { ToolManifestBundle } from '../domain/tool-manifest/index.js';

export const GENERATED_TOOL_MANIFEST_BUNDLE: ToolManifestBundle = 
{
  "schemaVersion": "collab-tools/v1",
  "tools": [
    {
      "id": "design-editor",
      "label": "디자인 편집기",
      "description": "실제 앱 미리보기에서 요소를 선택하고 AI 디자인 대안과 소스 후보를 검토합니다.",
      "version": "1.0.0",
      "author": "Collab Design",
      "service": "tools/design-editor",
      "kind": "design",
      "accentToken": "var(--agent-design)",
      "keywords": [
        "design",
        "editor",
        "preview",
        "AI",
        "디자인",
        "편집"
      ],
      "launchBaseUrlEnvKey": "VITE_DESIGN_EDITOR_URL",
      "launchBaseUrlFallback": "http://127.0.0.1:5180",
      "settings": {
        "schemaVersion": "collab-tool-settings-form/v1",
        "sections": [
          {
            "id": "launch",
            "label": "실행 설정",
            "fields": [
              {
                "id": "toolBaseUrl",
                "label": "도구 실행 URL",
                "kind": "url",
                "required": true,
                "placeholder": "http://127.0.0.1:5180",
                "mapsTo": "launch.toolBaseUrl"
              },
              {
                "id": "workspaceRoot",
                "label": "Workspace root",
                "kind": "path",
                "required": false,
                "placeholder": "/Users/.../collab-mono",
                "mapsTo": "launch.workspaceRoot"
              },
              {
                "id": "runId",
                "label": "Run ID",
                "kind": "text",
                "required": false,
                "placeholder": "선택 사항",
                "mapsTo": "launch.runId"
              },
              {
                "id": "diagnostics",
                "label": "진단 패널 함께 열기",
                "kind": "boolean",
                "required": false,
                "defaultValue": false,
                "mapsTo": "launch.diagnostics"
              }
            ]
          },
          {
            "id": "preview",
            "label": "미리보기 기본값",
            "fields": [
              {
                "id": "interactionMode",
                "label": "상호작용 모드",
                "kind": "select",
                "required": false,
                "defaultValue": "select",
                "mapsTo": "designEditor.interactionMode",
                "options": [
                  {
                    "label": "요소 선택",
                    "value": "select"
                  },
                  {
                    "label": "제품 사용",
                    "value": "use-product"
                  },
                  {
                    "label": "요소 편집",
                    "value": "edit-elements"
                  }
                ]
              },
              {
                "id": "viewportId",
                "label": "뷰포트",
                "kind": "select",
                "required": false,
                "defaultValue": "desktop",
                "mapsTo": "designEditor.viewportId",
                "options": [
                  {
                    "label": "데스크톱",
                    "value": "desktop"
                  },
                  {
                    "label": "랩톱",
                    "value": "laptop"
                  },
                  {
                    "label": "태블릿",
                    "value": "tablet"
                  },
                  {
                    "label": "모바일",
                    "value": "mobile"
                  }
                ]
              }
            ]
          }
        ]
      },
      "requiredInterfaces": [
        "design-preview-host",
        "selectable-elements",
        "preview-operation-apply"
      ],
      "optionalInterfaces": [
        "editable-design-model",
        "source-apply-approval"
      ]
    },
    {
      "id": "agent-runtime-observer",
      "label": "Agent Runtime Observer",
      "description": "런타임 모듈 우선순위와 리팩터링 신호를 확인합니다.",
      "version": "1.0.0",
      "author": "Collab Runtime",
      "service": "tools/agent-runtime-observer",
      "kind": "runtime",
      "accentToken": "var(--agent-code)",
      "keywords": [
        "runtime",
        "observer",
        "agent",
        "analysis",
        "런타임",
        "관찰"
      ],
      "launchBaseUrlEnvKey": "VITE_AGENT_RUNTIME_OBSERVER_URL",
      "launchBaseUrlFallback": "http://127.0.0.1:5176",
      "serviceDependencies": [
        {
          "id": "chat-gateway-rsc",
          "label": "Chat Gateway RSC",
          "service": "apps/components/chat-gateway",
          "required": false,
          "capabilities": [
            "rsc"
          ],
          "urlEnvKey": "VITE_CHAT_GATEWAY_RSC_URL",
          "urlFallback": "http://127.0.0.1:13001",
          "rscPath": "/chat.rsc",
          "devProcess": "chat-rsc"
        }
      ],
      "settings": {
        "schemaVersion": "collab-tool-settings-form/v1",
        "sections": [
          {
            "id": "launch",
            "label": "실행 설정",
            "fields": [
              {
                "id": "toolBaseUrl",
                "label": "도구 실행 URL",
                "kind": "url",
                "required": true,
                "placeholder": "http://127.0.0.1:5176",
                "mapsTo": "launch.toolBaseUrl"
              },
              {
                "id": "workspaceRoot",
                "label": "Workspace root",
                "kind": "path",
                "required": false,
                "placeholder": "/Users/.../collab-mono",
                "mapsTo": "launch.workspaceRoot"
              }
            ]
          }
        ]
      },
      "requiredInterfaces": [],
      "optionalInterfaces": [
        "design-preview-host",
        "selectable-elements",
        "editable-design-model",
        "source-apply-approval"
      ]
    }
  ],
  "surfaces": [
    {
      "id": "agent-runtime-observer",
      "appId": "agent-runtime-observer",
      "label": "Agent Runtime Observer",
      "description": "런타임 모듈 우선순위와 리팩터링 신호를 확인하는 관찰 도구입니다.",
      "service": "tools/agent-runtime-observer",
      "urlEnvKey": "VITE_AGENT_RUNTIME_OBSERVER_URL",
      "urlFallback": "http://127.0.0.1:5176",
      "providedServices": [
        {
          "id": "chat-gateway-rsc",
          "label": "Chat Gateway RSC",
          "service": "apps/components/chat-gateway",
          "required": false,
          "capabilities": [
            "rsc"
          ],
          "urlEnvKey": "VITE_CHAT_GATEWAY_RSC_URL",
          "urlFallback": "http://127.0.0.1:13001",
          "rscPath": "/chat.rsc",
          "devProcess": "chat-rsc"
        }
      ],
      "settings": {
        "schemaVersion": "collab-tool-settings-form/v1",
        "sections": [
          {
            "id": "target",
            "label": "작업 대상",
            "fields": [
              {
                "id": "previewUrl",
                "label": "작업 대상 URL",
                "kind": "url",
                "required": true,
                "placeholder": "http://127.0.0.1:5176",
                "mapsTo": "launch.previewUrl"
              }
            ]
          }
        ]
      },
      "previewProtocol": "collab-design-preview/v1",
      "providedInterfaces": [
        "design-preview-host",
        "selectable-elements",
        "preview-operation-apply",
        "editable-design-model",
        "source-apply-approval"
      ]
    }
  ],
  "bindings": {
    "bindings": []
  }
};

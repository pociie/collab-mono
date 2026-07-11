# Design Preview Host SDK

`@collab/app-design-preview`는 개발 중인 앱을 `design-editor` 같은 디자인 도구의 Live preview surface로 연결하는 SDK다.

이 패키지는 다음을 제공한다.

- `collab-design-preview/v1` postMessage protocol
- tool-side preview request client
- app-side preview host
- DOM target discovery
- runtime-only preview operation apply/reset
- React host wrapper

## React 앱에 설치

```tsx
import { DesignPreviewHost } from '@collab/app-design-preview/react';

export function App() {
  return (
    <>
      <DesignPreviewHost
        appId="my-product-app"
        allowedOrigins={['http://127.0.0.1:5180']}
      />
      <ProductApp />
    </>
  );
}
```

앱에 명시적인 editable target 목록이 있다면 `targets`와 `resolveSelector`를 넘긴다.

```tsx
import { DesignPreviewHost } from '@collab/app-design-preview/react';

const targets = [
  {
    nodeId: 'dashboard-panel',
    label: 'Dashboard panel',
    selector: "[data-component='dashboard-panel']",
  },
];

export function PreviewBridge() {
  return (
    <DesignPreviewHost
      appId="dashboard"
      allowedOrigins={['http://127.0.0.1:5180']}
      targets={targets}
      resolveSelector={(nodeId, selector, propertyId) => {
        if (selector) return selector;
        if (nodeId === 'dashboard-panel' && propertyId === 'gap') return "[data-slot='panel-grid']";
        return targets.find(target => target.nodeId === nodeId)?.selector;
      }}
    />
  );
}
```

## Vanilla 앱에 설치

```ts
import { installDesignPreviewHost } from '@collab/app-design-preview/composition';

const host = installDesignPreviewHost({
  appId: 'my-product-app',
  allowedOrigins: ['http://127.0.0.1:5180'],
});

// dev server cleanup 또는 앱 unmount 시점
host.dispose();
```

## DOM 규칙

기본 탐색 규칙은 다음 속성을 사용한다.

| Attribute | 의미 |
|---|---|
| `data-component` | 선택 가능한 컴포넌트 root |
| `data-slot` | 컴포넌트 내부 구성 요소 |
| `data-preview-node-id` | `data-component`와 다른 node id를 쓸 때의 override |

예:

```tsx
<section data-component="dashboard-panel">
  <h2 data-slot="panel-title">대시보드</h2>
  <div data-slot="panel-grid">
    <button data-slot="primary-action">실행</button>
  </div>
</section>
```

`targets`가 전달되지 않으면 모든 `data-component`가 editable root로 동작한다. `targets`가 전달되면 해당 목록에 포함된 selector만 editable root로 취급하고, 그 밖의 요소는 preview-only target으로 선택될 수 있다.

## 지원하는 요청

Preview host는 다음 request를 처리한다.

| Request | 처리 |
|---|---|
| `handshake` | protocol, app id, supported request, editable node, document size 응답 |
| `measure` | selector 또는 node id 기준 DOM rect 측정 |
| `apply` | runtime-only preview operation 적용 후 측정 |
| `reset` | 적용된 runtime-only preview operation 되돌리기 |
| `set-interaction-mode` | `select` 또는 `use-product` 모드 전환 |

host는 `ready`, `document-size`, `hover`, `selection` event를 parent window로 전송한다.

## Preset 도구 manifest 등록

도구 탭에서 앱 surface로 노출하려면 `.collab.artifact/tools/surfaces/*.json`에 surface manifest를 등록한다.

```json
{
  "id": "my-product-app",
  "appId": "my-product-app",
  "label": "My Product App",
  "description": "디자인 도구와 연결할 개발 앱입니다.",
  "service": "apps/web/my-product-app",
  "urlEnvKey": "VITE_MY_PRODUCT_APP_URL",
  "previewProtocol": "collab-design-preview/v1",
  "providedInterfaces": [
    "design-preview-host",
    "selectable-elements",
    "preview-operation-apply"
  ]
}
```

manifest를 수정한 뒤 registry를 갱신한다.

```sh
npm --prefix apps/components/tool-runtime run generate:registry
```

## 검증

```sh
npm --prefix apps/components/design-preview run typecheck
npm --prefix apps/components/design-preview run test
npm --prefix apps/components/design-preview run build

npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run test
npm --prefix tools/design-editor run smoke:preview-host -- http://127.0.0.1:5180/
```

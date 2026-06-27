# Plugin Catalog

`services/plugin-catalog`는 plugin slot 활성화 정보를 서버 권위 catalog 관점으로 읽어오는 도메인 서비스다.

## Responsibility

- 서버 권위 plugin catalog를 관리한다.
- 사용자별 plugin activation map을 읽는 outbound port를 정의한다.
- 서비스별 slot plugin map 조회 use-case를 제공한다.
- gRPC, HTTP, personal settings 연동은 adapter와 `engine.ts` composition root에서만 다룬다.

## Public API

| entry | role |
|---|---|
| `@collab/service-plugin-catalog` | domain + application contracts |
| `@collab/service-plugin-catalog/engine` | standalone service composition root |
| `@collab/service-plugin-catalog/grpc` | gRPC inbound adapter |
| `@collab/service-plugin-catalog/client` | gRPC client |
| `@collab/service-plugin-catalog/grpc-client` | gRPC client compatibility subpath |

`index.ts`는 domain + application 계약만 공개한다. gRPC, service composition, client adapter는 explicit entry에서만 공개한다.

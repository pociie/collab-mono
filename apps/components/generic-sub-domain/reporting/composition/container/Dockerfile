# syntax=docker/dockerfile:1.18@sha256:dabfc0969b935b2080555ace70ee69a5261af8a8f1b4df97b9e7fbcf6722eddf

ARG NODE_IMAGE=node:22.22.0-bookworm-slim@sha256:dd9d21971ec4395903fa6143c2b9267d048ae01ca6d3ea96f16cb30df6187d94

FROM ${NODE_IMAGE} AS pruner
WORKDIR /workspace

COPY . .
RUN npm ci --ignore-scripts \
  && npx turbo prune @collab/service-reporting --docker --out-dir=/pruned

FROM ${NODE_IMAGE} AS builder
WORKDIR /workspace

COPY --from=pruner /pruned/json/ ./
RUN npm ci --ignore-scripts

COPY --from=pruner /pruned/full/ ./
COPY tsconfig.base.json ./tsconfig.base.json
RUN npm run build --workspace @collab/engine \
  && npm run build --workspace @collab/service-reporting \
  && npm prune --omit=dev --omit=optional --ignore-scripts

FROM ${NODE_IMAGE} AS runtime

ARG GIT_SHA
LABEL org.opencontainers.image.source="https://github.com/pociie/collab-mono" \
  org.opencontainers.image.revision="${GIT_SHA}" \
  org.opencontainers.image.title="Collab Reporting"

ENV NODE_ENV=production \
  COLLAB_ROOT=/app \
  TMPDIR=/tmp

WORKDIR /app

COPY --from=builder /workspace/package.json /workspace/package-lock.json ./
COPY --from=builder /workspace/node_modules ./node_modules
COPY --from=builder /workspace/shared/package.json ./shared/package.json
COPY --from=builder /workspace/shared/dist ./shared/dist
COPY --from=builder /workspace/apps/components/generic-sub-domain/reporting/package.json ./apps/components/generic-sub-domain/reporting/package.json
COPY --from=builder /workspace/apps/components/generic-sub-domain/reporting/dist ./apps/components/generic-sub-domain/reporting/dist
COPY --from=builder /workspace/apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report.proto ./apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report.proto

USER node

EXPOSE 3004 5001

CMD ["node", "apps/components/generic-sub-domain/reporting/dist/main.js"]

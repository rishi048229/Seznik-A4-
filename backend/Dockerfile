# Seznik A4 API + worker. Build context = the backend/ folder:  docker build -t seznik-a4-api backend
# (only the bundled server is shipped; the AWS CDK code in this folder is legacy and stays out of the image)

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY server ./server
COPY scripts/build-server.mjs ./scripts/build-server.mjs
RUN node scripts/build-server.mjs

FROM node:22-slim
ENV NODE_ENV=production MIGRATIONS_DIR=/app/db PORT=8080
WORKDIR /app
# @node-rs/argon2 ships prebuilt native binaries (no compiler needed); everything else is inside the bundle.
RUN printf '{"name":"seznik-a4-runtime","private":true}' > package.json \
 && npm install --omit=dev --no-audit --no-fund @node-rs/argon2@2.2.2
COPY --from=build /app/dist/server ./dist/server
COPY db ./db
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server/main.js"]

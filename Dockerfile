FROM oven/bun:1.5.0-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
RUN bun run build
RUN rm -rf node_modules && bun install --frozen-lockfile --ignore-scripts --production

FROM oven/bun:1.5.0-alpine
WORKDIR /app
ENV NODE_ENV=production DATABASE=/data/pulltab.db
RUN mkdir /data && chown bun:bun /data
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/build build
USER bun
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD bun -e "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["bun", "build/index.js"]

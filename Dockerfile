# ----- build stage: has TypeScript and dev dependencies -----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# ----- runtime stage: only what the app needs to run -----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3009
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package*.json ./
USER node
EXPOSE 3009
CMD ["node", "dist/index.js"]

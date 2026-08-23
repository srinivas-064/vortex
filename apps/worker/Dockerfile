FROM node:20-slim AS builder
WORKDIR /app
COPY package.json tsconfig.build.json ./
RUN npm install
COPY src/ src/
RUN npx tsc -p tsconfig.build.json

FROM node:20-slim
WORKDIR /app
COPY --from=builder /app/dist/ dist/
COPY --from=builder /app/node_modules/ node_modules/
COPY package.json ./
EXPOSE 8080
ENV PORT=8080
CMD ["node", "dist/index.js"]

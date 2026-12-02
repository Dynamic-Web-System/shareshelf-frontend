FROM node:26-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json .

RUN npm ci

COPY . .

RUN npm run build

FROM nginxinc/nginx-unprivileged:1.31-alpine3.24-slim

COPY --from=builder /app/dist /app

COPY nginx.conf /etc/nginx/conf.d/default.conf

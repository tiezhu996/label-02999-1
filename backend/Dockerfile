FROM node:18-alpine AS builder

ARG APP_VERSION=latest
ENV APP_VERSION=$APP_VERSION

WORKDIR /app

COPY package*.json ./

RUN npm config set registry https://registry.npmmirror.com && npm install --omit=dev

COPY . .

FROM node:18-alpine

ARG APP_VERSION=latest
ENV APP_VERSION=$APP_VERSION

WORKDIR /app

COPY --from=builder /app .

EXPOSE 3000

CMD ["npm", "start"]

FROM node:18-alpine AS builder

ARG APP_VERSION=1.0.0

WORKDIR /app

COPY package*.json ./

RUN npm config set registry https://registry.npmmirror.com && npm install --omit=dev

COPY . .

ENV APP_VERSION=${APP_VERSION}

FROM node:18-alpine

ARG APP_VERSION=1.0.0

WORKDIR /app

COPY --from=builder /app .

ENV APP_VERSION=${APP_VERSION}

EXPOSE 3000

CMD ["npm", "start"]

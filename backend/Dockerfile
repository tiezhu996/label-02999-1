FROM node:18-alpine AS builder

ARG VERSION=latest

WORKDIR /app

COPY package*.json ./

RUN npm config set registry https://registry.npmmirror.com && npm install --omit=dev

COPY . .

FROM node:18-alpine

ARG VERSION=latest
ENV APP_VERSION=${VERSION}

WORKDIR /app

COPY --from=builder /app .

EXPOSE 3000

CMD ["npm", "start"]

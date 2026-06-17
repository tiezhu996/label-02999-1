FROM node:18-alpine AS builder

ARG APP_VERSION=1.0.0

WORKDIR /app

COPY package*.json ./

RUN npm config set registry https://registry.npmmirror.com && npm install

COPY . .

ENV REACT_APP_VERSION=${APP_VERSION}

RUN npm run build

FROM nginx:alpine

ARG APP_VERSION=1.0.0

COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

ENV APP_VERSION=${APP_VERSION}

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

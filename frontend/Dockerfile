FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-entrypoint.d/05-trusted-proxies.sh /docker-entrypoint.d/05-trusted-proxies.sh
RUN chmod +x /docker-entrypoint.d/05-trusted-proxies.sh
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80

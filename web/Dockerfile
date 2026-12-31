ARG NODE_IMAGE=node:22-alpine
ARG NGINX_IMAGE=nginx:alpine
FROM ${NODE_IMAGE} AS build
WORKDIR /src
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
COPY . .
RUN npm test && npm run build

FROM ${NGINX_IMAGE}
COPY --from=build /src/dist/ /usr/share/nginx/html/
COPY default.conf /etc/nginx/conf.d/default.conf

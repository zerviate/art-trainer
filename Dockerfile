# The build output is the same for every CPU, so build it once on the native one.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

FROM node:24-alpine
# Stays empty unless a folder is mounted here; the app then offers folder selection.
WORKDIR /library
WORKDIR /app
COPY package.json server.js ./
COPY src/lib/library.js ./src/lib/library.js
COPY --from=build /app/build ./build
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 LIBRARY_DIR=/library
EXPOSE 8080
USER node
CMD ["node", "server.js"]

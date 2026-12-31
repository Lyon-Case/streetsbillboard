FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data

WORKDIR /app

# No npm dependencies: the server uses Node's built-in http + node:sqlite.
COPY package.json ./
COPY server ./server
COPY assets ./assets
COPY categories ./categories
COPY icons ./icons
COPY StreetsAdmin ./StreetsAdmin
COPY *.html ./
COPY favicon.ico manifest.webmanifest robots.txt sw.js ./

RUN mkdir -p /data && chown -R node:node /data /app
# Persistence comes from the platform volume mounted at DATA_DIR (/data), not a
# Dockerfile VOLUME: Railway rejects the VOLUME instruction during validation.
EXPOSE 3000

# Starts as root briefly so it can take ownership of a freshly mounted volume
# at DATA_DIR, then drops to the unprivileged "node" user (see server/entrypoint.js).
CMD ["node", "--disable-warning=ExperimentalWarning", "server/entrypoint.js"]

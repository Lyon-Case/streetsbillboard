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
USER node
VOLUME ["/data"]
EXPOSE 3000

CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]

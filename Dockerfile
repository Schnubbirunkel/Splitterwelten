# Splitterwelten – kleines Image (~60 MB), läuft auf x86-64 und ARM64, keine Abhängigkeiten außer Node
FROM node:22-alpine

LABEL org.opencontainers.image.title="Splitterwelten" \
      org.opencontainers.image.description="Solo-Horrorrollenspiel mit KI-Spielleitung und d100-Regel-Engine" \
      org.opencontainers.image.source="https://github.com/Schnubbirunkel/Splitterwelten" \
      org.opencontainers.image.licenses="MIT"

RUN apk add --no-cache openssl tzdata
WORKDIR /app
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data
COPY package.json ./
COPY server ./server
COPY public ./public
# Läuft als root, damit der Container auch in Ordner schreiben kann, die ZimaOS/Docker als root anlegt
RUN mkdir -p /data
VOLUME ["/data"]
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/api/config >/dev/null || exit 1
CMD ["node", "server/server.js"]

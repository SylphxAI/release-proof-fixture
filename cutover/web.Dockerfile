FROM node:22-alpine
WORKDIR /app
COPY cutover/pair.cjs cutover/revision.cjs ./
USER node
CMD ["node", "pair.cjs", "web"]

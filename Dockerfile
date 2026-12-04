# No runtime dependencies: Node 22 runs the TypeScript sources directly.
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
USER node
CMD ["node", "src/cli.ts", "run"]

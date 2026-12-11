FROM node:22-alpine
RUN npm install -g @usegrade/mcp-server@latest
ENV NODE_ENV=production
ENTRYPOINT ["grade-mcp"]

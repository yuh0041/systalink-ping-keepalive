FROM node:20-alpine
WORKDIR /app
COPY package.json index.js ws.js ./
CMD ["node", "index.js"]





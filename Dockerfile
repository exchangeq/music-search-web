# 零第三方依赖：无需 npm install，直接拷贝源码运行
FROM node:22-alpine
WORKDIR /app

COPY package.json ./
COPY server.js ./
COPY src ./src
COPY public ./public

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]

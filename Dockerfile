FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY action/package.json action/
COPY server/package.json server/prisma.config.js server/
COPY server/prisma server/prisma
COPY dashboard/package.json dashboard/
RUN npm ci -w server -w dashboard
COPY server/src server/src
COPY dashboard dashboard
RUN npm run build -w dashboard
EXPOSE 4300
CMD ["sh", "-c", "cd server && npx prisma migrate deploy && exec node src/index.js"]

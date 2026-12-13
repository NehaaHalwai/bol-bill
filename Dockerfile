FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server/package.json server/
RUN cd server && npm install --omit=dev
COPY . .
ENV PORT=3000
EXPOSE 3000
CMD ["sh", "-c", "npm run build:www && node server/index.js"]

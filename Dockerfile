FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
ENV PORT=5000
ENV DB_PATH=/app/data/classifieds.db
ENV AUTO_SEED=true

EXPOSE 5000

CMD ["npm", "start"]

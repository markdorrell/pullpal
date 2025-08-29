FROM node:22-alpine
LABEL org.opencontainers.image.source = "https://github.com/markdorrell/pullpal"

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000

CMD ["npm", "start"]

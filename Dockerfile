
# Imagem oficial do Node.js
FROM node:24-bookworm-slim

# Instala dependências necessárias para o Prisma
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Define o diretório de trabalho
WORKDIR /app

# Copia os arquivos de dependências
COPY package*.json ./

# Instala as dependências conforme o package-lock.json
RUN npm ci

# Copia os arquivos do projeto
COPY . .

# Gera o Prisma Client
# URL fictícia utilizada exclusivamente durante o build
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    npx prisma generate

# Compila o TypeScript
RUN npm run build

# Executa a aplicação com usuário não privilegiado
USER node

# Porta utilizada pela API
EXPOSE 3001

# Inicia a aplicação compilada
CMD ["npm", "start"]

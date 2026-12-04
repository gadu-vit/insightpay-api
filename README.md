# InsightPay API

API REST para gerenciamento e processamento de pagamentos de produtos digitais, desenvolvida como desafio técnico para uma vaga de desenvolvimento backend.

O objetivo é demonstrar a integração com um gateway de pagamentos, a persistência das operações e o controle seguro e consistente do ciclo de vida de uma compra, com documentação interativa e testes automatizados.

## Funcionalidades

- Cadastro de clientes, catálogo de 15 produtos e gerenciamento de cartões simulados.
- Pagamentos via PIX, boleto e cartão de crédito, com filtros, paginação e histórico.
- Idempotência, máquina de estados, webhooks assinados e tratamento centralizado de erros.
- Documentação Swagger, testes automatizados e execução via Docker.

## Tecnologias e arquitetura

Node.js 24, TypeScript, Express, PostgreSQL 16, Prisma 6, Axios, Zod, Helmet, dotenv, Swagger/OpenAPI, Vitest, Supertest e Docker Compose.

A aplicação utiliza arquitetura em camadas e injeção manual de dependências. Controllers e Routes tratam as requisições HTTP; Services concentram as regras de negócio; Repositories encapsulam a persistência; o Adapter Pattern isola a integração com o gateway. A camada de domínio centraliza a máquina de estados.

```mermaid
flowchart LR
    A[Routes / Controllers] --> B[Services]
    B --> C[Repositories]
    C --> D[(PostgreSQL)]
    B --> E[Gateway Adapter]
    E --> F[Juntos Se Faz]
```

## Configuração do ambiente

Após clonar o repositório GitHub e acessar sua pasta, copie o arquivo de exemplo:

```bash
cp .env.example .env
```

No PowerShell, utilize `Copy-Item .env.example .env`.

Preencha as variáveis no `.env`:

| Variável            | Configuração                                   |
| ------------------- | ---------------------------------------------- |
| `NODE_ENV`          | `development` para demonstração                |
| `PORT`              | `3001`                                         |
| `GATEWAY_BASE_URL`  | `https://www.juntosefaz.com.br/gateway/api/v1` |
| `GATEWAY_TOKEN`     | Token válido do ambiente sandbox do gateway    |
| `POSTGRES_USER`     | Usuário do PostgreSQL, exemplo: `insightpay`   |
| `POSTGRES_PASSWORD` | Senha definida para o banco                    |
| `POSTGRES_DB`       | Nome do banco, exemplo: `insightpay_db`        |
| `POSTGRES_PORT`     | `5433`, porta publicada no host                |
| `DATABASE_URL`      | URL de conexão local com o PostgreSQL          |
| `WEBHOOK_SECRET`    | Segredo próprio com pelo menos 32 caracteres   |

Exemplo de URL local (substitua a senha pela configurada):

```dotenv
DATABASE_URL=postgresql://insightpay:your_database_password@localhost:5433/insightpay_db?schema=public
```

Utilize uma senha forte compatível com URLs ou ajuste sua codificação na conexão.

Gere o segredo do webhook com Node.js, se disponível:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

O segredo é definido pela aplicação, não fornecido pelo gateway. O token do gateway deve ser obtido com o provedor ou responsável pelo ambiente de avaliação. Não publique o `.env` nem credenciais reais. O `.env.example` contém apenas valores demonstrativos.

## Instalação e execução

### Opção 1: Docker Compose (recomendada)

Requisitos: Docker com Compose v2 e credenciais válidas do gateway. Configure o `.env` antes de iniciar.

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f api
```

A API aguarda o PostgreSQL ficar saudável, aplica as migrations, executa o seed e inicia a aplicação compilada. O Compose configura a conexão interna com `postgres:5432`. Os dados permanecem em um volume persistente.

Para encerrar sem apagar os dados:

```bash
docker compose down
```

### Opção 2: Node.js local com PostgreSQL em Docker

Requisitos: Node.js 24, npm e Docker com Compose v2. Configure o `.env` conforme a seção anterior.

```bash
docker compose up -d postgres
npm ci
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Aguarde o PostgreSQL ficar saudável antes das migrations. O seed pode ser executado novamente sem duplicar os produtos.

Para executar a versão compilada, encerre o servidor de desenvolvimento e utilize:

```bash
npm run build
npm start
```

Não execute simultaneamente a API local e a API em Docker na mesma porta.

## Documentação e fluxo de pagamentos

- Swagger UI: [http://localhost:3001/api/docs](http://localhost:3001/api/docs)
- OpenAPI JSON: [http://localhost:3001/api/docs.json](http://localhost:3001/api/docs.json)
- Health check: [http://localhost:3001/api/v1/health](http://localhost:3001/api/v1/health)

O gateway escolhido foi o **Juntos Se Faz**, em ambiente sandbox ([documentação](https://www.juntosefaz.com.br/gateway/docs)). A integração utiliza Axios, autenticação Bearer e timeout de 10 segundos. O pagamento é registrado localmente antes do envio ao gateway, com valor definido pelo catálogo. A resposta atualiza o status e o histórico no banco, que é a fonte de verdade da aplicação.

### Como testar pelo Swagger

Abra o endpoint, clique em **Try it out**, preencha os campos e clique em **Execute**.

1. Cadastre um cliente em `POST /api/v1/customers`, utilizando um e-mail único, e copie seu ID.
2. Consulte `GET /api/v1/products` e selecione um produto.
3. Para cartão, cadastre uma referência fictícia em `POST /api/v1/cards` e copie seu ID.
4. Crie um pagamento em `POST /api/v1/payments`, informando os IDs obtidos e o método `PIX`, `BOLETO` ou `CREDIT_CARD`. Para cartão, informe também `savedPaymentMethodId`.
5. Consulte `GET /api/v1/payments/{id}` com o `payment.id` retornado.
6. Simule uma atualização de status e consulte `GET /api/v1/payments/{id}/history`.

Na criação, informe uma `Idempotency-Key` de 8 a 128 caracteres, por exemplo `insightpay-teste-001`. Reutilizar a chave com os mesmos dados retorna o pagamento existente (200); com dados diferentes, retorna conflito (409). Use uma nova chave para cada nova compra. Substitua os IDs ilustrativos do Swagger pelos IDs reais obtidos durante os testes.

## Webhooks e segurança

Os webhooks utilizam assinatura HMAC-SHA256, validação de valor e moeda, controle de transições e idempotência. As alterações e o histórico são registrados em uma transação. A API também utiliza validação Zod, Helmet, credenciais por variáveis de ambiente e tratamento centralizado de erros.

Para simular a aprovação de um pagamento pendente:

```bash
# Execução local
npm run webhook:simulate -- ID_DO_PAGAMENTO approve

# Execução via Docker
docker compose exec api npm run webhook:simulate -- ID_DO_PAGAMENTO approve
```

Use o UUID interno do pagamento. As ações disponíveis são `approve`, `decline`, `cancel`, `expire` e `refund`, respeitando a máquina de estados. O simulador não funciona em `NODE_ENV=production`.

## Testes automatizados

Após instalar as dependências e gerar o Prisma Client:

```bash
npm test
npm run test:coverage
npm run typecheck
npm run build
npm run docs:validate
```

Via Docker: `docker compose exec api npm test`.

Resultado registrado: **144 testes aprovados em 8 arquivos**, com **52,27% de cobertura de linhas**. Os testes abrangem regras de negócio, validações, estados, assinatura de webhooks e comportamento HTTP. Utilizam mocks para dependências externas; a integração real foi validada manualmente. O relatório HTML está em `coverage/index.html` após a geração.

## Limitações

Projeto demonstrativo, sem autenticação de usuários ou movimentação financeira real. PIX, boleto e referências de cartões são simulados, sem coleta de número completo ou CVV. Os webhooks são gerados pelo simulador próprio, não por notificações nativas do gateway. Não há reconciliação automática de pagamentos `UNKNOWN`. A API deve ser utilizada em ambiente controlado.

## Uso de inteligência artificial

O ChatGPT foi utilizado como ferramenta de apoio nas etapas de maior complexidade técnica, especialmente na discussão de alternativas arquiteturais, integração com o gateway, tratamento de estados e idempotência, segurança dos webhooks e configuração do ambiente.

As soluções e os trechos discutidos com auxílio da ferramenta foram revisados e validados por meio de testes manuais e automatizados, considerando cenários de sucesso, falhas, validações e comportamento esperado da aplicação.

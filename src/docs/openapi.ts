import { schemas } from "./components/schemas";
import { responses } from "./components/responses";

import { healthPaths } from "./paths/health.docs";
import { gatewayPaths } from "./paths/gateway.docs";
import { customerPaths } from "./paths/customer.docs";
import { productPaths } from "./paths/product.docs";
import { paymentPaths } from "./paths/payment.docs";
import { cardPaths } from "./paths/card.docs";
import { webhookPaths } from "./paths/webhook.docs";

// Especificação OpenAPI da InsightPay API
export const openApiDocument = {
  openapi: "3.0.3",

  info: {
    title: "InsightPay API",

    version: "1.0.0",

    description:
      "API REST para gerenciamento e processamento de pagamentos " +
      "de produtos digitais, desenvolvida com Node.js, TypeScript, " +
      "Express, PostgreSQL e Prisma.\n\n" +
      "## Principais funcionalidades\n\n" +
      "- Cadastro e consulta de clientes.\n" +
      "- Catálogo de produtos digitais.\n" +
      "- Pagamentos via PIX, boleto e cartão de crédito.\n" +
      "- Cadastro e gerenciamento de cartões simulados.\n" +
      "- Idempotência na criação de pagamentos.\n" +
      "- Controle de transições de status.\n" +
      "- Histórico de alterações de pagamentos.\n" +
      "- Webhooks com assinatura HMAC-SHA256.\n" +
      "- Filtros, paginação e ordenação.\n\n" +
      "## Ambiente de integração\n\n" +
      "A integração utiliza o ambiente simulado do gateway " +
      "Juntos Se Faz. Nenhuma operação realiza movimentação " +
      "financeira real.\n\n" +
      "## Valores monetários\n\n" +
      "Os valores monetários da InsightPay API são expressos " +
      "em centavos de real (BRL). Por exemplo, 9990 representa " +
      "R$ 99,90.\n\n" +
      "## Roteiro de teste com dados novos\n\n" +
      "1. Em Customers, execute POST /api/v1/customers com um e-mail ainda não cadastrado. Copie o id da resposta.\n" +
      "2. Em Products, execute GET /api/v1/products e copie o id de um produto ativo. O seed disponibiliza o produto 10000000-0000-4000-8000-000000000001.\n" +
      "3. Para cartão, execute POST /api/v1/cards com o id do cliente e copie o id do cartão retornado.\n" +
      "4. Em Payments, selecione PIX, boleto ou cartão, substitua os IDs indicados e informe uma Idempotency-Key inédita para cada nova compra.\n" +
      "5. Copie payment.id da resposta e consulte GET /api/v1/payments/{id}.\n" +
      "6. No terminal, execute `npm run webhook:simulate -- <paymentId> approve`, substituindo <paymentId> pelo ID interno.\n" +
      "7. Consulte GET /api/v1/payments/{id}/history. Para testar idempotência, repita a compra com a mesma chave e o mesmo corpo.\n\n" +
      "**Os exemplos de resposta são fictícios.** Os IDs de clientes, cartões, pagamentos e eventos não são registros pré-cadastrados. O Swagger não copia IDs automaticamente entre requisições.\n\n" +
      "## Ambiente de demonstração\n\n" +
      "A aplicação foi desenvolvida para fins de avaliação técnica. " +
      "Os endpoints de gerenciamento não possuem autenticação " +
      "de usuários nesta versão e devem ser utilizados em " +
      "um ambiente controlado.",
  },

  // Utiliza o endereço atual da aplicação
  servers: [
    {
      url: "/",
      description: "Servidor atual",
    },
  ],

  // Organização dos endpoints por recurso
  tags: [
    {
      name: "Health",
      description: "Monitoramento da disponibilidade da API.",
    },

    {
      name: "Gateway",
      description: "Monitoramento da integração com o gateway.",
    },

    {
      name: "Customers",
      description: "Cadastro e consulta de clientes.",
    },

    {
      name: "Products",
      description: "Consulta ao catálogo de produtos digitais.",
    },

    {
      name: "Payments",
      description: "Criação, consulta e histórico de pagamentos.",
    },

    {
      name: "Cards",
      description: "Cadastro e gerenciamento de cartões simulados.",
    },

    {
      name: "Webhooks",
      description: "Recebimento seguro de eventos de pagamento.",
    },
  ],

  // Reúne os endpoints documentados
  paths: {
    ...healthPaths,
    ...gatewayPaths,
    ...customerPaths,
    ...productPaths,
    ...paymentPaths,
    ...cardPaths,
    ...webhookPaths,
  },

  // Componentes reutilizáveis
  components: {
    schemas,
    responses,
  },
};

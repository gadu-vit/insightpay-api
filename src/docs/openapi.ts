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

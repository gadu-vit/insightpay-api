import express from "express";
import helmet from "helmet";

import healthRoutes from "./routes/health.routes";
import gatewayRoutes from "./routes/gateway.routes";
import customerRoutes from "./routes/customer.routes";
import productRoutes from "./routes/product.routes";
import paymentRoutes from "./routes/payment.routes";
import cardRoutes from "./routes/card.routes";
import webhookRoutes from "./routes/webhook.routes";

import { errorMiddleware } from "./middlewares/error.middleware";

import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "./docs/openapi";

const app = express();

// Middlewares de segurança
app.use(helmet());
app.disable("x-powered-by");

// Webhooks precisam do corpo original da requisição
app.use("/api/v1/webhooks", webhookRoutes);

// Permite receber requisições JSON
app.use(express.json({ limit: "100kb" }));

// Rotas da aplicação
app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/gateway", gatewayRoutes);
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1", cardRoutes);

// Disponibiliza a especificação OpenAPI em formato JSON
app.get("/api/docs.json", (_req, res) => {
  res.status(200).json(openApiDocument);
});

// Disponibiliza a documentação interativa da API
app.use(
  "/api/docs",

  swaggerUi.serve,

  swaggerUi.setup(openApiDocument, {
    customSiteTitle: "InsightPay API - Documentation",

    swaggerOptions: {
      // Mantém os endpoints inicialmente recolhidos
      docExpansion: "none",

      // Permite pesquisar endpoints
      filter: true,

      // Exibe o tempo de execução das requisições
      displayRequestDuration: true,

      // Habilita a edição dos parâmetros automaticamente
      tryItOutEnabled: false,
    },
  }),
);

// Tratamento de rotas inexistentes
app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "Rota não encontrada.",
    },
  });
});

// Tratamento global de erros
app.use(errorMiddleware);

export default app;

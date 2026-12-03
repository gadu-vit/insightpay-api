import express from "express";
import helmet from "helmet";

import healthRoutes from "./routes/health.routes";

const app = express();

// Middlewares de segurança
app.use(helmet());
app.disable("x-powered-by");

// Permite receber requisições JSON
app.use(express.json({ limit: "100kb" }));

// Rotas da aplicação
app.use("/api/v1/health", healthRoutes);

// Tratamento de rotas inexistentes
app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "Rota não encontrada.",
    },
  });
});

export default app;

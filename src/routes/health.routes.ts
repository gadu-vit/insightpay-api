import { Router } from "express";

const router = Router();

// Verifica se a API está em execução
router.get("/", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "InsightPay API",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

export default router;

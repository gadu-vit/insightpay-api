import { Router } from "express";

import { JuntosSeFazAdapter } from "../integrations/juntos-se-faz/gateway.adapter";

import { GatewayService } from "../services/gateway.service";
import { GatewayController } from "../controllers/gateway.controller";

const router = Router();

// Instância e injeção das dependências
const gateway = new JuntosSeFazAdapter();
const gatewayService = new GatewayService(gateway);
const gatewayController = new GatewayController(gatewayService);

// Endpoint de consulta da disponibilidade do gateway
router.get("/status", (req, res) => {
  return gatewayController.getStatus(req, res);
});

export default router;

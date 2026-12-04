import express, { Router } from "express";

import { WebhookRepository } from "../repositories/webhook.repository";
import { PaymentRepository } from "../repositories/payment.repository";
import { WebhookService } from "../services/webhook.service";
import { WebhookController } from "../controllers/webhook.controller";

const router = Router();

const webhookRepository = new WebhookRepository();
const paymentRepository = new PaymentRepository();

const webhookService = new WebhookService(webhookRepository, paymentRepository);

const webhookController = new WebhookController(webhookService);

// Recebe o corpo original da requisição
router.post(
  "/payments",

  express.raw({
    type: "application/json",
    limit: "100kb",
    inflate: false,
  }),

  (req, res, next) => {
    return webhookController.receive(req, res, next);
  },
);

export default router;

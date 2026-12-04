import { Request, Response, NextFunction } from "express";

import { WebhookService } from "../services/webhook.service";
import { webhookEventSchema } from "../schemas/webhook.schema";
import { verifyWebhookSignature } from "../utils/webhook-signature";
import { AppError } from "../errors/app.error";

export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  async receive(req: Request, res: Response, next: NextFunction) {
    try {
      // Recupera a assinatura recebida
      const signature = req.get("X-Webhook-Signature");

      if (!signature) {
        throw new AppError(
          "Assinatura do webhook não informada.",
          401,
          "WEBHOOK_SIGNATURE_REQUIRED",
        );
      }

      // Verifica se o corpo original está disponível
      if (!Buffer.isBuffer(req.body)) {
        throw new AppError(
          "Corpo da requisição inválido.",
          400,
          "INVALID_WEBHOOK_BODY",
        );
      }

      // Valida a assinatura
      const validSignature = verifyWebhookSignature(req.body, signature);

      if (!validSignature) {
        throw new AppError(
          "Assinatura do webhook inválida.",
          401,
          "INVALID_WEBHOOK_SIGNATURE",
        );
      }

      // Converte o corpo original para JSON
      let payload: unknown;

      try {
        payload = JSON.parse(req.body.toString("utf8"));
      } catch {
        throw new AppError("JSON inválido.", 400, "INVALID_JSON");
      }

      // Valida a estrutura do evento
      const data = webhookEventSchema.parse(payload);

      // Processa o evento
      const result = await this.webhookService.process(data);

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

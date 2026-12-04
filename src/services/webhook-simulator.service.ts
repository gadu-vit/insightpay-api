import axios from "axios";
import { randomUUID } from "node:crypto";
import { PaymentStatus } from "@prisma/client";

import { env } from "../config/env";
import { PaymentRepository } from "../repositories/payment.repository";

import {
  PaymentGateway,
  GatewayPaymentAction,
} from "../integrations/payment-gateway.interface";

import { SimulatorInput } from "../schemas/simulator.schema";
import { webhookEventSchema } from "../schemas/webhook.schema";
import { validateTransition } from "../domain/payment-state";
import { generateWebhookSignature } from "../utils/webhook-signature";
import { AppError } from "../errors/app.error";

export class WebhookSimulatorService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly gateway: PaymentGateway,
  ) {}

  // Relaciona cada operação ao status esperado
  private mapAction(action: GatewayPaymentAction): PaymentStatus {
    const actionMap: Record<GatewayPaymentAction, PaymentStatus> = {
      approve: PaymentStatus.APPROVED,
      decline: PaymentStatus.DECLINED,
      cancel: PaymentStatus.CANCELLED,
      expire: PaymentStatus.EXPIRED,
      refund: PaymentStatus.REFUNDED,
    };

    return actionMap[action];
  }

  // Simula uma operação e envia o webhook correspondente
  async simulate(data: SimulatorInput) {
    // Impede a execução do simulador em produção
    if (env.NODE_ENV === "production") {
      throw new AppError(
        "O simulador não está disponível em produção.",
        403,
        "SIMULATOR_DISABLED",
      );
    }

    // Localiza o pagamento no banco
    const payment = await this.paymentRepository.findById(data.paymentId);

    if (!payment) {
      throw new AppError("Pagamento não encontrado.", 404, "PAYMENT_NOT_FOUND");
    }

    // Verifica se existe uma referência externa
    if (!payment.gatewayId) {
      throw new AppError(
        "O pagamento não possui um identificador no gateway.",
        422,
        "GATEWAY_ID_REQUIRED",
      );
    }

    // Identifica o status esperado
    const expectedStatus = this.mapAction(data.action);

    // Valida a operação antes de consultar o gateway
    validateTransition(payment.status, expectedStatus);

    // Solicita a operação ao gateway externo
    const gatewayResponse = await this.gateway.updatePaymentStatus(
      payment.gatewayId,
      data.action,
    );

    // Valida a resposta recebida do gateway
    if (
      !gatewayResponse ||
      gatewayResponse.id !== payment.gatewayId ||
      gatewayResponse.simulated !== true ||
      typeof gatewayResponse.status !== "string" ||
      gatewayResponse.status.toLowerCase() !== expectedStatus.toLowerCase()
    ) {
      throw new AppError(
        "Resposta inesperada do gateway.",
        502,
        "INVALID_GATEWAY_RESPONSE",
      );
    }

    // Constrói e valida o evento simulado
    const event = webhookEventSchema.parse({
      eventId: `evt_${randomUUID()}`,

      event: `payment.${gatewayResponse.status.toLowerCase()}`,

      data: {
        gatewayId: payment.gatewayId,
        status: gatewayResponse.status.toLowerCase(),
        amount: payment.amountInCents,
        currency: payment.currency,
      },

      timestamp: new Date().toISOString(),
    });

    // Serializa o evento preservando o conteúdo assinado
    const payload = JSON.stringify(event);

    // Gera a assinatura HMAC
    const signature = generateWebhookSignature(payload);

    // Envia a notificação para a própria API
    const response = await axios.post(
      `http://localhost:${env.PORT}/api/v1/webhooks/payments`,

      payload,

      {
        timeout: 10000,

        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Signature": signature,
        },
      },
    );

    // Retorna os resultados da simulação
    return {
      gateway: gatewayResponse,
      event,
      webhook: response.data,
    };
  }
}

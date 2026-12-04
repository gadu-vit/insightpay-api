import { PaymentStatus, Prisma } from "@prisma/client";

import { isDeepStrictEqual } from "node:util";

import { WebhookRepository } from "../repositories/webhook.repository";
import { PaymentRepository } from "../repositories/payment.repository";
import { WebhookEventInput } from "../schemas/webhook.schema";
import { validateTransition } from "../domain/payment-state";
import { AppError } from "../errors/app.error";

export class WebhookService {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly paymentRepository: PaymentRepository,
  ) {}

  // Converte o status externo para o padrão interno
  private mapStatus(
    status: WebhookEventInput["data"]["status"],
  ): PaymentStatus {
    const statusMap: Record<
      WebhookEventInput["data"]["status"],
      PaymentStatus
    > = {
      approved: PaymentStatus.APPROVED,
      declined: PaymentStatus.DECLINED,
      cancelled: PaymentStatus.CANCELLED,
      expired: PaymentStatus.EXPIRED,
      refunded: PaymentStatus.REFUNDED,
    };

    return statusMap[status];
  }

  // Verifica se o evento já foi processado
  private async checkDuplicate(data: WebhookEventInput) {
    const existingEvent = await this.webhookRepository.findByEventId(
      data.eventId,
    );

    if (!existingEvent) {
      return null;
    }

    // Impede reutilização do ID com conteúdo diferente
    if (!isDeepStrictEqual(existingEvent.payload, data)) {
      throw new AppError(
        "O identificador já foi utilizado em outro evento.",
        409,
        "WEBHOOK_EVENT_CONFLICT",
      );
    }

    if (!existingEvent.processedAt) {
      throw new AppError(
        "O evento ainda não foi procesado.",
        409,
        "WEBHOOK_NOT_PROCESSED",
      );
    }

    return {
      received: true,
      duplicate: true,
      eventId: existingEvent.eventId,
      paymentId: existingEvent.paymentId,
    };
  }

  // Processa uma notificação recebida
  async process(data: WebhookEventInput) {
    // Verifica a idempotência
    const duplicate = await this.checkDuplicate(data);

    if (duplicate) {
      return duplicate;
    }

    // Localiza o pagamento pelo ID externo
    const payment = await this.paymentRepository.findByGatewayId(
      data.data.gatewayId,
    );

    if (!payment) {
      throw new AppError("Pagamento não encontrado", 404, "PAYMENT_NOT_FOUND");
    }

    // Valida o valor e a moeda
    if (
      payment.amountInCents !== data.data.amount ||
      payment.currency !== data.data.currency
    ) {
      throw new AppError(
        "O valor ou a moeda não corresponde ao pagamento.",
        422,
        "PAYMENT_DATA_MISMATCH",
      );
    }

    // Converte o status recebido
    const newStatus = this.mapStatus(data.data.status);

    try {
      // Valida a transição
      validateTransition(payment.status, newStatus);

      // Processa o evento em uma transação
      const result = await this.webhookRepository.process({
        eventId: data.eventId,
        eventType: data.event,
        paymentId: payment.id,
        previousStatus: payment.status,
        newStatus,
        payload: data,
      });

      return {
        received: true,
        duplicate: false,
        eventId: result.eventId,
        paymentId: result.payment.id,
        status: result.payment.status,
      };
    } catch (error) {
      // Trata notificações duplicadas concorrentes
      if (
        (error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002") ||
        (error instanceof AppError &&
          (error.code === "PAYMENT_STATUS_CONFLICT" ||
            error.code === "INVALID_STATUS_TRANSITION"))
      ) {
        const duplicate = await this.checkDuplicate(data);

        if (duplicate) {
          return duplicate;
        }
      }

      throw error;
    }
  }
}

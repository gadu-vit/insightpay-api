import { PaymentStatus, PaymentUpdateSource, Prisma } from "@prisma/client";

import { prisma } from "../config/database";
import { validateTransition } from "../domain/payment-state";
import { AppError } from "../errors/app.error";

// Dados necessários para processar o evento
interface ProcessWebhookData {
  eventId: string;
  eventType: string;
  paymentId: string;
  previousStatus: PaymentStatus;
  newStatus: PaymentStatus;
  payload: Prisma.InputJsonValue;
}

export class WebhookRepository {
  // Consulta um evento pelo identificador
  async findByEventId(eventId: string) {
    return prisma.webhookEvent.findUnique({
      where: { eventId },
    });
  }

  // Processa o evento em uma transação
  async process(data: ProcessWebhookData) {
    validateTransition(data.previousStatus, data.newStatus);

    try {
      return await prisma.$transaction(async (tx) => {
        // Registra o evento
        const event = await tx.webhookEvent.create({
          data: {
            eventId: data.eventId,
            eventType: data.eventType,
            paymentId: data.paymentId,
            payload: data.payload,
          },
        });

        // Atualiza o pagamento e seu histórico
        const payment = await tx.payment.update({
          where: {
            id: data.paymentId,
            status: data.previousStatus,
          },

          data: {
            status: data.newStatus,

            history: {
              create: {
                previousStatus: data.previousStatus,
                newStatus: data.newStatus,
                source: PaymentUpdateSource.WEBHOOK,
                description: `Evento recebido: ${data.eventType}`,
              },
            },
          },
        });

        // Marca o evento como processado
        await tx.webhookEvent.update({
          where: {
            id: event.id,
          },

          data: {
            processedAt: new Date(),
          },
        });

        return {
          payment,
          eventId: event.eventId,
        };
      });
    } catch (error) {
      // Conflito de atualização do pagamento
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        throw new AppError(
          "O status do pagamento foi alterado por outra operação.",
          409,
          "PAYMENT_STATUS_CONFLICT",
        );
      }

      throw error;
    }
  }
}

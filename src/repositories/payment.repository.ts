import {
  PaymentMethod,
  PaymentStatus,
  PaymentUpdateSource,
  Prisma,
} from "@prisma/client";

import { validateTransition } from "../domain/payment-state";

import { AppError } from "../errors/app.error";

import { prisma } from "../config/database";

// Dados necessários para registrar um pagamento
interface CreatePaymentData {
  customerId: string;
  productId: string;
  method: PaymentMethod;
  amountInCents: number;
  idempotencyKey: string;
  savedPaymentMethodId?: string;
}

interface UpdatePaymentData {
  status: PaymentStatus;
  source: PaymentUpdateSource;
  gatewayId?: string;
  pixCode?: string;
  paymentUrl?: string;
  failureReason?: string;
}

export class PaymentRepository {
  // Registra um novo pagamento
  async create(data: CreatePaymentData) {
    return prisma.payment.create({
      data: {
        ...data,
        status: PaymentStatus.CREATED,

        history: {
          create: {
            newStatus: PaymentStatus.CREATED,
            source: PaymentUpdateSource.API,
            description: "Pagamento registrado.",
          },
        },
      },
    });
  }

  async findById(id: string) {
    return prisma.payment.findUnique({
      where: { id },
    });
  }

  // Busca um pagamento pela chave de idempotência
  async findByIdempotencyKey(idempotencyKey: string) {
    return prisma.payment.findUnique({
      where: { idempotencyKey },
    });
  }

  // Busca um pagamento pelo ID do gateway
  async findByGatewayId(gatewayId: string) {
    return prisma.payment.findUnique({
      where: { gatewayId },
    });
  }

  // Atualiza o pagamento e registra o histórico
  async updateStatus(
    id: string,
    previousStatus: PaymentStatus,
    data: UpdatePaymentData,
  ) {
    // Valida a transição antes de atualizar o banco
    validateTransition(previousStatus, data.status);

    try {
      return await prisma.payment.update({
        where: {
          id,
          status: previousStatus,
        },

        data: {
          status: data.status,
          gatewayId: data.gatewayId,
          pixCode: data.pixCode,
          paymentUrl: data.paymentUrl,
          failureReason: data.failureReason,

          history: {
            create: {
              previousStatus,
              newStatus: data.status,
              source: data.source,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        throw new AppError(
          "O pagamento não existe ou seu status foi alterado por outra operação.",
          409,
          "PAYMENT_STATUS_CONFLICT",
        );
      }

      throw error;
    }
  }
}

import {
  PaymentMethod,
  PaymentStatus,
  PaymentUpdateSource,
  Prisma,
} from "@prisma/client";

import { validateTransition } from "../domain/payment-state";

import { AppError } from "../errors/app.error";

import { prisma } from "../config/database";

import { ListPaymentsInput } from "../schemas/payment.schema";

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

  // Lista pagamentos com filtros, ordenação e paginação
  async findAll(params: ListPaymentsInput) {
    const {
      page,
      limit,
      customerId,
      productId,
      method,
      status,
      startDate,
      endDate,
      sortBy,
      order,
    } = params;

    // Define os filtros da consulta
    const where: Prisma.PaymentWhereInput = {
      customerId,
      productId,
      method,
      status,
    };

    // Aplica o filtro de período quando informado
    if (startDate || endDate) {
      where.createdAt = {
        gte: startDate ? new Date(startDate) : undefined,

        lte: endDate ? new Date(endDate) : undefined,
      };
    }

    // Consulta os pagamentos e a quantidade total de registros
    const [payments, total] = await prisma.$transaction([
      prisma.payment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ [sortBy]: order }, { id: "asc" }],

        // Inclui informações resumidas do cliente e produto
        include: {
          customer: {
            select: {
              id: true,
              name: true,
            },
          },

          product: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),

      prisma.payment.count({
        where,
      }),
    ]);

    return {
      payments,
      total,
    };
  }

  // Consulta o histórico de alterações de um pagamento
  async findHistory(paymentId: string) {
    return prisma.paymentHistory.findMany({
      where: {
        paymentId,
      },

      // Organiza as alterações em ordem cronológica
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
  }
}

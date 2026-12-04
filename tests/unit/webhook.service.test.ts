import { describe, it, expect, vi, beforeEach } from "vitest";
import { PaymentStatus } from "@prisma/client";

import { WebhookService } from "../../src/services/webhook.service";

import type { PaymentRepository } from "../../src/repositories/payment.repository";
import type { WebhookRepository } from "../../src/repositories/webhook.repository";
import type { WebhookEventInput } from "../../src/schemas/webhook.schema";

// ==========================================
// Dados fictícios utilizados nos testes
// ==========================================

const paymentId = "14092c8f-066b-4031-a671-95625f07d91d";
const customerId = "6ae69a02-e189-446f-8c48-ad938409a210";
const productId = "10000000-0000-4000-8000-000000000001";

const gatewayId = "payments_test_001";
const eventId = "webhook-test-001";

const payment = {
  id: paymentId,
  customerId,
  productId,
  gatewayId,
  idempotencyKey: "insightpay-test-001",
  method: "PIX",
  status: PaymentStatus.PENDING,
  amountInCents: 9990,
  currency: "BRL",
  pixCode: "SIMULATED_PIX_NOT_PAYABLE_test_001",
  paymentUrl: null,
  failureReason: null,
  savedPaymentMethodId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// Evento válido de aprovação
const validEvent: WebhookEventInput = {
  eventId,
  event: "payment.approved",

  data: {
    gatewayId,
    status: "approved",
    amount: 9990,
    currency: "BRL",
  },

  timestamp: "2026-12-04T12:00:00.000Z",
};

// Evento anteriormente processado
const processedEvent = {
  id: "webhook-db-test-001",
  eventId,
  paymentId,
  eventType: "payment.approved",
  payload: validEvent,
  processedAt: new Date(),
  receivedAt: new Date(),
};

// ==========================================
// Mocks das dependências
// ==========================================

const paymentRepository = {
  findByGatewayId: vi.fn(),
  findById: vi.fn(),
};

const webhookRepository = {
  findByEventId: vi.fn(),
  process: vi.fn(),
};

// ==========================================
// Testes do WebhookService
// ==========================================

describe("WebhookService", () => {
  let service: WebhookService;

  beforeEach(() => {
    vi.resetAllMocks();

    // Por padrão, o evento ainda não existe
    webhookRepository.findByEventId.mockResolvedValue(null);

    // Pagamento encontrado e pendente
    paymentRepository.findByGatewayId.mockResolvedValue(payment);

    paymentRepository.findById.mockResolvedValue(payment);

    // Simula o processamento bem-sucedido
    webhookRepository.process.mockResolvedValue({
      payment: {
        ...payment,
        status: PaymentStatus.APPROVED,
      },
      eventId,
    });

    // Injeta as dependências simuladas
    service = new WebhookService(
      webhookRepository as unknown as WebhookRepository,
      paymentRepository as unknown as PaymentRepository,
    );
  });

  // ==========================================
  // Processamento de eventos
  // ==========================================

  describe("Processamento de eventos", () => {
    it("deve processar evento de aprovação", async () => {
      const result = await service.process(validEvent);

      expect(result).toMatchObject({
        received: true,
        duplicate: false,
        eventId,
        paymentId,
        status: PaymentStatus.APPROVED,
      });

      expect(paymentRepository.findByGatewayId).toHaveBeenCalledWith(gatewayId);

      expect(webhookRepository.process).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["declined", PaymentStatus.DECLINED],
      ["cancelled", PaymentStatus.CANCELLED],
      ["expired", PaymentStatus.EXPIRED],
    ] as const)(
      "deve processar evento com status %s",
      async (gatewayStatus, expectedStatus) => {
        const event: WebhookEventInput = {
          ...validEvent,

          event: `payment.${gatewayStatus}`,

          data: {
            ...validEvent.data,
            status: gatewayStatus,
          },
        };

        webhookRepository.process.mockResolvedValue({
          payment: {
            ...payment,
            status: expectedStatus,
          },
          eventId,
        });

        const result = await service.process(event);

        expect(result).toMatchObject({
          received: true,
          duplicate: false,
          status: expectedStatus,
        });

        expect(webhookRepository.process).toHaveBeenCalledTimes(1);
      },
    );

    it("deve processar estorno de pagamento aprovado", async () => {
      paymentRepository.findByGatewayId.mockResolvedValue({
        ...payment,
        status: PaymentStatus.APPROVED,
      });

      const event: WebhookEventInput = {
        ...validEvent,

        event: "payment.refunded",

        data: {
          ...validEvent.data,
          status: "refunded",
        },
      };

      webhookRepository.process.mockResolvedValue({
        payment: {
          ...payment,
          status: PaymentStatus.REFUNDED,
        },
        eventId,
      });

      const result = await service.process(event);

      expect(result).toMatchObject({
        received: true,
        duplicate: false,
        status: PaymentStatus.REFUNDED,
      });
    });
  });

  // ==========================================
  // Idempotência
  // ==========================================

  describe("Idempotência de eventos", () => {
    it("deve reconhecer evento já processado", async () => {
      webhookRepository.findByEventId.mockResolvedValue(processedEvent);

      const result = await service.process(validEvent);

      expect(result).toMatchObject({
        received: true,
        duplicate: true,
        eventId,
        paymentId,
      });

      // Não deve processar novamente o mesmo evento
      expect(webhookRepository.process).not.toHaveBeenCalled();

      expect(paymentRepository.findByGatewayId).not.toHaveBeenCalled();
    });

    it("deve rejeitar identificador reutilizado com dados diferentes", async () => {
      webhookRepository.findByEventId.mockResolvedValue(processedEvent);

      const modifiedEvent: WebhookEventInput = {
        ...validEvent,

        data: {
          ...validEvent.data,
          amount: 1000,
        },
      };

      await expect(service.process(modifiedEvent)).rejects.toMatchObject({
        statusCode: 409,
        code: "WEBHOOK_EVENT_CONFLICT",
      });

      expect(webhookRepository.process).not.toHaveBeenCalled();
    });

    it("deve rejeitar evento existente ainda não processado", async () => {
      webhookRepository.findByEventId.mockResolvedValue({
        ...processedEvent,
        processedAt: null,
      });

      await expect(service.process(validEvent)).rejects.toMatchObject({
        statusCode: 409,
        code: "WEBHOOK_NOT_PROCESSED",
      });

      expect(webhookRepository.process).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // Validação dos dados do pagamento
  // ==========================================

  describe("Validação do pagamento", () => {
    it("deve rejeitar pagamento inexistente", async () => {
      paymentRepository.findByGatewayId.mockResolvedValue(null);

      await expect(service.process(validEvent)).rejects.toMatchObject({
        statusCode: 404,
        code: "PAYMENT_NOT_FOUND",
      });

      expect(webhookRepository.process).not.toHaveBeenCalled();
    });

    it("deve rejeitar valor divergente", async () => {
      const event: WebhookEventInput = {
        ...validEvent,

        data: {
          ...validEvent.data,
          amount: 1000,
        },
      };

      await expect(service.process(event)).rejects.toMatchObject({
        statusCode: 422,
        code: "PAYMENT_DATA_MISMATCH",
      });

      expect(webhookRepository.process).not.toHaveBeenCalled();
    });

    it("deve rejeitar moeda divergente", async () => {
      // Simula divergência entre o banco e o evento
      paymentRepository.findByGatewayId.mockResolvedValue({
        ...payment,
        currency: "USD",
      });

      await expect(service.process(validEvent)).rejects.toMatchObject({
        statusCode: 422,
        code: "PAYMENT_DATA_MISMATCH",
      });

      expect(webhookRepository.process).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // Transições de status
  // ==========================================

  describe("Transições de status inválidas", () => {
    it.each([
      PaymentStatus.CANCELLED,
      PaymentStatus.EXPIRED,
      PaymentStatus.DECLINED,
      PaymentStatus.REFUNDED,
      PaymentStatus.APPROVED,
    ])(
      "deve impedir aprovação de pagamento com status %s",
      async (currentStatus) => {
        paymentRepository.findByGatewayId.mockResolvedValue({
          ...payment,
          status: currentStatus,
        });

        await expect(service.process(validEvent)).rejects.toMatchObject({
          statusCode: 409,
          code: "INVALID_STATUS_TRANSITION",
        });

        expect(webhookRepository.process).not.toHaveBeenCalled();
      },
    );

    it("deve impedir estorno de pagamento pendente", async () => {
      const event: WebhookEventInput = {
        ...validEvent,

        event: "payment.refunded",

        data: {
          ...validEvent.data,
          status: "refunded",
        },
      };

      await expect(service.process(event)).rejects.toMatchObject({
        statusCode: 409,
        code: "INVALID_STATUS_TRANSITION",
      });

      expect(webhookRepository.process).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // Tratamento de falhas
  // ==========================================

  describe("Falhas de persistência", () => {
    it("deve propagar falha inesperada do repository", async () => {
      webhookRepository.process.mockRejectedValue(
        new Error("Falha na conexão com o banco"),
      );

      await expect(service.process(validEvent)).rejects.toThrow(
        "Falha na conexão com o banco",
      );
    });
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { AxiosError } from "axios";

import {
  PaymentStatus,
  PaymentMethod,
  PaymentUpdateSource,
} from "@prisma/client";

import { PaymentService } from "../../src/services/payment.service";

import type { PaymentRepository } from "../../src/repositories/payment.repository";
import type { CustomerRepository } from "../../src/repositories/customer.repository";
import type { ProductRepository } from "../../src/repositories/product.repository";
import type { CardRepository } from "../../src/repositories/card.repository";
import type { PaymentGateway } from "../../src/integrations/payment-gateway.interface";

// ==========================================
// Dados fictícios utilizados nos testes
// ==========================================

const customerId = "6ae69a02-e189-446f-8c48-ad938409a210";
const productId = "10000000-0000-4000-8000-000000000001";
const paymentId = "14092c8f-066b-4031-a671-95625f07d91d";
const cardId = "5b396e91-12b3-4437-9390-e2cff2c008ad";

const idempotencyKey = "insightpay-test-001";
const gatewayId = "payments_test_001";

const customer = {
  id: customerId,
  name: "Cliente Teste",
  email: "cliente@example.com",
  createdAt: new Date(),
  updatedAt: new Date(),
};

const product = {
  id: productId,
  name: "Curso de Desenvolvimento Web",
  description: "Produto utilizado nos testes.",
  priceInCents: 9990,
  active: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const card = {
  id: cardId,
  customerId,
  gatewayToken: "cards_test_001",
  cardholderName: "Cliente Teste",
  brand: "visa",
  lastFourDigits: "4242",
  expirationMonth: 12,
  expirationYear: new Date().getFullYear() + 3,
  active: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const createdPayment = {
  id: paymentId,
  customerId,
  productId,
  gatewayId: null,
  idempotencyKey,
  method: PaymentMethod.PIX,
  status: PaymentStatus.CREATED,
  amountInCents: 9990,
  currency: "BRL",
  pixCode: null,
  paymentUrl: null,
  failureReason: null,
  savedPaymentMethodId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const pendingPayment = {
  ...createdPayment,
  gatewayId,
  status: PaymentStatus.PENDING,
  pixCode: "SIMULATED_PIX_NOT_PAYABLE_test_001",
};

const validPaymentInput = {
  customerId,
  productId,
  method: PaymentMethod.PIX,
};

const creditCardInput = {
  customerId,
  productId,
  method: PaymentMethod.CREDIT_CARD,
  savedPaymentMethodId: cardId,
};

// ==========================================
// Mocks das dependências
// ==========================================

const paymentRepository = {
  create: vi.fn(),
  findById: vi.fn(),
  findByIdempotencyKey: vi.fn(),
  findByGatewayId: vi.fn(),
  updateStatus: vi.fn(),
  findAll: vi.fn(),
  findHistory: vi.fn(),
};

const customerRepository = {
  findById: vi.fn(),
};

const productRepository = {
  findById: vi.fn(),
};

const cardRepository = {
  findById: vi.fn(),
};

const gateway = {
  getStatus: vi.fn(),
  createPayment: vi.fn(),
  getPayment: vi.fn(),
  createCard: vi.fn(),
  getCard: vi.fn(),
  updatePaymentStatus: vi.fn(),
};

// ==========================================
// Testes do PaymentService
// ==========================================

describe("PaymentService", () => {
  let service: PaymentService;

  beforeEach(() => {
    // Limpa chamadas e implementações dos testes anteriores
    vi.resetAllMocks();

    // Define o comportamento padrão das dependências
    customerRepository.findById.mockResolvedValue(customer);

    productRepository.findById.mockResolvedValue(product);

    cardRepository.findById.mockResolvedValue(card);

    paymentRepository.findByIdempotencyKey.mockResolvedValue(null);

    paymentRepository.findById.mockResolvedValue(pendingPayment);

    // Simula a persistência do pagamento inicial
    paymentRepository.create.mockImplementation(async (data) => ({
      ...createdPayment,
      ...data,
    }));

    // Simula a atualização do status no banco
    paymentRepository.updateStatus.mockImplementation(
      async (_id, _previousStatus, data) => ({
        ...createdPayment,
        ...data,
      }),
    );

    // Simula a resposta padrão do gateway
    gateway.createPayment.mockResolvedValue({
      id: gatewayId,
      status: "pending",
      pix_code: "SIMULATED_PIX_NOT_PAYABLE_test_001",
      simulated: true,
    });

    // Injeta os mocks no serviço real
    service = new PaymentService(
      paymentRepository as unknown as PaymentRepository,
      customerRepository as unknown as CustomerRepository,
      productRepository as unknown as ProductRepository,
      cardRepository as unknown as CardRepository,
      gateway as PaymentGateway,
    );
  });

  // ==========================================
  // Criação de pagamentos
  // ==========================================

  describe("Criação de pagamentos", () => {
    it("deve criar pagamento via PIX", async () => {
      const result = await service.create(validPaymentInput, idempotencyKey);

      expect(result.reused).toBe(false);

      expect(result.payment).toMatchObject({
        status: PaymentStatus.PENDING,
        gatewayId,
        pixCode: "SIMULATED_PIX_NOT_PAYABLE_test_001",
      });

      expect(paymentRepository.create).toHaveBeenCalledTimes(1);

      expect(gateway.createPayment).toHaveBeenCalledTimes(1);
    });

    it("deve utilizar o preço cadastrado no catálogo", async () => {
      await service.create(validPaymentInput, idempotencyKey);

      expect(paymentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          customerId,
          productId,
          amountInCents: 9990,
          idempotencyKey,
        }),
      );

      // O gateway recebe o valor em reais
      expect(gateway.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 99.9,
          method: "pix",
          reference: paymentId,
        }),
      );
    });

    it("deve registrar a atualização de CREATED para PENDING", async () => {
      await service.create(validPaymentInput, idempotencyKey);

      expect(paymentRepository.updateStatus).toHaveBeenCalledWith(
        paymentId,
        PaymentStatus.CREATED,
        expect.objectContaining({
          status: PaymentStatus.PENDING,
          source: PaymentUpdateSource.GATEWAY,
          gatewayId,
        }),
      );
    });

    it("deve criar pagamento via boleto", async () => {
      gateway.createPayment.mockResolvedValue({
        id: gatewayId,
        status: "pending",
        simulated: true,
      });

      const result = await service.create(
        {
          ...validPaymentInput,
          method: PaymentMethod.BOLETO,
        },
        idempotencyKey,
      );

      expect(result.reused).toBe(false);

      expect(result.payment.status).toBe(PaymentStatus.PENDING);

      expect(gateway.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "boleto",
          amount: 99.9,
        }),
      );
    });

    it("deve criar pagamento com cartão salvo", async () => {
      gateway.createPayment.mockResolvedValue({
        id: gatewayId,
        status: "pending",
        simulated: true,
      });

      const result = await service.create(creditCardInput, idempotencyKey);

      expect(result.reused).toBe(false);

      expect(result.payment.status).toBe(PaymentStatus.PENDING);

      expect(cardRepository.findById).toHaveBeenCalledWith(cardId);

      expect(paymentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          method: PaymentMethod.CREDIT_CARD,
          savedPaymentMethodId: cardId,
        }),
      );

      expect(gateway.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "credit_card",
          card_token: card.gatewayToken,
        }),
      );
    });
  });

  // ==========================================
  // Idempotência
  // ==========================================

  describe("Idempotência", () => {
    it("deve reutilizar pagamento com a mesma chave e dados", async () => {
      paymentRepository.findByIdempotencyKey.mockResolvedValue(pendingPayment);

      const result = await service.create(validPaymentInput, idempotencyKey);

      expect(result.reused).toBe(true);

      expect(result.payment).toEqual(pendingPayment);

      // Não deve criar outro registro ou chamar o gateway
      expect(paymentRepository.create).not.toHaveBeenCalled();

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });

    it("deve rejeitar a mesma chave utilizada em outra compra", async () => {
      paymentRepository.findByIdempotencyKey.mockResolvedValue(pendingPayment);

      await expect(
        service.create(
          {
            ...validPaymentInput,
            productId: "10000000-0000-4000-8000-000000000002",
          },
          idempotencyKey,
        ),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "IDEMPOTENCY_CONFLICT",
      });

      expect(paymentRepository.create).not.toHaveBeenCalled();

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });

    it("deve rejeitar a mesma chave com outro método de pagamento", async () => {
      paymentRepository.findByIdempotencyKey.mockResolvedValue(pendingPayment);

      await expect(
        service.create(
          {
            ...validPaymentInput,
            method: PaymentMethod.BOLETO,
          },
          idempotencyKey,
        ),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "IDEMPOTENCY_CONFLICT",
      });

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // Validação de clientes e produtos
  // ==========================================

  describe("Validação de clientes e produtos", () => {
    it("deve rejeitar cliente inexistente", async () => {
      customerRepository.findById.mockResolvedValue(null);

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "CUSTOMER_NOT_FOUND",
      });

      expect(paymentRepository.create).not.toHaveBeenCalled();

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });

    it("deve rejeitar produto inexistente ou indisponível", async () => {
      productRepository.findById.mockResolvedValue(null);

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "PRODUCT_NOT_FOUND",
      });

      expect(paymentRepository.create).not.toHaveBeenCalled();

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });

    it("deve rejeitar produto com preço inválido", async () => {
      productRepository.findById.mockResolvedValue({
        ...product,
        priceInCents: 0,
      });

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 422,
        code: "INVALID_PRODUCT_PRICE",
      });

      expect(paymentRepository.create).not.toHaveBeenCalled();

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // Validação de cartões
  // ==========================================

  describe("Validação de cartões", () => {
    it("deve rejeitar cartão inexistente", async () => {
      cardRepository.findById.mockResolvedValue(null);

      await expect(
        service.create(creditCardInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "CARD_NOT_FOUND",
      });

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });

    it("deve rejeitar cartão pertencente a outro cliente", async () => {
      cardRepository.findById.mockResolvedValue({
        ...card,
        customerId: "00000000-0000-4000-8000-000000000000",
      });

      await expect(
        service.create(creditCardInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "CARD_NOT_FOUND",
      });

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });

    it("deve rejeitar cartão desativado", async () => {
      cardRepository.findById.mockResolvedValue({
        ...card,
        active: false,
      });

      await expect(
        service.create(creditCardInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 422,
        code: "CARD_INACTIVE",
      });

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });

    it("deve rejeitar cartão vencido", async () => {
      cardRepository.findById.mockResolvedValue({
        ...card,
        expirationYear: new Date().getFullYear() - 1,
      });

      await expect(
        service.create(creditCardInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 422,
        code: "CARD_EXPIRED",
      });

      expect(gateway.createPayment).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // Falhas de integração com o gateway
  // ==========================================

  describe("Falhas de integração", () => {
    it("deve tratar falha de comunicação com o gateway", async () => {
      gateway.createPayment.mockRejectedValue(
        new AxiosError("Falha de comunicação", "ERR_NETWORK"),
      );

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 502,
        code: "GATEWAY_ERROR",
      });

      // Não confirma uma operação cujo resultado é desconhecido
      expect(paymentRepository.updateStatus).toHaveBeenCalledWith(
        paymentId,
        PaymentStatus.CREATED,
        expect.objectContaining({
          status: PaymentStatus.UNKNOWN,
          source: PaymentUpdateSource.GATEWAY,
          failureReason: "GATEWAY_ERROR",
        }),
      );
    });

    it("deve tratar timeout do gateway", async () => {
      gateway.createPayment.mockRejectedValue(
        new AxiosError("Tempo limite excedido", "ECONNABORTED"),
      );

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 504,
        code: "GATEWAY_TIMEOUT",
      });

      expect(paymentRepository.updateStatus).toHaveBeenCalledWith(
        paymentId,
        PaymentStatus.CREATED,
        expect.objectContaining({
          status: PaymentStatus.UNKNOWN,
          failureReason: "GATEWAY_TIMEOUT",
        }),
      );
    });

    it("deve rejeitar resposta sem identificador do gateway", async () => {
      gateway.createPayment.mockResolvedValue({
        status: "pending",
      });

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 502,
        code: "INVALID_GATEWAY_RESPONSE",
      });

      expect(paymentRepository.updateStatus).toHaveBeenCalledWith(
        paymentId,
        PaymentStatus.CREATED,
        expect.objectContaining({
          status: PaymentStatus.UNKNOWN,
          failureReason: "INVALID_GATEWAY_RESPONSE",
        }),
      );
    });

    it("deve rejeitar status desconhecido retornado pelo gateway", async () => {
      gateway.createPayment.mockResolvedValue({
        id: gatewayId,
        status: "invalid-status",
      });

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 502,
        code: "INVALID_GATEWAY_RESPONSE",
      });

      expect(paymentRepository.updateStatus).toHaveBeenCalledWith(
        paymentId,
        PaymentStatus.CREATED,
        expect.objectContaining({
          status: PaymentStatus.UNKNOWN,
        }),
      );
    });

    it("deve rejeitar pagamento PIX pendente sem código PIX", async () => {
      gateway.createPayment.mockResolvedValue({
        id: gatewayId,
        status: "pending",
      });

      await expect(
        service.create(validPaymentInput, idempotencyKey),
      ).rejects.toMatchObject({
        statusCode: 502,
        code: "INVALID_GATEWAY_RESPONSE",
      });

      expect(paymentRepository.updateStatus).toHaveBeenCalledWith(
        paymentId,
        PaymentStatus.CREATED,
        expect.objectContaining({
          status: PaymentStatus.UNKNOWN,
        }),
      );
    });
  });

  // ==========================================
  // Consulta de pagamentos
  // ==========================================

  describe("Consulta de pagamentos", () => {
    it("deve retornar pagamento existente", async () => {
      const result = await service.findById(paymentId);

      expect(result).toEqual(pendingPayment);

      expect(paymentRepository.findById).toHaveBeenCalledWith(paymentId);
    });

    it("deve rejeitar pagamento inexistente", async () => {
      paymentRepository.findById.mockResolvedValue(null);

      await expect(service.findById(paymentId)).rejects.toMatchObject({
        statusCode: 404,
        code: "PAYMENT_NOT_FOUND",
      });
    });
  });
});

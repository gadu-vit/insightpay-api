import { describe, it, expect } from "vitest";

import {
  createPaymentSchema,
  paymentIdSchema,
  idempotencyKeySchema,
  listPaymentsSchema,
} from "../../src/schemas/payment.schema";

// Identificadores fictícios utilizados nos testes
const customerId = "6ae69a02-e189-446f-8c48-ad938409a210";
const productId = "10000000-0000-4000-8000-000000000001";
const cardId = "5b396e91-12b3-4437-9390-e2cff2c008ad";

// Dados válidos reutilizados nos testes
const validPayment = {
  customerId,
  productId,
  method: "PIX",
};

describe("Payment Schemas", () => {
  describe("Criação de pagamentos", () => {
    // Métodos de pagamento válidos
    it("deve aceitar pagamento via PIX", () => {
      const result = createPaymentSchema.safeParse(validPayment);

      expect(result.success).toBe(true);
    });

    it("deve aceitar pagamento via boleto", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        method: "BOLETO",
      });

      expect(result.success).toBe(true);
    });

    it("deve aceitar pagamento com cartão salvo", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        method: "CREDIT_CARD",
        savedPaymentMethodId: cardId,
      });

      expect(result.success).toBe(true);
    });

    // Métodos de pagamento inválidos
    it("deve rejeitar cartão de crédito sem cartão salvo", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        method: "CREDIT_CARD",
      });

      expect(result.success).toBe(false);
    });

    it.each(["PIX", "BOLETO"])(
      "deve rejeitar cartão salvo em pagamento via %s",
      (method) => {
        const result = createPaymentSchema.safeParse({
          ...validPayment,
          method,
          savedPaymentMethodId: cardId,
        });

        expect(result.success).toBe(false);
      },
    );

    it("deve rejeitar método de pagamento inexistente", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        method: "INVALID",
      });

      expect(result.success).toBe(false);
    });

    // Validação dos identificadores
    it("deve rejeitar identificador de cliente inválido", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        customerId: "invalid-id",
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar identificador de produto inválido", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        productId: "invalid-id",
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar identificador de cartão inválido", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        method: "CREDIT_CARD",
        savedPaymentMethodId: "invalid-card",
      });

      expect(result.success).toBe(false);
    });

    // Segurança: impede a manipulação do preço pelo cliente
    it("deve rejeitar valor de pagamento enviado pelo cliente", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        amountInCents: 1,
      });

      expect(result.success).toBe(false);
    });

    // Segurança: impede a manipulação direta do status
    it("deve rejeitar status enviado pelo cliente", () => {
      const result = createPaymentSchema.safeParse({
        ...validPayment,
        status: "APPROVED",
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar corpo vazio", () => {
      const result = createPaymentSchema.safeParse({});

      expect(result.success).toBe(false);
    });
  });

  describe("Identificador de pagamento", () => {
    it("deve aceitar UUID válido", () => {
      const result = paymentIdSchema.safeParse({
        id: customerId,
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar identificador inválido", () => {
      const result = paymentIdSchema.safeParse({
        id: "123",
      });

      expect(result.success).toBe(false);
    });
  });

  describe("Chave de idempotência", () => {
    it("deve aceitar chave válida", () => {
      const result = idempotencyKeySchema.safeParse("insightpay-test-001");

      expect(result.success).toBe(true);
    });

    it("deve remover espaços nas extremidades", () => {
      const result = idempotencyKeySchema.parse("  insightpay-test-001  ");

      expect(result).toBe("insightpay-test-001");
    });

    it.each(["", "123", "       ", "a".repeat(129), undefined])(
      "deve rejeitar chave inválida: %s",
      (key) => {
        const result = idempotencyKeySchema.safeParse(key);

        expect(result.success).toBe(false);
      },
    );
  });

  describe("Listagem de pagamentos", () => {
    it("deve aplicar valores padrão quando não há filtros", () => {
      const result = listPaymentsSchema.parse({});

      expect(result).toMatchObject({
        page: 1,
        limit: 20,
        sortBy: "createdAt",
        order: "desc",
      });
    });

    it("deve converter parâmetros de paginação para números", () => {
      const result = listPaymentsSchema.parse({
        page: "2",
        limit: "10",
      });

      expect(result.page).toBe(2);
      expect(result.limit).toBe(10);
    });

    it("deve aceitar filtros combinados", () => {
      const result = listPaymentsSchema.safeParse({
        customerId,
        productId,
        method: "PIX",
        status: "APPROVED",
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar página menor que 1", () => {
      const result = listPaymentsSchema.safeParse({
        page: 0,
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar limite superior a 100", () => {
      const result = listPaymentsSchema.safeParse({
        limit: 101,
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar status inexistente", () => {
      const result = listPaymentsSchema.safeParse({
        status: "INVALID",
      });

      expect(result.success).toBe(false);
    });

    it("deve aceitar intervalo de datas válido", () => {
      const result = listPaymentsSchema.safeParse({
        startDate: "2026-12-01T00:00:00Z",
        endDate: "2026-12-05T00:00:00Z",
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar intervalo de datas invertido", () => {
      const result = listPaymentsSchema.safeParse({
        startDate: "2026-12-05T00:00:00Z",
        endDate: "2026-12-01T00:00:00Z",
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar campo de ordenação inexistente", () => {
      const result = listPaymentsSchema.safeParse({
        sortBy: "invalid",
      });

      expect(result.success).toBe(false);
    });
  });
});

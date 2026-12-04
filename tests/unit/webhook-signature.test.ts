import { describe, it, expect, vi } from "vitest";
import { createHmac } from "node:crypto";

// Substitui a configuração real por um segredo exclusivo de teste
vi.mock("../../src/config/env", () => ({
  env: {
    WEBHOOK_SECRET: "insightpay-test-secret-not-for-production",
  },
}));

import {
  generateWebhookSignature,
  verifyWebhookSignature,
} from "../../src/utils/webhook-signature";

// Segredo fictício, utilizado apenas nos testes
const testSecret = "insightpay-test-secret-not-for-production";

// Evento fictício de pagamento
const payload = JSON.stringify({
  eventId: "test-event-001",
  event: "payment.approved",
  data: {
    gatewayId: "payments_test_001",
    status: "approved",
    amount: 9990,
    currency: "BRL",
  },
  timestamp: "2026-12-04T12:00:00.000Z",
});

describe("Webhook Signature", () => {
  describe("Geração da assinatura", () => {
    it("deve gerar assinatura hexadecimal de 64 caracteres", () => {
      const signature = generateWebhookSignature(payload);

      expect(signature).toMatch(/^[a-f0-9]{64}$/);
    });

    it("deve gerar a mesma assinatura para o mesmo conteúdo", () => {
      const firstSignature = generateWebhookSignature(payload);
      const secondSignature = generateWebhookSignature(payload);

      expect(firstSignature).toBe(secondSignature);
    });

    it("deve gerar assinatura compatível com HMAC-SHA256", () => {
      const expectedSignature = createHmac("sha256", testSecret)
        .update(payload)
        .digest("hex");

      expect(generateWebhookSignature(payload)).toBe(expectedSignature);
    });

    it("deve gerar assinaturas diferentes para conteúdos diferentes", () => {
      const firstSignature = generateWebhookSignature(payload);

      const secondSignature = generateWebhookSignature(
        payload.replace("9990", "1000"),
      );

      expect(firstSignature).not.toBe(secondSignature);
    });

    it("deve aceitar o corpo da requisição como Buffer", () => {
      const stringSignature = generateWebhookSignature(payload);

      const bufferSignature = generateWebhookSignature(Buffer.from(payload));

      expect(bufferSignature).toBe(stringSignature);
    });
  });

  describe("Validação da assinatura", () => {
    it("deve aceitar assinatura válida", () => {
      const signature = generateWebhookSignature(payload);

      expect(verifyWebhookSignature(payload, signature)).toBe(true);
    });

    it("deve aceitar assinatura válida para corpo em Buffer", () => {
      const signature = generateWebhookSignature(payload);

      expect(verifyWebhookSignature(Buffer.from(payload), signature)).toBe(
        true,
      );
    });

    it("deve rejeitar alteração no valor do pagamento", () => {
      const signature = generateWebhookSignature(payload);

      const modifiedPayload = payload.replace("9990", "1000");

      expect(verifyWebhookSignature(modifiedPayload, signature)).toBe(false);
    });

    it("deve rejeitar alteração no status do pagamento", () => {
      const signature = generateWebhookSignature(payload);

      const modifiedPayload = payload.replaceAll("approved", "refunded");

      expect(verifyWebhookSignature(modifiedPayload, signature)).toBe(false);
    });

    it("deve rejeitar assinatura gerada com outro segredo", () => {
      const invalidSignature = createHmac("sha256", "another-secret")
        .update(payload)
        .digest("hex");

      expect(verifyWebhookSignature(payload, invalidSignature)).toBe(false);
    });

    it("deve rejeitar alteração na formatação do JSON", () => {
      const signature = generateWebhookSignature(payload);

      const formattedPayload = JSON.stringify(JSON.parse(payload), null, 2);

      expect(verifyWebhookSignature(formattedPayload, signature)).toBe(false);
    });

    it.each([
      "",
      "invalid-signature",
      "0".repeat(63),
      "0".repeat(64),
      "0".repeat(65),
      "g".repeat(64),
    ])("deve rejeitar assinatura inválida: %s", (signature) => {
      expect(verifyWebhookSignature(payload, signature)).toBe(false);
    });
  });
});

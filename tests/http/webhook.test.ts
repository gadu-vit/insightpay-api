import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

// ==========================================
// Mocks das dependências externas
// ==========================================

const mocks = vi.hoisted(() => ({
  findByGatewayId: vi.fn(),
  findByEventId: vi.fn(),
  processEvent: vi.fn(),
}));

vi.mock("../../src/config/database", () => ({
  prisma: {},
}));

vi.mock("../../src/repositories/payment.repository", () => ({
  PaymentRepository: class {
    findByGatewayId = mocks.findByGatewayId;
  },
}));

vi.mock("../../src/repositories/webhook.repository", () => ({
  WebhookRepository: class {
    findByEventId = mocks.findByEventId;

    process = mocks.processEvent;
  },
}));

import app from "../../src/app";

import { generateWebhookSignature } from "../../src/utils/webhook-signature";

// ==========================================
// Dados fictícios
// ==========================================

const paymentId = "14092c8f-066b-4031-a671-95625f07d91d";
const gatewayId = "payments_http_test_001";
const eventId = "http-webhook-event-001";

const payment = {
  id: paymentId,
  gatewayId,
  status: "PENDING",
  amountInCents: 9990,
  currency: "BRL",
};

const validEvent = {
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

// ==========================================
// Função auxiliar para requisições assinadas
// ==========================================

function sendSignedWebhook(event: object) {
  // A assinatura deve corresponder exatamente ao corpo enviado
  const payload = JSON.stringify(event);

  const signature = generateWebhookSignature(payload);

  return request(app)
    .post("/api/v1/webhooks/payments")
    .set("Content-Type", "application/json")
    .set("X-Webhook-Signature", signature)
    .send(payload);
}

// ==========================================
// Testes HTTP
// ==========================================

describe("Webhooks HTTP", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.findByEventId.mockResolvedValue(null);

    mocks.findByGatewayId.mockResolvedValue(payment);

    mocks.processEvent.mockResolvedValue({
      payment: {
        ...payment,
        status: "APPROVED",
      },
      eventId,
    });
  });

  it("deve processar evento válido e retornar HTTP 200", async () => {
    const response = await sendSignedWebhook(validEvent);

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      received: true,
      duplicate: false,
      eventId,
      paymentId,
      status: "APPROVED",
    });

    expect(mocks.processEvent).toHaveBeenCalledTimes(1);
  });

  it("deve retornar HTTP 200 para evento duplicado", async () => {
    mocks.findByEventId.mockResolvedValue({
      eventId,
      paymentId,
      payload: validEvent,
      processedAt: new Date(),
    });

    const response = await sendSignedWebhook(validEvent);

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      received: true,
      duplicate: true,
      eventId,
      paymentId,
    });

    expect(mocks.processEvent).not.toHaveBeenCalled();
  });

  it("deve retornar HTTP 401 sem assinatura", async () => {
    const response = await request(app)
      .post("/api/v1/webhooks/payments")
      .set("Content-Type", "application/json")
      .send(JSON.stringify(validEvent));

    expect(response.status).toBe(401);

    expect(response.body.error.code).toBe("WEBHOOK_SIGNATURE_REQUIRED");

    expect(mocks.findByEventId).not.toHaveBeenCalled();
  });

  it("deve retornar HTTP 401 para assinatura inválida", async () => {
    const response = await request(app)
      .post("/api/v1/webhooks/payments")
      .set("Content-Type", "application/json")
      .set("X-Webhook-Signature", "0".repeat(64))
      .send(JSON.stringify(validEvent));

    expect(response.status).toBe(401);

    expect(response.body.error.code).toBe("INVALID_WEBHOOK_SIGNATURE");

    expect(mocks.processEvent).not.toHaveBeenCalled();
  });

  it("deve rejeitar corpo alterado após a assinatura", async () => {
    const originalPayload = JSON.stringify(validEvent);

    const signature = generateWebhookSignature(originalPayload);

    const modifiedPayload = JSON.stringify({
      ...validEvent,

      data: {
        ...validEvent.data,
        amount: 1000,
      },
    });

    const response = await request(app)
      .post("/api/v1/webhooks/payments")
      .set("Content-Type", "application/json")
      .set("X-Webhook-Signature", signature)
      .send(modifiedPayload);

    expect(response.status).toBe(401);

    expect(response.body.error.code).toBe("INVALID_WEBHOOK_SIGNATURE");

    expect(mocks.processEvent).not.toHaveBeenCalled();
  });

  it("deve retornar HTTP 400 para evento inválido", async () => {
    const response = await sendSignedWebhook({
      ...validEvent,
      event: "payment.invalid",
    });

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");

    expect(mocks.processEvent).not.toHaveBeenCalled();
  });

  it("deve retornar HTTP 400 para JSON inválido com assinatura válida", async () => {
    const payload = '{"eventId":';

    const response = await request(app)
      .post("/api/v1/webhooks/payments")
      .set("Content-Type", "application/json")
      .set("X-Webhook-Signature", generateWebhookSignature(payload))
      .send(payload);

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe("INVALID_JSON");
  });

  it("deve retornar HTTP 404 para pagamento inexistente", async () => {
    mocks.findByGatewayId.mockResolvedValue(null);

    const response = await sendSignedWebhook(validEvent);

    expect(response.status).toBe(404);

    expect(response.body.error.code).toBe("PAYMENT_NOT_FOUND");
  });

  it("deve retornar HTTP 422 para valor divergente", async () => {
    const response = await sendSignedWebhook({
      ...validEvent,

      data: {
        ...validEvent.data,
        amount: 1000,
      },
    });

    expect(response.status).toBe(422);

    expect(response.body.error.code).toBe("PAYMENT_DATA_MISMATCH");

    expect(mocks.processEvent).not.toHaveBeenCalled();
  });

  it("deve retornar HTTP 409 para transição inválida", async () => {
    mocks.findByGatewayId.mockResolvedValue({
      ...payment,
      status: "CANCELLED",
    });

    const response = await sendSignedWebhook(validEvent);

    expect(response.status).toBe(409);

    expect(response.body.error.code).toBe("INVALID_STATUS_TRANSITION");

    expect(mocks.processEvent).not.toHaveBeenCalled();
  });

  it("deve retornar HTTP 409 para evento duplicado com dados diferentes", async () => {
    mocks.findByEventId.mockResolvedValue({
      eventId,
      paymentId,
      payload: validEvent,
      processedAt: new Date(),
    });

    const response = await sendSignedWebhook({
      ...validEvent,

      data: {
        ...validEvent.data,
        amount: 1000,
      },
    });

    expect(response.status).toBe(409);

    expect(response.body.error.code).toBe("WEBHOOK_EVENT_CONFLICT");

    expect(mocks.processEvent).not.toHaveBeenCalled();
  });
});
